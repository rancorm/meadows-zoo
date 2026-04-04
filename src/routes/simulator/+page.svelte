<script lang="ts">
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import Inspector from '$lib/components/Inspector.svelte';
	import type { Core } from 'cytoscape';

	let cy: Core | undefined = $state(undefined);

	function handleReady(instance: Core) {
		cy = instance;
	}

	function handleAddStock() {
		console.log('Add Stock clicked');
	}

	function handleAddFlow() {
		console.log('Add Flow clicked');
	}

	function handleAddParameter() {
		console.log('Add Parameter clicked');
	}
</script>

<div class="simulator">
	<Toolbar
		onaddstock={handleAddStock}
		onaddflow={handleAddFlow}
		onaddparameter={handleAddParameter}
	/>
	<div class="workspace">
		<Canvas onready={handleReady} />
		<Inspector />
	</div>
</div>

<style>
	.simulator {
		display: flex;
		flex-direction: column;
		height: 100vh;
	}

	.workspace {
		display: flex;
		flex: 1;
		min-height: 0;
	}
</style>
