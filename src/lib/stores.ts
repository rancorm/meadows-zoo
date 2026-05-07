import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { System } from '$lib/models/system';

// Randoms for generating system names
const adjectives = ['Red', 'Blue', 'Swift', 'Calm', 'Bold', 'Warm', 'Dark', 'Bright', 'Wild', 'Quiet'];
const nouns = ['River', 'Forest', 'Mountain', 'Prairie', 'Ocean', 'Desert', 'Meadow', 'Valley', 'Glacier', 'Canyon'];

function randomName(): string {
	const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
	const noun = nouns[Math.floor(Math.random() * nouns.length)];
	return `${adj} ${noun}`;
}

const defaultSystem: System = {
	version: '1.0',
	name: randomName(),
	dt: 1,
	stocks: {},
	parameters: {},
	flows: {},
	loops: {},
	auxiliaries: {},
	rules: {},
};

function toSafeFilename(input: string) {
	const str = String(input);

	return str
		.toLowerCase()
		.trim()
		.replace(/\s+/g, '-')
		.replace(/[^a-z0-9-]/g, '') // keep only a-z, 0-9, dash
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

function loadSystem(): System {
	if (!browser) return defaultSystem;
	const stored = localStorage.getItem('mz-system');
	if (!stored) return defaultSystem;
	const parsed = JSON.parse(stored);
	return { ...defaultSystem, ...parsed, loops: parsed.loops ?? {}, auxiliaries: parsed.auxiliaries ?? {}, rules: parsed.rules ?? {} };
}

function saveSystem(): void {
	const stored = { ...loadSystem(), updatedAt: new Date().toISOString() },
		blob = new Blob([JSON.stringify(stored)], { type: 'text/json' }),
		anchor = document.createElement('a');

	anchor.download = toSafeFilename(stored.name) + ".json";
	anchor.href = (window.webkitURL || window.URL).createObjectURL(blob);
	anchor.dataset.downloadurl = [
		'text/json',
		anchor.download,
		anchor.href
	].join(':');

	anchor.click();
}

export const save = saveSystem;
export const system = writable<System>(loadSystem());

if (browser) {
	system.subscribe((value) => {
		localStorage.setItem('mz-system', JSON.stringify(value));
	});
}
