// Doc 07 §3 (permission helper) backing doc 02 §2's permission matrix. Every
// form action and API route that touches group-scoped data calls `can()` (or
// `assertCan()`) on the server — hiding a button in the UI is never the
// protection.
import { error } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { groupLeader, person } from './db/schema';
import type { db as DB } from './db';

// Doc 02 §2's permission matrix, one action per row (minus "Marcar su propia
// asistencia por link", which has no account and never goes through can()).
export type Action =
	| 'group.manage' // Crear, editar y archivar grupos
	| 'leaders.assign' // Asignar o cambiar líderes
	| 'reports.view' // Ver todos los grupos y reportes
	| 'person.register' // Registrar personas en el grupo
	| 'attendance.take' // Tomar asistencia, mostrar QR
	| 'link.send' // Enviar el link
	| 'role.grantAsistente' // Dar el rol de Asistente
	| 'meeting.schedule' // Programar o cancelar juntas
	| 'missing.view'; // Ver quién no ha venido en un tiempo

/** Admin only (doc 02 §2). */
const ADMIN_ONLY: ReadonlySet<Action> = new Set(['group.manage', 'leaders.assign', 'reports.view']);

/** Admin, leader and asistente (doc 02 §2). */
const ALSO_ASISTENTE: ReadonlySet<Action> = new Set([
	'person.register',
	'attendance.take',
	'link.send'
]);

// Everything not in ADMIN_ONLY or ALSO_ASISTENTE ('role.grantAsistente',
// 'meeting.schedule', 'missing.view') is admin + leader only.

/**
 * Is this request's user allowed to do `action`, inside `groupId` for
 * group-scoped actions?
 *
 * `locals` is `event.locals` as set by the tenant hook (hooks.server.ts):
 * `locals.membership` is already scoped to the current church, so an admin
 * here means "admin of this church", never of another one. `tx` must already
 * be running inside `withTenant()` (tenant.ts) for the leader/asistente
 * lookups to see any rows at all under RLS.
 */
export async function can(
	tx: typeof DB,
	locals: App.Locals,
	action: Action,
	groupId?: string
): Promise<boolean> {
	if (!locals.user || !locals.membership) return false;
	if (locals.membership.isAdmin) return true; // church admin: everything inside this church

	if (!groupId) return false; // every non-admin action is group-scoped

	const leaderRows = await tx
		.select()
		.from(groupLeader)
		.where(and(eq(groupLeader.groupId, groupId), eq(groupLeader.userId, locals.user.id)))
		.limit(1);
	if (leaderRows.length > 0) return !ADMIN_ONLY.has(action);

	const asistenteRows = await tx
		.select()
		.from(person)
		.where(
			and(
				eq(person.groupId, groupId),
				eq(person.userId, locals.user.id),
				eq(person.role, 'asistente'),
				isNull(person.removedAt)
			)
		)
		.limit(1);
	if (asistenteRows.length > 0) return ALSO_ASISTENTE.has(action);

	return false;
}

/** Throws the same 404 a missing group/church would, so no route leaks which one it is. */
export async function assertCan(
	tx: typeof DB,
	locals: App.Locals,
	action: Action,
	groupId?: string
): Promise<void> {
	if (!(await can(tx, locals, action, groupId))) error(404, 'No encontrado');
}
