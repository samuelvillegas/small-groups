<script lang="ts">
	type Props = {
		message: string;
		undoLabel?: string;
		onUndo?: () => void;
		onDismiss?: () => void;
	};

	let { message, undoLabel = 'Deshacer', onUndo, onDismiss }: Props = $props();
</script>

<div
	role="status"
	aria-live="polite"
	class="dc-toast fixed inset-x-4 z-50 flex items-center justify-between gap-4 rounded-full
		bg-ink px-5 py-3 text-paper shadow-lg"
	style="bottom: calc(16px + env(safe-area-inset-bottom));"
>
	<p class="text-[14px]">{message}</p>
	<div class="flex shrink-0 items-center gap-2">
		{#if onUndo}
			<button
				type="button"
				onclick={onUndo}
				class="mic text-accent focus-visible:outline focus-visible:outline-3
					focus-visible:outline-offset-2 focus-visible:outline-accent"
			>
				{undoLabel}
			</button>
		{/if}
		{#if onDismiss}
			<button
				type="button"
				onclick={onDismiss}
				aria-label="Cerrar"
				class="text-paper focus-visible:outline focus-visible:outline-3
					focus-visible:outline-offset-2 focus-visible:outline-accent"
			>
				&times;
			</button>
		{/if}
	</div>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.dc-toast {
			animation: var(--animate-dc-up);
		}
	}
</style>
