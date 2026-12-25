<script lang="ts">
	import {
		Avatar,
		BottomNav,
		Button,
		IconButton,
		ScreenHeader,
		Sidebar,
		TextField,
		Toast
	} from '#lib/ui/index.js';
	import type { Role } from '#lib/ui/index.js';
	import Share2 from '@lucide/svelte/icons/share-2';

	let role: Role = $state('lider');
	let nombre: string = $state('');
	let showToast: boolean = $state(false);

	const roles: { value: Role; label: string }[] = [
		{ value: 'admin', label: 'Admin' },
		{ value: 'lider', label: 'Líder' },
		{ value: 'asistente', label: 'Asistente' }
	];
</script>

<svelte:head>
	<title>Grupos de Conexión</title>
</svelte:head>

<div class="flex min-h-screen bg-paper">
	<Sidebar {role} currentPath="/grupo" />

	<main class="flex-1 px-4 pb-28 lg:px-10 lg:pb-10">
		<ScreenHeader
			eyebrow="Vista previa · solo demo"
			title="Casa"
			subtitle="Cada casa, una familia."
		>
			{#snippet actions()}
				<IconButton aria-label="Compartir" onclick={() => (showToast = true)}>
					<Share2 aria-hidden="true" size={20} strokeWidth={1.75} />
				</IconButton>
			{/snippet}
		</ScreenHeader>

		<section class="flex flex-col gap-6">
			<div>
				<p class="mic mb-2 text-ink-3">Ver como</p>
				<div class="flex gap-2">
					{#each roles as r (r.value)}
						<Button
							variant={role === r.value ? 'ink' : 'ghost'}
							size="sm"
							onclick={() => (role = r.value)}
						>
							{r.label}
						</Button>
					{/each}
				</div>
			</div>

			<div class="flex items-center gap-3">
				<Avatar name="Sofía Ramírez" />
				<Avatar name="Marcos Díaz" variant="paper" size="sm" />
				<p class="text-[14px] text-ink-2">Avatares con iniciales</p>
			</div>

			<TextField label="Nombre completo" bind:value={nombre} placeholder="Sofía Ramírez" required />

			<div class="flex flex-wrap gap-3">
				<Button variant="accent">Tomar asistencia</Button>
				<Button variant="ink">Mostrar QR</Button>
				<Button variant="rust">Cambiar</Button>
				<Button variant="destructive">Archivar grupo</Button>
			</div>
		</section>
	</main>
</div>

<BottomNav {role} currentPath="/grupo" />

{#if showToast}
	<Toast
		message="Guardado"
		onUndo={() => (showToast = false)}
		onDismiss={() => (showToast = false)}
	/>
{/if}
