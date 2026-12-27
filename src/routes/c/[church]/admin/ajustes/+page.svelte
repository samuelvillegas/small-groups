<!--
	Admin · Ajustes (doc 02 §3.13; canvas project/Admin-Ajustes.dc.html,
	Desk-Ajustes.dc.html). Church name, logo, timezone, country code and the
	"Baja" threshold — the only fields M1-11's backlog entry asks for.

	The canvas's board also shows a "Sesiones activas · tu cuenta" panel
	(the admin closing their own sessions). That's not in M1-11's acceptance
	criteria and isn't wired to any session-listing API yet, so it's left out
	here — flagged in the PR as a gap, not silently dropped.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { BottomNav, Button, Sidebar, TextField } from '#lib/ui/index.js';
	import type { ChurchSettingsErrors } from '#lib/server/church-settings.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const logoUrl = $derived(resolve('/c/[church]/logo', { church: data.church.slug }));

	const initial = $derived((form?.values as typeof data.settings | undefined) ?? data.settings);

	let name = $state(initial.name);
	let timezone = $state(initial.timezone);
	let defaultCountryCode = $state(initial.defaultCountryCode);
	let lowAttendancePercent = $state(initial.lowAttendancePercent);
	let logoPreview: string | null = $state(null);
	let submitting = $state(false);

	const hasLogo = $derived(logoPreview !== null || data.settings.logoPath !== null);

	function onLogoChange(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (logoPreview) URL.revokeObjectURL(logoPreview);
		logoPreview = URL.createObjectURL(file);
	}

	const errors = $derived<ChurchSettingsErrors>(form?.errors ?? {});
</script>

<svelte:head>
	<title>Admin · Ajustes · {data.church.name}</title>
</svelte:head>

<div class="flex min-h-screen lg:items-start">
	<Sidebar role="admin" />

	<div class="mx-auto w-full max-w-3xl flex-1 px-6 pb-28 pt-6 lg:px-16 lg:py-16 lg:pb-16">
		<header class="flex flex-col gap-2 pb-6">
			<p class="mic text-ink-3">Admin · {data.church.name}</p>
			<h1 class="disp text-[32px] text-ink lg:text-[56px]">Ajustes</h1>
		</header>

		<form
			method="POST"
			action="?/update"
			enctype="multipart/form-data"
			class="flex flex-col gap-5 rounded-[18px] bg-surface p-6 lg:p-7"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					submitting = false;
					await update();
				};
			}}
		>
			<h2 class="disp text-[24px] text-ink lg:text-[32px]">Tu iglesia</h2>

			<div class="flex flex-wrap items-center gap-4">
				<label
					class="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[12px] bg-surface-off text-[11px] font-bold text-ink-2 lg:h-[88px] lg:w-[88px] lg:rounded-[16px]"
				>
					{#if logoPreview}
						<img src={logoPreview} alt="" class="h-full w-full object-cover" />
					{:else if data.settings.logoPath}
						<img
							src={logoUrl}
							alt="Logo de {data.church.name}"
							class="h-full w-full object-cover"
						/>
					{:else}
						<span>Logo</span>
					{/if}
					<input
						type="file"
						name="logo"
						accept="image/*"
						class="sr-only"
						onchange={onLogoChange}
						aria-label={hasLogo ? 'Cambiar logo' : 'Subir logo'}
					/>
				</label>

				<div class="min-w-[220px] flex-1">
					<TextField
						label="Nombre"
						name="name"
						bind:value={name}
						required
						placeholder="[Tu iglesia]"
						error={errors.name}
					/>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="flex flex-col gap-1.5">
					<label for="aj-zona" class="mic text-ink-2">Zona horaria</label>
					<select
						id="aj-zona"
						name="timezone"
						bind:value={timezone}
						class="h-11 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px] text-ink
							focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2
							focus-visible:outline-accent"
					>
						{#each data.timezoneOptions as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
					{#if errors.timezone}
						<p class="text-[13px] text-rust">{errors.timezone}</p>
					{/if}
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="aj-pais" class="mic text-ink-2">Código de país</label>
					<select
						id="aj-pais"
						name="defaultCountryCode"
						bind:value={defaultCountryCode}
						class="h-11 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px] text-ink
							focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2
							focus-visible:outline-accent"
					>
						{#each data.countryCodeOptions as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
					{#if errors.defaultCountryCode}
						<p class="text-[13px] text-rust">{errors.defaultCountryCode}</p>
					{/if}
				</div>
			</div>

			<div class="flex flex-col gap-1.5">
				<label for="aj-baja" class="mic text-ink-2">Asistencia baja</label>
				<div class="flex flex-wrap items-center gap-3">
					<input
						id="aj-baja"
						name="lowAttendancePercent"
						type="number"
						min="10"
						max="90"
						bind:value={lowAttendancePercent}
						class="h-11 w-24 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px]
							text-ink focus-visible:outline focus-visible:outline-3
							focus-visible:outline-offset-2 focus-visible:outline-accent"
					/>
					<span class="flex-1 text-[13px] leading-snug text-ink-2">
						% · Un grupo se marca <b class="text-rust">Baja</b> si en su última junta vino menos de este
						porcentaje.
					</span>
				</div>
				{#if errors.lowAttendancePercent}
					<p class="text-[13px] text-rust">{errors.lowAttendancePercent}</p>
				{/if}
			</div>

			{#if form?.logoError}
				<p class="text-[13px] text-rust" role="alert">{form.logoError}</p>
			{/if}

			{#if form?.saved}
				<p class="text-[13px] font-bold text-success" role="status">Guardado</p>
			{/if}

			<Button type="submit" disabled={submitting} class="self-start">Guardar ajustes</Button>
		</form>
	</div>
</div>

<BottomNav role="admin" />
