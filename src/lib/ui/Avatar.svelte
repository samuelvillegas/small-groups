<script lang="ts">
	type Variant = 'ink' | 'paper';
	type Size = 'sm' | 'md' | 'lg';

	type Props = {
		name: string;
		variant?: Variant;
		size?: Size;
	};

	let { name, variant = 'ink', size = 'md' }: Props = $props();

	function initials(fullName: string): string {
		const parts = fullName.trim().split(/\s+/).filter(Boolean);
		const first = parts[0]?.[0] ?? '';
		const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
		return (first + last).toUpperCase();
	}

	const variantClasses: Record<Variant, string> = {
		ink: 'bg-ink text-accent',
		paper: 'bg-paper text-ink'
	};

	const sizeClasses: Record<Size, string> = {
		sm: 'h-8 w-8 text-[12px]',
		md: 'h-11 w-11 text-[14px]',
		lg: 'h-14 w-14 text-[18px]'
	};
</script>

<span
	class="inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold
		{variantClasses[variant]} {sizeClasses[size]}"
	role="img"
	aria-label={name}
>
	{initials(name)}
</span>
