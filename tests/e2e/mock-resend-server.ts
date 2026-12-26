// M0-27: stand-in for Resend during the login E2E test (doc 06 §1: "login
// with a code (Resend mocked)"). Started as its own `webServer` entry in
// playwright.config.ts; the app's `webServer` points `RESEND_BASE_URL` at
// this process instead of the real Resend API, so `auth.ts`'s
// `resend.emails.send(...)` call lands here. Never used outside tests.
//
// It captures the 6-digit code from the outgoing email body (plaintext,
// before Better Auth hashes it for storage — see `storeOTP: 'hashed'` in
// auth.ts) and serves it back over HTTP so the test can read it without
// touching email or the database.
import { createServer } from 'node:http';
import { MOCK_RESEND_PORT } from './mock-resend.js';

const otpByEmail = new Map<string, string>();
const base = `http://127.0.0.1:${MOCK_RESEND_PORT}`;

async function readBody(req: import('node:http').IncomingMessage): Promise<string> {
	const chunks: Buffer[] = [];
	for await (const chunk of req) chunks.push(chunk as Buffer);
	return Buffer.concat(chunks).toString('utf8');
}

const server = createServer((req, res) => {
	void (async () => {
		if (req.method === 'POST' && req.url === '/emails') {
			const raw = await readBody(req);
			try {
				const body = JSON.parse(raw) as { to?: string | string[]; text?: string };
				const to = Array.isArray(body.to) ? body.to[0] : body.to;
				const code = body.text?.match(/\b(\d{6})\b/)?.[1];
				if (to && code) otpByEmail.set(to.toLowerCase(), code);
			} catch {
				// malformed body: nothing to capture, still answer like Resend would
			}
			res.writeHead(200, { 'content-type': 'application/json' });
			res.end(JSON.stringify({ id: 'mock-resend-email-id' }));
			return;
		}

		if (req.method === 'GET' && req.url?.startsWith('/otp')) {
			const email = new URL(req.url, base).searchParams.get('email');
			const otp = email ? (otpByEmail.get(email.toLowerCase()) ?? null) : null;
			res.writeHead(200, { 'content-type': 'application/json' });
			res.end(JSON.stringify({ otp }));
			return;
		}

		res.writeHead(404);
		res.end();
	})();
});

server.listen(MOCK_RESEND_PORT, () => {
	console.log(`mock Resend server listening on :${MOCK_RESEND_PORT}`);
});
