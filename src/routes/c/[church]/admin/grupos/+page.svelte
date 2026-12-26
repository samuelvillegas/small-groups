<!--
	Admin · Todos los grupos (doc 02 §3.1) — M1-03/M1-04 build the real screen.
	This placeholder only exists so M0-21's post-login redirect for admins
	(/c/{slug}/admin/grupos) lands somewhere instead of a 404.
-->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Admin · {data.church.name}</title>
</svelte:head>

<div class="flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
	<h1 class="disp text-[28px] text-ink">Admin · {data.church.name}</h1>
	<p class="text-[14px] text-ink-3">Todos los grupos — próximamente.</p>
</div>
