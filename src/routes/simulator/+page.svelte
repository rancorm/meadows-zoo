<script lang="ts">
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import Inspector from '$lib/components/Inspector.svelte';
	import { system } from '$lib/stores';
	import { v4 as uuid4 } from 'uuid';
	import type { Core } from 'cytoscape';

	let cy: Core | undefined = $state(undefined);
	let selectedId: string | null = $state(null);

	function handleReady(instance: Core) {
		cy = instance;

		cy.on('tap', 'node', (evt) => {
			selectedId = evt.target.id();
		});

		cy.on('tap', (evt) => {
			if (evt.target === cy) {
				selectedId = null;
			}
		});

		// Hydrate existing stocks from store
		const stocks = Object.values($system.stocks);
		for (const stock of stocks) {
			cy.add({
				group: 'nodes',
				data: { id: stock.id, label: stock.name, type: 'stock' },
			});
		}
		if (stocks.length > 0) {
			cy.layout({ name: 'grid' }).run();
		}
	}

	function handleAddStock() {
		if (!cy) return;

		const id = uuid4();
		const stockNum = Object.keys($system.stocks).length + 1;
		const stock = { id, name: `Stock ${stockNum}`, initialValue: 0 };

		system.update((s) => ({
			...s,
			stocks: { ...s.stocks, [id]: stock },
		}));

		const extent = cy.extent();
		const x = (extent.x1 + extent.x2) / 2 + (Math.random() - 0.5) * 100;
		const y = (extent.y1 + extent.y2) / 2 + (Math.random() - 0.5) * 100;

		cy.add({
			group: 'nodes',
			data: { id, label: stock.name, type: 'stock' },
			position: { x, y },
		});

		cy.$(':selected').unselect();
		cy.getElementById(id).select();
		selectedId = id;
	}

	function handleAddFlow() {
		console.log('Add Flow clicked');
	}

	function handleAddParameter() {
		console.log('Add Parameter clicked');
	}

	function handleNameChange(id: string, name: string) {
		cy?.getElementById(id).data('label', name);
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
		<Inspector {selectedId} onnamechange={handleNameChange} />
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
