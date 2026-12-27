// The db-wired half of staff-role.ts (kept in its own module, same split as
// home.ts/home-destination.ts, so staff-role.ts's pure helpers stay
// importable without a SvelteKit test runner).
import { and, eq, isNull } from 'drizzle-orm';
import { group, groupLeader, person } from './db/schema';
import { withTenant } from './tenant';
import type { StaffRole } from './staff-role';

/**
 * Looks up the full role (admin flag + any group tie) for the "Rol" line on
 * Perfil. `isAdmin` comes from `locals.membership` (set by hooks.server.ts's
 * tenantHandle) — the group lookup always runs too, since an admin can also
 * lead or assist a group (doc 02 §3.0).
 */
export async function getStaffRole(
	churchId: string,
	userId: string,
	isAdmin: boolean
): Promise<StaffRole> {
	const group_ = await withTenant(churchId, async (tx) => {
		const [leaderRow] = await tx
			.select({ groupName: group.name })
			.from(groupLeader)
			.innerJoin(group, eq(group.id, groupLeader.groupId))
			.where(eq(groupLeader.userId, userId))
			.limit(1);
		if (leaderRow) return { kind: 'lider' as const, name: leaderRow.groupName };

		const [asistenteRow] = await tx
			.select({ groupName: group.name })
			.from(person)
			.innerJoin(group, eq(group.id, person.groupId))
			.where(and(eq(person.userId, userId), eq(person.role, 'asistente'), isNull(person.removedAt)))
			.limit(1);
		if (asistenteRow) return { kind: 'asistente' as const, name: asistenteRow.groupName };

		return null;
	});

	return { isAdmin, group: group_ };
}
