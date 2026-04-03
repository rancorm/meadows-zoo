<script>
	import { system } from '$lib/stores';
  
	function load() {
		system.set({ name: 'Example System' });
	}

	function create() {
		window.location.href = '/create';
	}
</script>

<h1>Welcome to Meadows Zoo</h1>
<p>Check out the different system models, <button onclick={create}>create</button> or <button onclick={load}>load</button> your own.</p>

{#if $system}
<p>System model '{$system.name}' loaded!</p>
{/if}
