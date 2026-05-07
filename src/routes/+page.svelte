<script lang="ts">
	import { onMount } from 'svelte';
	import { system } from '$lib/stores';

	let samples: { name: string; description: string; file: string }[] = $state([]);

	onMount(async () => {
		try {
			const res = await fetch('/samples/index.json');
			samples = await res.json();
		} catch {
			// samples unavailable
		}
	});

	function loadSystem(parsed: any, fallbackName: string) {
		system.set({
			version: parsed.version ?? '1.0',
			name: parsed.name ?? fallbackName,
			url: parsed.url,
			updatedAt: parsed.updatedAt,
			dt: typeof parsed.dt === 'number' && parsed.dt > 0 ? parsed.dt : 1,
			runtime: typeof parsed.runtime === 'number' && parsed.runtime > 0 ? parsed.runtime : undefined,
			stocks: parsed.stocks ?? {},
			parameters: parsed.parameters ?? {},
			flows: parsed.flows ?? {},
			loops: parsed.loops ?? {},
			auxiliaries: parsed.auxiliaries ?? {},
			rules: parsed.rules ?? {},
		});
	}

	async function openSample(file: string) {
		try {
			const res = await fetch(`/samples/${file}`);
			const parsed = await res.json();
			loadSystem(parsed, file.replace(/\.json$/, ''));
		} catch {
			alert('Failed to load sample.');
		}
	}

	function openFile(event: Event) {
		const input = event.target as HTMLInputElement;
		const selected = input.files?.[0];
		if (!selected) return;

		selected.text().then((text) => {
			try {
				const parsed = JSON.parse(text);
				loadSystem(parsed, selected.name.replace(/\.json$/, ''));
			} catch {
				alert('Invalid system file.');
			}
		});
	}

	function openSim() {
		window.location.href = '/simulator';
	}

	function openAbout() {
		window.location.href = '/about';
	}

	function inputClick(elm: MouseEvent) {
		(elm.target as HTMLElement).closest('label')?.querySelector('input')?.click();
	}
</script>
<div class="mz-content">
	<h1>Welcome to Meadows Zoo</h1>
	<p>Check out the different system models. Open, view, or create your own in the <span class="mz-bold">simulator</span>.</p>

	<label>
		<input type="file" onchange={openFile} hidden />
		<button onclick={(e) => inputClick(e)}>Open System...</button>
	</label>
	<button onclick={openSim}>Simulator</button>
	<button onclick={openAbout}>About</button>

	{#if samples.length > 0}
	<h2>Samples</h2>
	<ul>
		{#each samples as sample}
			<li><button class="mz-link" onclick={() => openSample(sample.file)}>{sample.name}</button> — {sample.description}</li>
		{/each}
	</ul>
	{/if}

	{#if $system.name != ''}
	<p>System: <span class="mz-bold">{$system.name}</span></p>
	<div class="mz-system-counts">
		<span>Stocks:</span> <span>{Object.keys($system.stocks).length}</span>
		<span>Flows:</span> <span>{Object.keys($system.flows).length}</span>
		<span>Parameters:</span> <span>{Object.keys($system.parameters).length}</span>
		{#if $system.updatedAt}
		<span>Updated:</span> <span>{new Date($system.updatedAt).toLocaleString()}</span>
		{/if}
	</div>
	{/if}
</div>
