/**
 * Turns a session's raw `userAgent` (doc 02 §3.0b, Perfil's "Sesiones
 * activas") into a short label like "iPhone", "Chrome · computadora". No UA
 * parsing library is installed, so this is a short set of substring checks —
 * good enough to tell staff "which device is this", not a full UA parser.
 */
export function describeDevice(userAgent: string | null | undefined): string {
	if (!userAgent) return 'Dispositivo desconocido';

	const ua = userAgent;
	const isMobile = /Mobi|iPhone|Android/i.test(ua);

	let device: string;
	if (/iPhone/i.test(ua)) device = 'iPhone';
	else if (/iPad/i.test(ua)) device = 'iPad';
	else if (/Android/i.test(ua)) device = 'Android';
	else if (/Macintosh/i.test(ua)) device = 'Mac';
	else if (/Windows/i.test(ua)) device = 'Windows';
	else if (/Linux/i.test(ua)) device = 'Linux';
	else device = 'Dispositivo desconocido';

	let browser: string | null = null;
	if (/Edg\//i.test(ua)) browser = 'Edge';
	else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
	else if (/CriOS|Chrome/i.test(ua)) browser = 'Chrome';
	else if (/FxiOS|Firefox/i.test(ua)) browser = 'Firefox';
	else if (/Safari/i.test(ua)) browser = 'Safari';

	// On a phone/tablet, the device name alone is clearer ("iPhone") — the
	// canvas (Desk-Perfil.dc.html) doesn't pair a browser name with it. On a
	// computer, pair the browser with "computadora" ("Chrome · computadora"),
	// since the device name itself ("Mac"/"Windows") is less useful there.
	if (isMobile) return device;
	if (browser) return `${browser} · computadora`;
	return device === 'Dispositivo desconocido' ? device : `${device} · computadora`;
}
