<!--
	Admin · Nuevo grupo (doc 02 §3.2; canvas Admin-NuevoGrupo.dc.html,
	Desk-GrupoForm.dc.html). Name, day, time, address and 1–2 equal leaders,
	each either an existing church member or a brand-new name + email
	(doc 02 §3.0c). One component serves mobile and desktop, same as Ajustes
	(M1-11): the `lg:` breakpoints change layout, not the component tree.

	"Agregar segundo líder" is hidden once a second leader slot is open, and
	each leader slot has its own "Quitar" (aria "Quitar a …", doc 02 §3.2).
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { BottomNav, Button, Sidebar, TextField } from '#lib/ui/index.js';
	import type { GroupFormErrors, LeaderFormValues } from '#lib/server/group-form.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values ?? {
			name: '',
			weekday: '',
			startTime: '',
			address: '',
			leaders: [{ name: '', email: '' } satisfies LeaderFormValues]
		}
	);

	let name = $state(initial.name);
	let weekday = $state(initial.weekday);
	let startTime = $state(initial.startTime);
	let address = $state(initial.address);

	type LeaderMode = 'existing' | 'new';
	type LeaderSlot = { mode: LeaderMode; name: string; email: string; pick: string };

	function toSlot(leader: LeaderFormValues | undefined): LeaderSlot {
		if (!leader) return { mode: 'new', name: '', email: '', pick: '' };
		const isExisting = data.leaderCandidates.some(
			(c) => c.email.toLowerCase() === leader.email.toLowerCase()
		);
		return {
			mode: isExisting ? 'existing' : 'new',
			name: leader.name,
			email: leader.email,
			pick: isExisting ? leader.email : ''
		};
	}

	let leader0 = $state(toSlot(initial.leaders[0]));
	let leader1: LeaderSlot | null = $state(initial.leaders[1] ? toSlot(initial.leaders[1]) : null);
	let submitting = $state(false);

	function addSecondLeader() {
		leader1 = { mode: 'new', name: '', email: '', pick: '' };
	}

	function removeSecondLeader() {
		leader1 = null;
	}

	function onPick(slot: LeaderSlot, email: string) {
		slot.pick = email;
		const candidate = data.leaderCandidates.find((c) => c.email === email);
		if (candidate) {
			slot.name = candidate.name;
			slot.email = candidate.email;
		}
	}

	const errors = $derived<GroupFormErrors>(form?.errors ?? {});
	const leaderErrors = $derived(errors.leaderErrors ?? []);
</script>

<svelte:head>
	<title>Admin · Nuevo grupo · {data.church.name}</title>
</svelte:head>

<div class="flex min-h-screen lg:items-start">
	<Sidebar role="admin" />

	<div class="mx-auto w-full max-w-3xl flex-1 px-6 pb-28 pt-6 lg:px-16 lg:py-16 lg:pb-16">
		<header class="flex flex-col gap-2 pb-6">
			<p class="mic text-ink-3">Admin · {data.church.name}</p>
			<h1 class="disp text-[32px] text-ink lg:text-[56px]">Nuevo grupo</h1>
		</header>

		<form
			method="POST"
			action="?/create"
			class="flex flex-col gap-5 rounded-[18px] bg-surface p-6 lg:p-7"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					submitting = false;
					await update();
				};
			}}
		>
			<h2 class="disp text-[24px] text-ink lg:text-[32px]">Datos del grupo</h2>

			<TextField
				label="Nombre del grupo"
				name="name"
				bind:value={name}
				required
				error={errors.name}
			/>

			<div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
				<div class="flex flex-col gap-1.5">
					<label for="ng-dia" class="mic text-ink-2">Día</label>
					<select
						id="ng-dia"
						name="weekday"
						bind:value={weekday}
						required
						class="h-11 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px] text-ink
							focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2
							focus-visible:outline-accent"
					>
						<option value="" disabled>Elige un día</option>
						{#each data.weekdayOptions as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
					{#if errors.weekday}
						<p class="text-[13px] text-rust">{errors.weekday}</p>
					{/if}
				</div>

				<TextField
					label="Hora"
					name="startTime"
					type="time"
					bind:value={startTime}
					required
					error={errors.startTime}
				/>
			</div>

			<TextField
				label="Dirección"
				name="address"
				bind:value={address}
				required
				error={errors.address}
			/>

			<div class="flex flex-col gap-4 border-t border-line pt-5">
				<h2 class="disp text-[24px] text-ink lg:text-[32px]">Líderes · uno o dos</h2>

				{#if errors.leaders}
					<p class="text-[13px] text-rust" role="alert">{errors.leaders}</p>
				{/if}

				<fieldset class="flex flex-col gap-3 rounded-[14px] border border-line-2 p-4">
					<legend class="mic px-1 text-ink-2">Líder 1</legend>
					<div class="flex gap-4">
						<label class="flex items-center gap-2 text-[14px] text-ink">
							<input type="radio" bind:group={leader0.mode} value="existing" />
							Miembro existente
						</label>
						<label class="flex items-center gap-2 text-[14px] text-ink">
							<input type="radio" bind:group={leader0.mode} value="new" />
							Persona nueva
						</label>
					</div>

					{#if leader0.mode === 'existing'}
						<select
							aria-label="Elige un líder existente"
							bind:value={leader0.pick}
							onchange={(e) => onPick(leader0, e.currentTarget.value)}
							class="h-11 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px] text-ink"
						>
							<option value="" disabled>Elige una persona</option>
							{#each data.leaderCandidates as candidate (candidate.email)}
								<option value={candidate.email}>{candidate.name} · {candidate.email}</option>
							{/each}
						</select>
					{:else}
						<div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
							<TextField
								label="Nombre"
								bind:value={leader0.name}
								required
								error={leaderErrors[0]?.name}
							/>
							<TextField
								label="Correo"
								type="email"
								bind:value={leader0.email}
								required
								error={leaderErrors[0]?.email}
							/>
						</div>
					{/if}
					<input type="hidden" name="leaderName0" value={leader0.name} />
					<input type="hidden" name="leaderEmail0" value={leader0.email} />
				</fieldset>

				{#if leader1}
					<fieldset class="flex flex-col gap-3 rounded-[14px] border border-line-2 p-4">
						<legend class="mic px-1 text-ink-2">Líder 2</legend>
						<div class="flex gap-4">
							<label class="flex items-center gap-2 text-[14px] text-ink">
								<input type="radio" bind:group={leader1.mode} value="existing" />
								Miembro existente
							</label>
							<label class="flex items-center gap-2 text-[14px] text-ink">
								<input type="radio" bind:group={leader1.mode} value="new" />
								Persona nueva
							</label>
						</div>

						{#if leader1.mode === 'existing'}
							<select
								aria-label="Elige un líder existente"
								bind:value={leader1.pick}
								onchange={(e) => onPick(leader1!, e.currentTarget.value)}
								class="h-11 rounded-[12px] border border-line-2 bg-surface px-3 text-[16px] text-ink"
							>
								<option value="" disabled>Elige una persona</option>
								{#each data.leaderCandidates as candidate (candidate.email)}
									<option value={candidate.email}>{candidate.name} · {candidate.email}</option>
								{/each}
							</select>
						{:else}
							<div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
								<TextField
									label="Nombre"
									bind:value={leader1.name}
									required
									error={leaderErrors[1]?.name}
								/>
								<TextField
									label="Correo"
									type="email"
									bind:value={leader1.email}
									required
									error={leaderErrors[1]?.email}
								/>
							</div>
						{/if}
						<input type="hidden" name="leaderName1" value={leader1.name} />
						<input type="hidden" name="leaderEmail1" value={leader1.email} />

						<Button
							type="button"
							variant="ghost"
							size="sm"
							class="self-start"
							aria-label="Quitar a líder 2"
							onclick={removeSecondLeader}
						>
							Quitar líder 2
						</Button>
					</fieldset>
				{:else}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class="self-start"
						onclick={addSecondLeader}
					>
						Agregar segundo líder
					</Button>
				{/if}
			</div>

			{#if form?.formError}
				<p class="text-[13px] text-rust" role="alert">{form.formError}</p>
			{/if}

			<Button type="submit" disabled={submitting} class="self-start">Crear grupo</Button>
		</form>
	</div>
</div>

<BottomNav role="admin" />
