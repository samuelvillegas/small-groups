<script lang="ts">
	import Smartphone from '@lucide/svelte/icons/smartphone';

	type Props = {
		device: string;
		lastActive: string;
		isCurrent: boolean;
	};

	let { device, lastActive, isCurrent }: Props = $props();
</script>

<div
	class="flex min-h-[48px] items-center gap-2.5 border-b border-line py-2 last:border-b-0 lg:min-h-14 lg:gap-3"
>
	<Smartphone aria-hidden="true" size={18} strokeWidth={2} class="shrink-0 text-ink-2" />
	<span class="flex-1 text-[14px] font-bold text-ink lg:text-[15px]">
		{device}{isCurrent ? ' · este dispositivo' : ''}
	</span>
	<span class="text-[13px] text-ink-2 lg:text-[14px]">{lastActive}</span>
</div>
