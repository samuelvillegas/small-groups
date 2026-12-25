<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<HTMLInputAttributes, 'id' | 'value'> & {
		label: string;
		value: string;
		hint?: string;
		error?: string;
		id?: string;
	};

	let {
		label,
		value = $bindable(),
		hint,
		error,
		id,
		type = 'text',
		class: className,
		required,
		...rest
	}: Props = $props();

	const generatedId = $props.id();
	const fieldId = $derived(id ?? generatedId);
	const hintId = $derived(`${fieldId}-hint`);
	const errorId = $derived(`${fieldId}-error`);
</script>

<div class="flex flex-col gap-1.5">
	<label for={fieldId} class="mic text-ink-2">
		{label}{#if required}<span class="text-rust" aria-hidden="true"> *</span>{/if}
	</label>
	<input
		{type}
		id={fieldId}
		bind:value
		{required}
		aria-describedby={error ? errorId : hint ? hintId : undefined}
		aria-invalid={error ? 'true' : undefined}
		class="h-11 rounded-[12px] border border-line-2 bg-surface px-4 text-[16px] text-ink
			placeholder:text-ink-3 focus-visible:outline focus-visible:outline-3
			focus-visible:outline-offset-2 focus-visible:outline-accent
			{error ? 'border-rust' : ''} {className ?? ''}"
		{...rest}
	/>
	{#if error}
		<p id={errorId} class="text-[13px] text-rust">{error}</p>
	{:else if hint}
		<p id={hintId} class="text-[13px] text-ink-3">{hint}</p>
	{/if}
</div>
