<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Variant = 'ghost' | 'ink' | 'accent';

	type Props = HTMLButtonAttributes & {
		variant?: Variant;
		'aria-label': string;
		children: Snippet;
	};

	let { variant = 'ghost', type = 'button', class: className, children, ...rest }: Props = $props();

	const variantClasses: Record<Variant, string> = {
		ghost: 'bg-transparent text-ink hover:bg-surface-off',
		ink: 'bg-ink text-paper hover:brightness-110',
		accent: 'bg-accent text-ink hover:brightness-95'
	};
</script>

<button
	{type}
	class="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors
		focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent
		disabled:cursor-not-allowed disabled:opacity-50
		{variantClasses[variant]} {className ?? ''}"
	{...rest}
>
	{@render children()}
</button>
