<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/ui/index.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let digits = $state(['', '', '', '', '', '']);
	let inputs: (HTMLInputElement | null)[] = $state([]);
	let seconds = $state(60);
	let submitting = $state(false);

	const otp = $derived(digits.join(''));
	const canResend = $derived(seconds <= 0);
	const resendLabel = $derived(
		canResend ? 'Reenviar código' : `Reenviar código en 0:${String(seconds).padStart(2, '0')}`
	);

	$effect(() => {
		const id = setInterval(() => {
			seconds = Math.max(0, seconds - 1);
		}, 1000);
		return () => clearInterval(id);
	});

	$effect(() => {
		if (form && 'error' in form && form.error) {
			digits = ['', '', '', '', '', ''];
			inputs[0]?.focus();
		}
	});

	$effect(() => {
		if (form && 'resent' in form && form.resent) {
			seconds = 60;
		}
	});

	function handleDigitInput(i: number, e: Event) {
		const target = e.currentTarget as HTMLInputElement;
		const digitsOnly = target.value.replace(/\D/g, '');

		if (digitsOnly.length > 1) {
			const chars = digitsOnly.split('');
			for (let j = 0; j < chars.length && i + j < 6; j++) digits[i + j] = chars[j] ?? '';
			inputs[Math.min(i + chars.length, 5)]?.focus();
			target.value = digits[i] ?? '';
			return;
		}

		digits[i] = digitsOnly;
		target.value = digitsOnly;
		if (digitsOnly && i < 5) inputs[i + 1]?.focus();
	}

	function handleKeydown(i: number, e: KeyboardEvent) {
		if (e.key === 'Backspace' && !digits[i] && i > 0) {
			digits[i - 1] = '';
			inputs[i - 1]?.focus();
		}
	}
</script>

<svelte:head>
	<title>Código de acceso · Grupos de Conexión</title>
</svelte:head>

<div class="flex min-h-screen flex-col lg:flex-row">
	<section
		class="relative flex flex-1 flex-col justify-between bg-ink px-6 pb-10 pt-6 text-paper
			lg:flex-none lg:basis-1/2 lg:justify-center lg:gap-16 lg:px-16 lg:py-16"
	>
		<div class="flex items-center justify-between lg:hidden">
			<p class="mic text-paper/70">[Tu iglesia]</p>
			<p class="mic text-paper/70">Grupos de conexión</p>
		</div>

		<div
			class="flex flex-1 flex-col items-center justify-center text-center lg:flex-none lg:items-start lg:text-left"
		>
			<p class="ser text-[22px] text-paper/80">Revisa tu</p>
			<h1 class="disp text-[72px] text-paper lg:text-[104px]">Correo</h1>
		</div>
	</section>

	<section
		class="rounded-t-[var(--radius-sheet)] bg-paper px-6 pb-10 pt-8
			lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:rounded-none lg:px-16 lg:py-16"
	>
		<h2 class="disp text-[28px] text-ink">Escribe el código</h2>
		<p class="mt-2 text-[15px] text-ink-3">
			Te enviamos un código de 6 números a <strong class="text-ink">{data.email}</strong> si tu correo
			está registrado. Vence en 10 minutos.
		</p>

		<form
			method="POST"
			action="?/verify"
			class="mt-6 flex flex-col gap-4"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					submitting = false;
					// `navigate: false`: on a wrong code, the action's own result
					// "location" is this URL's pathname + query, but `action="?/verify"`
					// resolves to `?/verify` alone (a query-only href replaces the
					// whole query string, doc'd browser behaviour, not SvelteKit),
					// dropping `?email=...`. Without this flag, SvelteKit's `enhance`
					// treats that as a different page, reloads, and `load` above
					// redirects to "/" for the missing email — bouncing the user home
					// instead of showing "Código incorrecto o vencido".
					await update({ navigate: false });
				};
			}}
		>
			<input type="hidden" name="email" value={data.email} />
			<input type="hidden" name="otp" value={otp} />

			<div class="flex justify-between gap-2">
				{#each digits as digit, i (i)}
					<input
						bind:this={inputs[i]}
						type="text"
						inputmode="numeric"
						maxlength="1"
						autocomplete={i === 0 ? 'one-time-code' : 'off'}
						value={digit}
						aria-label={`Dígito ${i + 1} del código`}
						oninput={(e) => handleDigitInput(i, e)}
						onkeydown={(e) => handleKeydown(i, e)}
						class="h-14 w-12 rounded-[12px] border border-line-2 bg-surface text-center text-[22px]
							font-bold text-ink focus-visible:outline focus-visible:outline-3
							focus-visible:outline-offset-2 focus-visible:outline-accent"
					/>
				{/each}
			</div>

			{#if form && 'error' in form && form.error}
				<p class="text-[13px] text-rust" role="alert">{form.error}</p>
			{/if}

			<Button type="submit" class="w-full" disabled={otp.length < 6 || submitting}>Entrar</Button>
		</form>

		<div class="mt-4 flex items-center justify-between">
			<form
				method="POST"
				action="?/resend"
				use:enhance={() => {
					return async ({ update }) => {
						// Same reason as the verify form above: keep the result on
						// this page instead of navigating to the query-stripped
						// action location.
						await update({ navigate: false });
					};
				}}
			>
				<input type="hidden" name="email" value={data.email} />
				<button
					type="submit"
					disabled={!canResend}
					class="text-[13px] font-bold text-ink-2 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{resendLabel}
				</button>
			</form>
			<a href={resolve('/(public)')} class="text-[13px] font-bold text-ink-2">Cambiar correo</a>
		</div>

		<p class="mt-6 text-[13px] text-ink-3">
			¿No te llega? Revisa la carpeta de spam o pide a tu administrador que confirme tu correo.
		</p>
	</section>
</div>
