<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Variant = 'accent' | 'ink' | 'ghost' | 'rust' | 'destructive';
	type Size = 'md' | 'sm';

	type Props = HTMLButtonAttributes & {
		variant?: Variant;
		size?: Size;
		children: Snippet;
	};

	let {
		variant = 'accent',
		size = 'md',
		type = 'button',
		class: className,
		children,
		...rest
	}: Props = $props();

	const variantClasses: Record<Variant, string> = {
		accent: 'bg-accent text-ink hover:brightness-95',
		ink: 'bg-ink text-paper hover:brightness-110',
		ghost: 'bg-transparent text-ink border border-line-2 hover:bg-surface-off',
		rust: 'bg-transparent text-rust hover:bg-rust-soft',
		destructive: 'bg-transparent text-rust border border-rust hover:bg-rust-soft'
	};

	const sizeClasses: Record<Size, string> = {
		md: 'h-[52px] px-6 text-[16px]',
		sm: 'h-11 px-4 text-[14px]'
	};
</script>

<button
	{type}
	class="inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors
		focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent
		disabled:cursor-not-allowed disabled:opacity-50
		{variantClasses[variant]} {sizeClasses[size]} {className ?? ''}"
	{...rest}
>
	{@render children()}
</button>
