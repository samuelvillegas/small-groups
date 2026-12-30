import { describe, expect, it } from 'vitest';
import { describeDevice } from './device.js';

const IPHONE_SAFARI =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME =
	'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const MAC_CHROME =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WINDOWS_EDGE =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0';
const MAC_SAFARI =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';

describe('describeDevice', () => {
	it('labels an iPhone by device name alone', () => {
		expect(describeDevice(IPHONE_SAFARI)).toBe('iPhone');
	});

	it('labels an Android phone by device name alone', () => {
		expect(describeDevice(ANDROID_CHROME)).toBe('Android');
	});

	it('pairs the browser with "computadora" on a Mac', () => {
		expect(describeDevice(MAC_CHROME)).toBe('Chrome · computadora');
	});

	it('recognizes Edge on Windows', () => {
		expect(describeDevice(WINDOWS_EDGE)).toBe('Edge · computadora');
	});

	it('recognizes Safari on a Mac', () => {
		expect(describeDevice(MAC_SAFARI)).toBe('Safari · computadora');
	});

	it('falls back for a missing user agent', () => {
		expect(describeDevice(null)).toBe('Dispositivo desconocido');
		expect(describeDevice(undefined)).toBe('Dispositivo desconocido');
	});
});
