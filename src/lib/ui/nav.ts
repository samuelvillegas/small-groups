import Home from '@lucide/svelte/icons/house';
import CalendarDays from '@lucide/svelte/icons/calendar-days';
import Users from '@lucide/svelte/icons/users';
import HeartHandshake from '@lucide/svelte/icons/heart-handshake';
import UserCog from '@lucide/svelte/icons/user-cog';
import BarChart3 from '@lucide/svelte/icons/bar-chart-3';
import Settings from '@lucide/svelte/icons/settings';
import type { Component } from 'svelte';
import type { LucideProps } from '@lucide/svelte';

/** Staff role, per doc 02 §1. Participantes never see the app shell. */
export type Role = 'admin' | 'lider' | 'asistente';

export type NavItem = {
	label: string;
	href: string;
	icon: Component<LucideProps>;
};

/**
 * Bottom nav (mobile) / sidebar (desktop) items per doc 05 §4:
 * Líder: Mi grupo · Juntas · Personas · Seguimiento (Seguimiento hidden for asistentes).
 * Admin: Grupos · Líderes · Reportes · Ajustes.
 */
export function getNavItems(role: Role): NavItem[] {
	if (role === 'admin') {
		return [
			{ label: 'Grupos', href: '/admin/grupos', icon: Users },
			{ label: 'Líderes', href: '/admin/lideres', icon: UserCog },
			{ label: 'Reportes', href: '/admin/reportes', icon: BarChart3 },
			{ label: 'Ajustes', href: '/admin/ajustes', icon: Settings }
		];
	}

	const items: NavItem[] = [
		{ label: 'Mi grupo', href: '/grupo', icon: Home },
		{ label: 'Juntas', href: '/grupo/juntas', icon: CalendarDays },
		{ label: 'Personas', href: '/grupo/personas', icon: Users }
	];

	if (role === 'lider') {
		items.push({ label: 'Seguimiento', href: '/grupo/seguimiento', icon: HeartHandshake });
	}

	return items;
}
