<script lang="ts">
	import { Button } from '#lib/ui/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sin acceso · Grupos de Conexión</title>
</svelte:head>

<div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-paper px-6 text-center">
	<h1 class="disp text-[28px] text-ink">Sin acceso</h1>
	<p class="max-w-sm text-[16px] text-ink-2">
		Tu cuenta no tiene acceso. Habla con el administrador de tu iglesia.
	</p>
	{#if data.name}
		<p class="text-[13px] text-ink-3">Conectado como {data.name}</p>
	{/if}
	<form method="POST" action="?/signOut">
		<Button type="submit" variant="ghost">Cerrar sesión</Button>
	</form>
</div>
