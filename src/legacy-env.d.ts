// Not shipped by @sveltejs/kit's published types in this version; the module exists at
// runtime (resolved by the Vite plugin) but needs this ambient declaration for TS/ESLint.
// Must stay a script file (no top-level import/export) so `declare module` here is a fresh
// ambient declaration rather than an augmentation of an already-resolvable module.
//
// Named `legacy-env.d.ts`, not `env.d.ts`: @sveltejs/kit reserves `src/env.ts` as the entry
// point for declaring runtime env vars (src/env.ts, added for M0-26). TypeScript pairs a
// same-basename `.d.ts` with its `.ts` sibling, which silently dropped this ambient
// declaration once `src/env.ts` existed — `$env/dynamic/private` stopped resolving even
// though nothing about the declaration itself changed.
declare module '$env/dynamic/private' {
	export const env: Record<string, string | undefined>;
}
