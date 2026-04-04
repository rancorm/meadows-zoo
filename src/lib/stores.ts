import { writable } from 'svelte/store';
import type { System } from '$lib/models/system';

export const system = writable<System>({
	name: '',
	stocks: {},
	parameters: {},
	flows: {},
});
