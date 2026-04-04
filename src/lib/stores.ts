import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { System } from '$lib/models/system';

const adjectives = ['Red', 'Blue', 'Swift', 'Calm', 'Bold', 'Warm', 'Dark', 'Bright', 'Wild', 'Quiet'];
const nouns = ['River', 'Forest', 'Mountain', 'Prairie', 'Ocean', 'Desert', 'Meadow', 'Valley', 'Glacier', 'Canyon'];

function randomName(): string {
	const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
	const noun = nouns[Math.floor(Math.random() * nouns.length)];
	return `${adj} ${noun}`;
}

const defaultSystem: System = {
	name: randomName(),
	stocks: {},
	parameters: {},
	flows: {},
};

function loadSystem(): System {
	if (!browser) return defaultSystem;
	const stored = localStorage.getItem('mz-system');
	return stored ? JSON.parse(stored) : defaultSystem;
}

export const system = writable<System>(loadSystem());

if (browser) {
	system.subscribe((value) => {
		localStorage.setItem('mz-system', JSON.stringify(value));
	});
}
