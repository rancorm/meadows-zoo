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

	function visitLab() {
		console.log('Redirecting to lab');
		window.location.href = '/lab';
	}
</script>

<h1>Welcome to Meadows Zoo</h1>
<p>Check out the different system models. Open, view, or create your own in the <span class="bold">lab</span>.</p>

<label>
	<input type="file" onchange={openFile} hidden />
	<button onclick={(e) => e.target.closest('label').querySelector('input').click()}>Open Model...</button>
</label>
<button onclick={visitLab}>Visit Lab</button>

{#if $system.name != ''}
<p>System: <span class="bold">{$system.name}</span></p>
{/if}
