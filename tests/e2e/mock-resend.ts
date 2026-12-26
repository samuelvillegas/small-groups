// M0-27: shared constants for the Resend mock used by the login E2E test
// (doc 06 §1: "login with a code (Resend mocked)"). The Resend SDK reads
// `RESEND_BASE_URL` from the environment and, if set, sends every API call
// there instead of https://api.resend.com (see node_modules/resend's
// `getDefaultBaseUrl`) — no app code changes needed to intercept the send.
export const MOCK_RESEND_PORT = 3100;
export const MOCK_RESEND_BASE_URL = `http://127.0.0.1:${MOCK_RESEND_PORT}`;

/** Admin seeded by tests/e2e/global-setup.ts, used to drive the login flow. */
export const E2E_ADMIN_EMAIL = 'e2e-login@correo.cl';
export const E2E_CHURCH_SLUG = 'iglesia-e2e';
