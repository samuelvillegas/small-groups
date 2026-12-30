// Exercises the real sharp pipeline against a throwaway directory (no
// filesystem mocking: sharp's resize/encode behaviour is the thing worth
// checking). UPLOADS_DIR is set per-test via vi.mock of $env/dynamic/private,
// same approach the rest of the app uses to make that module testable
// outside of `vite dev` (see src/env.ts).
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let uploadsDir: string;

vi.mock('$env/dynamic/private', () => ({
	get env() {
		return { UPLOADS_DIR: uploadsDir };
	}
}));

async function pngFile(width: number, height: number): Promise<File> {
	const buffer = await sharp({
		create: { width, height, channels: 3, background: { r: 200, g: 50, b: 50 } }
	})
		.png()
		.toBuffer();
	return new File([buffer], 'logo.png', { type: 'image/png' });
}

describe('uploads.ts', () => {
	beforeEach(async () => {
		uploadsDir = await mkdtemp(join(tmpdir(), 'small-groups-uploads-'));
	});

	afterEach(async () => {
		await rm(uploadsDir, { recursive: true, force: true });
	});

	it('saveChurchLogo() writes a WebP file under {church_id}/logo.webp', async () => {
		const { saveChurchLogo, churchLogoRelativePath } = await import('./uploads.js');
		const relativePath = await saveChurchLogo('church-1', await pngFile(100, 100));

		expect(relativePath).toBe(churchLogoRelativePath('church-1'));
		const files = await readdir(join(uploadsDir, 'church-1'));
		expect(files).toEqual(['logo.webp']);
	});

	it('resizes an oversized image down to the 1600px max dimension', async () => {
		const { saveChurchLogo } = await import('./uploads.js');
		const relativePath = await saveChurchLogo('church-2', await pngFile(2000, 1000));

		const metadata = await sharp(join(uploadsDir, relativePath)).metadata();
		expect(metadata.format).toBe('webp');
		expect(metadata.width).toBe(1600);
		expect(metadata.height).toBe(800);
	});

	it('does not enlarge a small image', async () => {
		const { saveChurchLogo } = await import('./uploads.js');
		const relativePath = await saveChurchLogo('church-3', await pngFile(50, 50));

		const metadata = await sharp(join(uploadsDir, relativePath)).metadata();
		expect(metadata.width).toBe(50);
		expect(metadata.height).toBe(50);
	});

	it('a new logo overwrites the old one at the same path', async () => {
		const { saveChurchLogo } = await import('./uploads.js');
		await saveChurchLogo('church-4', await pngFile(100, 100));
		const relativePath = await saveChurchLogo('church-4', await pngFile(200, 200));

		const files = await readdir(join(uploadsDir, 'church-4'));
		expect(files).toEqual(['logo.webp']); // still exactly one file, not logo-2.webp etc.
		const metadata = await sharp(join(uploadsDir, relativePath)).metadata();
		expect(metadata.width).toBe(200);
	});

	it('readUpload() reads back what saveChurchLogo() wrote', async () => {
		const { saveChurchLogo, readUpload } = await import('./uploads.js');
		const relativePath = await saveChurchLogo('church-5', await pngFile(100, 100));

		const bytes = await readUpload(relativePath);
		const metadata = await sharp(bytes).metadata();
		expect(metadata.format).toBe('webp');
	});

	it('readUpload() refuses a path that escapes UPLOADS_DIR', async () => {
		const { readUpload } = await import('./uploads.js');
		await expect(readUpload('../../etc/passwd')).rejects.toThrow(/outside UPLOADS_DIR/);
	});
});
