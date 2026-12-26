<!--
	Líder · Mi grupo (doc 02 §3.4) — a later M1 issue builds the real screen.
	This placeholder only exists so M0-21's post-login redirect for
	leaders/asistentes (/c/{slug}/grupo) lands somewhere instead of a 404.
-->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Mi grupo · {data.church.name}</title>
</svelte:head>

<div class="flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
	<h1 class="disp text-[28px] text-ink">Mi grupo · {data.church.name}</h1>
	<p class="text-[14px] text-ink-3">Próximamente.</p>
</div>
