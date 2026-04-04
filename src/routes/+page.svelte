<script>
	import { system } from '$lib/stores';

	function timeout(funct, ms) {
		window.setTimeout(funct, ms);
	}

	function openFile(event) {
		const selected = event.target.files[0];
		if (!selected) return;

		const name = selected.name;
		system.set({ name });
		timeout(visit, 3000);
	}

	function openSim() {
		console.log('Redirecting to simulator');
		window.location.href = '/simulator';
	}

	function inputClick(elm) {
		elm.target.closest('label').querySelector('input').click();
	}
</script>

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
</div>
{/if}
