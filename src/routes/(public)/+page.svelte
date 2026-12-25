<script lang="ts">
	import { Button, TextField } from '#lib/ui/index.js';

	let email = $state('');
</script>

<svelte:head>
	<title>Grupos de Conexión</title>
</svelte:head>

<div class="flex min-h-screen flex-col lg:flex-row">
	<section
		class="relative flex flex-1 flex-col justify-between bg-ink px-6 pb-10 pt-6 text-paper
			lg:flex-none lg:basis-1/2 lg:justify-center lg:gap-16 lg:px-16 lg:py-16"
	>
		<div class="flex items-center justify-between lg:hidden">
			<p class="mic text-paper/70">Grupos de Conexión</p>
			<p class="mic text-paper/70">Grupos de conexión</p>
		</div>

		<div
			class="flex flex-1 flex-col items-center justify-center text-center lg:flex-none lg:items-start lg:text-left"
		>
			<p class="ser text-[22px] text-paper/80">Estás en</p>
			<h1 class="disp text-[72px] text-paper lg:text-[104px]">Casa</h1>
			<p class="mic mt-3 text-paper/70">Cada casa, una familia</p>
		</div>

		<p class="hidden text-[13px] text-paper/60 lg:block">
			¿Vienes a marcar asistencia? Usa el link que te envió tu líder, no necesitas cuenta.
		</p>
	</section>

	<section
		class="rounded-t-[var(--radius-sheet)] bg-paper px-6 pb-10 pt-8
			lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:rounded-none lg:px-16 lg:py-16"
	>
		<h2 class="disp text-[28px] text-ink">Entra a tu grupo</h2>
		<form method="POST" class="mt-6 flex flex-col gap-4">
			<TextField
				label="Correo"
				name="email"
				type="email"
				bind:value={email}
				placeholder="tu@correo.cl"
				autocomplete="email"
				required
			/>
			<Button type="submit" class="w-full">Continuar</Button>
			<p class="text-[13px] text-ink-3">
				Te enviaremos un código de 6 números si tu correo está registrado.
			</p>
		</form>
		<p class="mt-6 text-[13px] text-ink-3 lg:hidden">
			¿Vienes a marcar asistencia? Usa el link que te envió tu líder, no necesitas cuenta.
		</p>
	</section>
</div>
