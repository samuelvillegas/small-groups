// M0-21 (doc 02 §3.0, doc 07 §2): where a staff member lands right after
// verifying their login code. The routing decision itself lives in
// home-destination.ts (kept free of db imports so it's unit-testable); this
// module just wires it to the real membership lookup.
import { findMembershipForUser } from './tenant';
import { destinationFor } from './home-destination';

export { SIN_ACCESO_PATH, destinationFor } from './home-destination';

export async function homeFor(userId: string) {
	const membership = await findMembershipForUser(userId);
	return destinationFor(membership);
}
