<!--
	Perfil y sesiones (doc 02 §3.0b, Perfil.dc.html / Desk-Perfil.dc.html):
	account info, active sessions, "Cerrar sesión" and "Cerrar sesión en
	todos los dispositivos". Same markup serves phone and desktop — the
	design's two boards differ only in layout (stacked vs. side-by-side
	cards), not content, so this follows doc 05 §4 ("Every feature exists on
	both... desktop only changes the layout").
-->
<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { resolve } from '$app/paths';
	import { Avatar, Button, ScreenHeader, SessionRow } from '#lib/ui/index.js';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Perfil y sesiones · {data.account.churchName}</title>
</svelte:head>

<div class="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-5 pb-10 pt-4 lg:px-10 lg:pt-10">
	<ScreenHeader title={data.account.name} eyebrow="Tu perfil" />

	<div class="flex items-center gap-3.5 lg:hidden">
		<Avatar name={data.account.name} size="lg" />
	</div>

	<div class="flex flex-col gap-5 lg:flex-row lg:items-start">
		<section aria-label="Tu cuenta" class="flex flex-1 flex-col gap-4">
			<div class="flex flex-col rounded-[14px] bg-surface px-4">
				<div class="flex min-h-[52px] flex-col justify-center gap-0.5 border-b border-line py-1.5">
					<span class="mic text-ink-3">Correo para entrar</span>
					<span class="text-[15px] font-bold text-ink">{data.account.email}</span>
				</div>
				<div class="flex min-h-[52px] flex-col justify-center gap-0.5 border-b border-line py-1.5">
					<span class="mic text-ink-3">Iglesia</span>
					<span class="text-[15px] font-bold text-ink">{data.account.churchName}</span>
				</div>
				<div class="flex min-h-[52px] flex-col justify-center gap-0.5 py-1.5">
					<span class="mic text-ink-3">Rol</span>
					<span class="text-[15px] font-bold text-ink">{data.account.roleLabel}</span>
				</div>
			</div>

			{#if data.account.groupShortcut}
				<a
					href={resolve('/c/[church]/grupo', { church: data.account.groupShortcut.churchSlug })}
					class="flex min-h-14 items-center gap-3 rounded-[14px] bg-ink px-3.5 text-paper
						no-underline focus-visible:outline focus-visible:outline-3
						focus-visible:outline-offset-2 focus-visible:outline-accent"
				>
					<span class="flex flex-1 flex-col gap-0.5">
						<span class="text-[15px] font-bold">{data.account.groupShortcut.label}</span>
						<span class="text-[12px] text-line-2">También eres admin de la iglesia</span>
					</span>
					<ChevronRight aria-hidden="true" size={20} strokeWidth={2} />
				</a>
			{/if}

			<form method="POST" action="?/signOut" class="self-start">
				<Button type="submit" variant="ghost">Cerrar sesión</Button>
			</form>
		</section>

		<section
			aria-labelledby="sesiones-activas"
			class="flex flex-1 flex-col gap-3 rounded-[14px] bg-surface p-4"
		>
			<h2 id="sesiones-activas" class="mic text-ink-3">Sesiones activas</h2>
			<div class="flex flex-col">
				{#each data.sessions as session (session.id)}
					<SessionRow
						device={session.device}
						lastActive={session.isCurrent ? 'Ahora' : session.lastActive}
						isCurrent={session.isCurrent}
					/>
				{/each}
			</div>
			<form method="POST" action="?/signOutEverywhere">
				<Button type="submit" variant="destructive" class="w-full">
					Cerrar sesión en todos los dispositivos
				</Button>
			</form>
			{#if form && 'signedOutEverywhere' in form && form.signedOutEverywhere}
				<p class="text-[13px] text-ink-2" role="status">
					Cerraste sesión en los demás dispositivos.
				</p>
			{/if}
		</section>
	</div>
</div>
