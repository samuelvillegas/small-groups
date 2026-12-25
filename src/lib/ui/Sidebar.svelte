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

<aside
	aria-label="Navegación principal"
	class="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1 border-r border-line bg-paper
		p-6 lg:flex"
>
	<nav>
		<ul class="flex flex-col gap-1">
			{#each items as item (item.href)}
				<li>
					<a
						href={item.href}
						aria-current={isActive(item.href) ? 'page' : undefined}
						class="flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-bold
							transition-colors focus-visible:outline focus-visible:outline-3
							focus-visible:outline-offset-2 focus-visible:outline-accent
							{isActive(item.href) ? 'bg-ink text-accent' : 'text-ink-2 hover:bg-surface-off'}"
					>
						<item.icon aria-hidden="true" size={20} strokeWidth={1.75} />
						<span>{item.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</aside>
