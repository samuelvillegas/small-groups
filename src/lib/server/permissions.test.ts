import { describe, expect, it, vi } from 'vitest';
import { groupLeader } from './db/schema';
import { assertCan, can, type Action } from './permissions.js';
import type { db as DB } from './db';

const GROUP_ID = '11111111-1111-1111-1111-111111111111';
const USER_ID = 'user_1';

/** Every action from doc 02 §2, grouped by who the matrix grants it to. */
const ADMIN_ONLY: Action[] = ['group.manage', 'leaders.assign', 'reports.view'];
const ADMIN_AND_LEADER_ONLY: Action[] = ['role.grantAsistente', 'meeting.schedule', 'missing.view'];
const ADMIN_LEADER_ASISTENTE: Action[] = ['person.register', 'attendance.take', 'link.send'];
const ALL_ACTIONS: Action[] = [...ADMIN_ONLY, ...ADMIN_AND_LEADER_ONLY, ...ADMIN_LEADER_ASISTENTE];

function locals(membership: { isAdmin: boolean } | null) {
	return {
		user: membership ? { id: USER_ID } : null,
		session: null,
		church: null,
		membership
	} as unknown as App.Locals;
}

/**
 * A stub `tx` whose select().from(table).where().limit() resolves per-table,
 * plus the `select` spy itself (kept separate from the typed `tx` so
 * asserting on it doesn't trip @typescript-eslint/unbound-method).
 */
function makeTx(rows: { groupLeader?: unknown[]; person?: unknown[] }) {
	const from = vi.fn((table: unknown) => ({
		where: vi.fn(() => ({
			limit: vi.fn(() =>
				Promise.resolve(table === groupLeader ? (rows.groupLeader ?? []) : (rows.person ?? []))
			)
		}))
	}));
	const select = vi.fn(() => ({ from }));
	const tx = { select } as unknown as typeof DB;
	return { tx, select };
}

describe('can()', () => {
	it('denies everything without a signed-in user', async () => {
		const { tx, select } = makeTx({});
		for (const action of ALL_ACTIONS) {
			expect(await can(tx, locals(null), action, GROUP_ID)).toBe(false);
		}
		expect(select).not.toHaveBeenCalled();
	});

	it('denies everything without a church membership, even if signed in', async () => {
		const loc = {
			user: { id: USER_ID },
			session: null,
			church: null,
			membership: null
		} as unknown as App.Locals;
		const { tx, select } = makeTx({});
		for (const action of ALL_ACTIONS) {
			expect(await can(tx, loc, action, GROUP_ID)).toBe(false);
		}
		expect(select).not.toHaveBeenCalled();
	});

	it('grants an admin every action, without even needing a groupId', async () => {
		const { tx, select } = makeTx({});
		for (const action of ALL_ACTIONS) {
			expect(await can(tx, locals({ isAdmin: true }), action)).toBe(true);
			expect(await can(tx, locals({ isAdmin: true }), action, GROUP_ID)).toBe(true);
		}
		expect(select).not.toHaveBeenCalled(); // admin short-circuits before any lookup
	});

	it('denies a non-admin with no groupId, for any action', async () => {
		const { tx } = makeTx({ groupLeader: [{}] });
		expect(await can(tx, locals({ isAdmin: false }), 'person.register')).toBe(false);
	});

	describe('a leader of the group', () => {
		const tx = () => makeTx({ groupLeader: [{ id: 'gl1' }] }).tx;
		const loc = locals({ isAdmin: false });

		it('is granted leader-and-asistente and admin-and-leader actions', async () => {
			for (const action of [...ADMIN_AND_LEADER_ONLY, ...ADMIN_LEADER_ASISTENTE]) {
				expect(await can(tx(), loc, action, GROUP_ID)).toBe(true);
			}
		});

		it('is denied admin-only actions', async () => {
			for (const action of ADMIN_ONLY) {
				expect(await can(tx(), loc, action, GROUP_ID)).toBe(false);
			}
		});
	});

	describe('an asistente of the group', () => {
		const tx = () => makeTx({ groupLeader: [], person: [{ id: 'p1' }] }).tx;
		const loc = locals({ isAdmin: false });

		it('is granted admin-leader-asistente actions', async () => {
			for (const action of ADMIN_LEADER_ASISTENTE) {
				expect(await can(tx(), loc, action, GROUP_ID)).toBe(true);
			}
		});

		it('is denied admin-only and admin-and-leader-only actions', async () => {
			for (const action of [...ADMIN_ONLY, ...ADMIN_AND_LEADER_ONLY]) {
				expect(await can(tx(), loc, action, GROUP_ID)).toBe(false);
			}
		});
	});

	it('denies someone in the group with neither role (e.g. a participante)', async () => {
		const { tx } = makeTx({ groupLeader: [], person: [] });
		for (const action of ALL_ACTIONS) {
			expect(await can(tx, locals({ isAdmin: false }), action, GROUP_ID)).toBe(false);
		}
	});

	it('only treats an active (not removed) asistente row as granting access', async () => {
		// The lookup itself filters removedAt IS NULL; this test just documents
		// that an empty result (as a removed asistente's row would be filtered
		// to) denies access, same as having no person row at all.
		const { tx } = makeTx({ groupLeader: [], person: [] });
		expect(await can(tx, locals({ isAdmin: false }), 'attendance.take', GROUP_ID)).toBe(false);
	});
});

describe('assertCan()', () => {
	it('resolves silently when can() would allow it', async () => {
		const { tx } = makeTx({});
		await expect(assertCan(tx, locals({ isAdmin: true }), 'group.manage')).resolves.toBeUndefined();
	});

	it('throws a 404 when can() would deny it, not a 403 (doc 07 §3: never reveal the group exists)', async () => {
		const { tx } = makeTx({ groupLeader: [], person: [] });
		await expect(
			assertCan(tx, locals({ isAdmin: false }), 'group.manage', GROUP_ID)
		).rejects.toMatchObject({
			status: 404
		});
	});
});
