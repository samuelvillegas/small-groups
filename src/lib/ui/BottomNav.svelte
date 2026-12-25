<script lang="ts">
	import { page } from '$app/state';
	import { getNavItems, type Role } from './nav.js';

	type Props = {
		role: Role;
		currentPath?: string;
	};

	let { role, currentPath }: Props = $props();

	const items = $derived(getNavItems(role));
	const activePath = $derived(currentPath ?? page.url.pathname);

	function isActive(href: string): boolean {
		return activePath === href || activePath.startsWith(href + '/');
	}
</script>

<nav
	aria-label="Navegación principal"
	class="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-2 lg:hidden"
	style="padding-bottom: calc(8px + env(safe-area-inset-bottom));"
>
	<ul
		class="flex w-full max-w-md items-center justify-between gap-1 rounded-full bg-ink px-2 py-2 shadow-lg"
	>
		{#each items as item (item.href)}
			<li class="flex-1">
				<a
					href={item.href}
					aria-current={isActive(item.href) ? 'page' : undefined}
					class="flex flex-col items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-bold
						focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2
						focus-visible:outline-accent
						{isActive(item.href) ? 'text-accent' : 'text-paper/80'}"
				>
					<item.icon aria-hidden="true" size={22} strokeWidth={1.75} />
					<span>{item.label}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
