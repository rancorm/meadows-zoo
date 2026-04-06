<script lang="ts">
	import { system } from '$lib/stores';

	function openFile(event: Event) {
		const input = event.target as HTMLInputElement;
		const selected = input.files?.[0];
		if (!selected) return;

		selected.text().then((text) => {
			try {
				const parsed = JSON.parse(text);
				system.set({
					version: parsed.version ?? '1.0',
					name: parsed.name ?? selected.name.replace(/\.json$/, ''),
					url: parsed.url,
					updatedAt: parsed.updatedAt,
					stocks: parsed.stocks ?? {},
					parameters: parsed.parameters ?? {},
					flows: parsed.flows ?? {},
					loops: parsed.loops ?? {},
					auxiliaries: parsed.auxiliaries ?? {},
				});
			} catch {
				alert('Invalid system file.');
			}
		});
	}

	function openSim() {
		window.location.href = '/simulator';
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
