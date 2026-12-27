// Doc 01 §5 (`UPLOADS_DIR`), doc 03 §6: "Group photo, church logo | WebP files
// under UPLOADS_DIR", resized with sharp (max 1600 px), a new photo overwrites
// the old one, served by an app route that checks the church rather than by a
// public path. M1-11 adds only the church-logo half; M1-08 (group photo
// upload) is expected to reuse `uploadsDir()` / `MAX_DIMENSION` for groups.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import sharp from 'sharp';
import { env } from '$env/dynamic/private';

const MAX_DIMENSION = 1600;

function uploadsDir(): string {
	if (!env.UPLOADS_DIR) throw new Error('UPLOADS_DIR is not set');
	return env.UPLOADS_DIR;
}

/** `{church_id}/logo.webp`, relative — this is what `church.logo_path` stores (doc 03 §6). */
export function churchLogoRelativePath(churchId: string): string {
	return `${churchId}/logo.webp`;
}

/**
 * Resizes `file` to WebP (max 1600px, preserving aspect ratio) and writes it
 * to `UPLOADS_DIR/{church_id}/logo.webp`, overwriting any previous logo.
 * Returns the relative path to store in `church.logo_path`.
 */
export async function saveChurchLogo(churchId: string, file: File): Promise<string> {
	const relativePath = churchLogoRelativePath(churchId);
	const absolutePath = join(uploadsDir(), relativePath);
	await mkdir(dirname(absolutePath), { recursive: true });

	const input = Buffer.from(await file.arrayBuffer());
	const webp = await sharp(input)
		.rotate() // respect EXIF orientation before resizing
		.resize({
			width: MAX_DIMENSION,
			height: MAX_DIMENSION,
			fit: 'inside',
			withoutEnlargement: true
		})
		.webp()
		.toBuffer();

	await writeFile(absolutePath, webp);
	return relativePath;
}

/**
 * Reads a stored upload back for serving. `relativePath` must already be a
 * value this app itself wrote (e.g. from `church.logo_path`) — never pass
 * through an unvalidated request param, since `normalize()` here only guards
 * against `..` escaping `UPLOADS_DIR`, not against an arbitrary absolute path.
 */
export async function readUpload(relativePath: string): Promise<Buffer> {
	const safePath = normalize(relativePath);
	if (safePath.startsWith('..') || safePath.startsWith('/')) {
		throw new Error(`Refusing to read outside UPLOADS_DIR: ${relativePath}`);
	}
	return readFile(join(uploadsDir(), safePath));
}
