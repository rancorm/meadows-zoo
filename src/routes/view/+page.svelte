<script lang="ts">
	import Canvas from '$lib/components/Canvas.svelte';
	import StatePanel from '$lib/components/StatePanel.svelte';
	import Graph from '$lib/components/Graph.svelte';
	import { hydrateCanvas } from '$lib/canvas/hydrate';
	import { evaluateRate } from '$lib/utils/rateEvaluator';
	import { HubConnection, type ConnectionStatus } from '$lib/net/connection';
	import type { Core } from 'cytoscape';
	import type { System } from '$lib/models/system';
	import type { SimulationState } from '$lib/models/simulation';

	let cy: Core | undefined = $state(undefined);
	let sys: System | null = $state(null);
	let simState: SimulationState | null = $state(null);
	let history: SimulationState[] = $state([]);
	let connStatus: ConnectionStatus = $state('connecting');
	let hostPresent = $state(false);
	let plottedIds: string[] = $state([]);

	const graphPalette = ['#4a90d9', '#dc2626', '#16a34a', '#f59e0b', '#9333ea', '#0891b2', '#db2777', '#65a30d'];

	let conn: HubConnection;

	$effect(() => {
		conn = new HubConnection({
			role: 'viewer',
			onStatus: (s) => { connStatus = s; if (s === 'closed') hostPresent = false; },
			onMessage: (msg) => {
				if (msg.type === 'snapshot') {
					sys = msg.system;
					simState = msg.state;
					history = [];
					hostPresent = msg.system !== null;
				} else if (msg.type === 'system') {
					sys = msg.system;
					hostPresent = true;
				} else if (msg.type === 'state') {
					if (simState) history = [...history, simState].slice(-1000);
					simState = msg.state;
					hostPresent = true;
				} else if (msg.type === 'host-gone') {
					hostPresent = false;
				}
			},
		});
		return () => conn.close();
	});

	$effect(() => {
		if (!cy || !sys) return;
		hydrateCanvas(cy, sys);
		cy.fit(undefined, 40);
	});

	function togglePlot(id: string) {
		if (plottedIds.includes(id)) plottedIds = plottedIds.filter((x) => x !== id);
		else plottedIds = [...plottedIds, id];
	}

	let graphData = $derived.by(() => {
		if (!sys || !simState) return { series: [], times: [] };
		const allStates = [...history, simState];
		const times = allStates.map((s) => s.time);
		const dt = sys.dt;
		const series = [];
		for (let i = 0; i < plottedIds.length; i++) {
			const id = plottedIds[i];
			const color = graphPalette[i % graphPalette.length];
			if (sys.stocks[id]) {
				const stock = sys.stocks[id];
				const values = allStates.map((s) => s.stocks[id] ?? stock.initialValue);
				series.push({ id, name: stock.label ?? stock.name, color, values });
			} else if (sys.flows[id]) {
				const flow = sys.flows[id];
				const values = allStates.map((s) =>
					evaluateRate(flow.rateExpression, sys!.parameters, sys!.stocks, s.stocks, sys!.auxiliaries, { time: s.time, dt })
				);
				series.push({ id, name: flow.label ?? flow.name, color, values });
			} else if (sys.auxiliaries[id]) {
				const aux = sys.auxiliaries[id];
				const values = allStates.map((s) =>
					evaluateRate(aux.expression, sys!.parameters, sys!.stocks, s.stocks, sys!.auxiliaries, { time: s.time, dt })
				);
				series.push({ id, name: aux.label ?? aux.name, color, values });
			}
		}
		return { series, times };
	});

	function handleReady(instance: Core) {
		cy = instance;
		instance.userPanningEnabled(true);
		instance.userZoomingEnabled(true);
		instance.boxSelectionEnabled(false);
		instance.autoungrabify(true);
		instance.on('tap', 'node', (evt) => {
			const id = evt.target.id();
			if (sys && (sys.stocks[id] || sys.flows[id] || sys.auxiliaries[id])) togglePlot(id);
		});
	}
</script>

<div class="viewer">
	<div class="status-bar" class:offline={connStatus !== 'open' || !hostPresent}>
		<span>
			{#if connStatus === 'connecting'}
				Connecting…
			{:else if connStatus === 'closed'}
				Disconnected — retrying
			{:else if !hostPresent}
				Waiting for host…
			{:else}
				Live · viewing {sys?.name ?? ''}
			{/if}
		</span>
		<span class="time">t = {simState?.time ?? 0}</span>
	</div>
	<div class="canvas-area">
		<Canvas onready={handleReady} />
		{#if sys && simState}
			<StatePanel stockValues={simState.stocks} time={simState.time} onselect={togglePlot} />
		{/if}
		{#if plottedIds.length > 0}
			<Graph series={graphData.series} times={graphData.times} onclose={() => { plottedIds = []; }} />
		{/if}
	</div>
</div>

<style>
	.viewer {
		display: flex;
		flex-direction: column;
		height: 100vh;
	}

	.status-bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.4rem 0.75rem;
		background: #ecfdf5;
		border-bottom: 1px solid #a7f3d0;
		font-size: 0.85rem;
		color: #065f46;
	}

	.status-bar.offline {
		background: #fef2f2;
		border-bottom-color: #fecaca;
		color: #991b1b;
	}

	.status-bar .time {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.canvas-area {
		position: relative;
		flex: 1;
		display: flex;
		min-height: 0;
	}
</style>
