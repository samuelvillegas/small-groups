// Not shipped by @sveltejs/kit's published types in this version; the module exists at
// runtime (resolved by the Vite plugin) but needs this ambient declaration for TS/ESLint.
// Must stay a script file (no top-level import/export) so `declare module` here is a fresh
// ambient declaration rather than an augmentation of an already-resolvable module.
declare module '$env/dynamic/private' {
	export const env: Record<string, string | undefined>;
}
