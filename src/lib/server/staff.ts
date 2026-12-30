// Doc 07 §4: adding staff by email, no registration links. An admin adds admins and
// leaders; a leader (or admin) adds asistentes for their own group. Adding the email
// creates the `user` account if it doesn't exist yet — the person then logs in with
// email + code (doc 07 §2). Call sites must `assertCan()` first (permissions.ts):
// 'leaders.assign' for 'admin'/'leader', 'role.grantAsistente' for 'asistente'.
//
// Doc 03 §4.3 is explicit that admin is the only church-level role actually stored in
// `church_membership` — leader comes from `group_leader`, asistente from `person.role` —
// but every one of the three still needs an active `church_membership` row to pass the
// tenant hook's access check (doc 07 §2), so this always upserts one regardless of role.
import { eq, sql } from 'drizzle-orm';
import { auth } from './auth';
import { db } from './db';
import { auditLog, churchMembership, groupLeader, person } from './db/schema';
import { withTenant } from './tenant';

export type Role =
	{ role: 'admin' } | { role: 'leader'; groupId: string } | { role: 'asistente'; personId: string };

export type AddStaffInput = { name: string; email: string } & Role;

/** A church_membership row already exists for this email, at a different (active) church. */
export class StaffEmailTakenError extends Error {
	constructor() {
		super('Este correo ya pertenece a otra iglesia.');
		this.name = 'StaffEmailTakenError';
	}
}

/**
 * Finds-or-creates the `user` for `input.email`, then grants the role inside `churchId`.
 * A staff member belongs to exactly one church (doc 03 §0): an email already active
 * elsewhere is refused with {@link StaffEmailTakenError} rather than silently moved.
 *
 * - `'admin'`: `church_membership.is_admin = true`.
 * - `'leader'`: assigns them to lead `groupId` (`group_leader`; unique per user — a
 *   leader leads one group) and ensures their `person` row in that group has
 *   `role = 'lider'` (doc 03 §4.5), creating it if this is a brand-new leader.
 * - `'asistente'`: promotes an existing `person` row (already in the group, e.g. as
 *   `participante`) to `role = 'asistente'` and links it to the account (doc 03 §4.6).
 *
 * Every branch also upserts `church_membership` (status `'active'`, `is_admin` only for
 * `'admin'`) — not just the admin path — so a brand-new leader or asistente actually
 * passes the tenant hook's "has an active membership here" check (doc 07 §2); the demo
 * seed's gap of only ever creating that row for admins is exactly what this closes.
 */
export async function addStaff(churchId: string, actorUserId: string, input: AddStaffInput) {
	const ctx = await auth.$context;
	const email = input.email.trim().toLowerCase();
	const name = input.name.trim();

	// 1) Find-or-create the account. `church_membership` is RLS-protected and no
	// app.church_id is set yet at this point, so "does this email already have an active
	// membership elsewhere?" goes through the same SECURITY DEFINER function
	// (membership_for_user(), drizzle/0001_row_level_security.sql) tenant.ts uses for its
	// own pre-tenant lookup — a plain cross-church select here would either see nothing
	// (wrongly looking safe) or error outright under FORCE ROW LEVEL SECURITY.
	const existing = await ctx.internalAdapter.findUserByEmail(email);
	if (existing) {
		const { rows } = await db.execute<{ church_id: string }>(
			sql`select church_id from membership_for_user(${existing.user.id})`
		);
		if (rows.some((row) => row.church_id !== churchId)) {
			throw new StaffEmailTakenError();
		}
	}
	const user =
		existing?.user ??
		(await ctx.internalAdapter.createUser(
			{ email, name, emailVerified: false },
			{ method: 'admin' }
		));

	// 2) Membership + role, inside this church only.
	return withTenant(churchId, async (tx) => {
		await tx
			.insert(churchMembership)
			.values({
				churchId,
				userId: user.id,
				isAdmin: input.role === 'admin',
				status: 'active',
				addedBy: actorUserId
			})
			.onConflictDoUpdate({
				target: churchMembership.userId,
				set: {
					status: 'active',
					updatedAt: new Date(),
					...(input.role === 'admin' ? { isAdmin: true } : {})
				}
			});

		if (input.role === 'leader') {
			// Unique (user_id) on group_leader: a leader leads ONE group — re-adding an
			// existing leader (e.g. to a different group) moves that single row rather than
			// erroring, same as the church_membership upsert above.
			await tx
				.insert(groupLeader)
				.values({ churchId, groupId: input.groupId, userId: user.id })
				.onConflictDoUpdate({
					target: groupLeader.userId,
					set: { churchId, groupId: input.groupId, updatedAt: new Date() }
				});

			// Doc 03 §4.5: "Each leader also has a person row in the group with
			// role = 'lider'" so they appear in the attendance list. unique(person.user_id)
			// means an existing leader's row is updated in place (and un-removed, if it had
			// been taken off a previous group) rather than a second row being inserted.
			const [existingPerson] = await tx
				.select({ id: person.id })
				.from(person)
				.where(eq(person.userId, user.id))
				.limit(1);
			if (existingPerson) {
				await tx
					.update(person)
					.set({
						groupId: input.groupId,
						fullName: name,
						email,
						role: 'lider',
						removedAt: null,
						updatedAt: new Date()
					})
					.where(eq(person.id, existingPerson.id));
			} else {
				await tx.insert(person).values({
					churchId,
					groupId: input.groupId,
					fullName: name,
					email,
					role: 'lider',
					userId: user.id,
					joinedAt: new Date().toISOString().slice(0, 10)
				});
			}
		}

		if (input.role === 'asistente') {
			await tx
				.update(person)
				.set({ userId: user.id, role: 'asistente', email, updatedAt: new Date() })
				.where(eq(person.id, input.personId));
		}

		await tx.insert(auditLog).values({
			churchId,
			actorUserId,
			action: `staff.add.${input.role}`,
			entity: 'user',
			entityId: user.id
		});

		return user;
	});
}

/** Removing a member's last role: close all their sessions. */
export async function closeAllSessions(userId: string) {
	const ctx = await auth.$context;
	await ctx.internalAdapter.deleteUserSessions(userId);
}
