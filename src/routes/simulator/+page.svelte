<script lang="ts">
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import Inspector from '$lib/components/Inspector.svelte';
	import { system } from '$lib/stores';
	import { v4 as uuid4 } from 'uuid';
	import type { Core } from 'cytoscape';

	let cy: Core | undefined = $state(undefined);
	let selectedId: string | null = $state(null);
	let mode: 'select' | 'add-flow' = $state('select');
	let flowSource: string | null = $state(null);

	function resetMode() {
		if (flowSource && cy) {
			cy.getElementById(flowSource).removeClass('flow-source');
		}
		mode = 'select';
		flowSource = null;
	}

	function handleReady(instance: Core) {
		cy = instance;

		cy.on('tap', 'node', (evt) => {
			const nodeId = evt.target.id();

			if (mode === 'add-flow') {
				if (!flowSource) {
					flowSource = nodeId;
					evt.target.addClass('flow-source');
				} else if (nodeId !== flowSource) {
					createFlow(flowSource, nodeId);
					resetMode();
				}
				return;
			}

			selectedId = nodeId;
		});

		cy.on('tap', 'edge', (evt) => {
			if (mode === 'add-flow') return;
			selectedId = evt.target.id();
		});

		cy.on('tap', (evt) => {
			if (evt.target === cy) {
				if (mode === 'add-flow') {
					resetMode();
				}
				selectedId = null;
			}
		});

		// Hydrate existing stocks
		const stocks = Object.values($system.stocks);
		for (const stock of stocks) {
			cy.add({
				group: 'nodes',
				data: { id: stock.id, label: stock.name, type: 'stock' },
			});
		}

		// Hydrate existing flows
		const flows = Object.values($system.flows);
		for (const flow of flows) {
			if (flow.source && flow.target && cy.getElementById(flow.source).length && cy.getElementById(flow.target).length) {
				cy.add({
					group: 'edges',
					data: { id: flow.id, source: flow.source, target: flow.target, label: flow.name, type: 'flow' },
				});
			}
		}

		// Hydrate existing parameters
		const params = Object.values($system.parameters);
		for (const param of params) {
			cy.add({
				group: 'nodes',
				data: { id: param.id, label: param.name, type: 'parameter' },
			});
		}

		if (stocks.length > 0 || params.length > 0) {
			cy.layout({ name: 'grid' }).run();
		}
	}

	function handleAddStock() {
		if (!cy) return;
		resetMode();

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
		if (mode === 'add-flow') {
			resetMode();
		} else {
			mode = 'add-flow';
			flowSource = null;
			selectedId = null;
			cy?.$(':selected').unselect();
		}
	}

	function createFlow(sourceId: string, targetId: string) {
		if (!cy) return;

		const id = uuid4();
		const flowNum = Object.keys($system.flows).length + 1;
		const flow = { id, name: `Flow ${flowNum}`, source: sourceId, target: targetId, rateExpression: '0' };

		system.update((s) => ({
			...s,
			flows: { ...s.flows, [id]: flow },
		}));

		cy.add({
			group: 'edges',
			data: { id, source: sourceId, target: targetId, label: flow.name, type: 'flow' },
		});

		cy.$(':selected').unselect();
		cy.getElementById(id).select();
		selectedId = id;
	}

	function handleAddParameter() {
		if (!cy) return;
		resetMode();

		const id = uuid4();
		const paramNum = Object.keys($system.parameters).length + 1;
		const param = { id, name: `Param ${paramNum}`, value: 0 };

		system.update((s) => ({
			...s,
			parameters: { ...s.parameters, [id]: param },
		}));

		const extent = cy.extent();
		const x = (extent.x1 + extent.x2) / 2 + (Math.random() - 0.5) * 100;
		const y = (extent.y1 + extent.y2) / 2 + (Math.random() - 0.5) * 100;

		cy.add({
			group: 'nodes',
			data: { id, label: param.name, type: 'parameter' },
			position: { x, y },
		});

		cy.$(':selected').unselect();
		cy.getElementById(id).select();
		selectedId = id;
	}

	function handleNameChange(id: string, name: string) {
		cy?.getElementById(id).data('label', name);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && mode === 'add-flow') {
			resetMode();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="simulator">
	<Toolbar
		{mode}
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
