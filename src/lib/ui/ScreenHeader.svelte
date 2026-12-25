<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import IconButton from './IconButton.svelte';

	type Props = {
		title: string;
		eyebrow?: string;
		subtitle?: string;
		onBack?: () => void;
		actions?: Snippet;
	};

	let { title, eyebrow, subtitle, onBack, actions }: Props = $props();
</script>

<header class="flex flex-col gap-3 py-4">
	<div class="flex items-center justify-between gap-2">
		{#if onBack}
			<IconButton aria-label="Volver" onclick={onBack}>
				<ArrowLeft aria-hidden="true" size={20} strokeWidth={1.75} />
			</IconButton>
		{/if}
		{#if actions}
			<div class="ml-auto flex items-center gap-2">
				{@render actions()}
			</div>
		{/if}
	</div>
	<div>
		{#if eyebrow}
			<p class="mic text-ink-3">{eyebrow}</p>
		{/if}
		<h1 class="disp text-[32px] text-ink lg:text-[52px]">{title}</h1>
		{#if subtitle}
			<p class="ser mt-1 text-[18px] text-ink-2">{subtitle}</p>
		{/if}
	</div>
</header>
