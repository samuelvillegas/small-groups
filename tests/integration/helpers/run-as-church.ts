// The helper M0-26 asks for: runs a query "as church A" the exact same way every real
// request handler will — through the app's own `withTenant()` (src/lib/server/tenant.ts),
// on the app's own connection (app_user, APP_DATABASE_URL). Re-exported under a name
// that reads naturally at a call site ("run this as church A"), but it IS withTenant():
// this suite is deliberately not reimplementing the isolation boundary, only exercising
// the real one so a regression in withTenant() itself would fail these tests.
export { withTenant as runAsChurch } from '../../../src/lib/server/tenant';
