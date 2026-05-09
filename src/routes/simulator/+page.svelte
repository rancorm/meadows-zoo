<script lang="ts">
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import SimulationControls from '$lib/components/SimulationControls.svelte';
	import Inspector from '$lib/components/Inspector.svelte';
	import ParametersPanel from '$lib/components/ParametersPanel.svelte';
	import StatePanel from '$lib/components/StatePanel.svelte';
	import Graph from '$lib/components/Graph.svelte';
	import { system } from '$lib/stores';
	import { v4 as uuid4 } from 'uuid';
	import { findReferencedParameters, findReferencedStocks, findReferencedAuxiliaries } from '$lib/utils/rateParser';
	import { evaluateRate } from '$lib/utils/rateEvaluator';
	import { initSimulation, tick as simTick } from '$lib/simulation/engine';
	import { evaluateRules } from '$lib/simulation/rules';
	import { HubConnection, type ConnectionStatus } from '$lib/net/connection';
	import QRCode from 'qrcode';
	import type { Core } from 'cytoscape';
	import type { System } from '$lib/models/system';
	import type { SimulationState } from '$lib/models/simulation';

	let cy: Core | undefined = $state(undefined);
	let selectedId: string | null = $state(null);
	let selectedCloud: { flowId: string; side: 'source' | 'target'; label: string } | null = $state(null);
	let mode: 'select' | 'add-flow' = $state('select');
	let flowSource: string | null = $state(null);

	// Simulation state
	let running = $state(false);
	let tickDelay = $state(500);
	let simState: SimulationState = $state(initSimulation($system));
	let simHistory: SimulationState[] = $state([]);
	let dashOffset = $state(0);
	let triggeredRuleName: string | null = $state(null);
	let plottedIds: string[] = $state([]);

	// Sharing
	let sharing = $state(false);
	let connStatus: ConnectionStatus = $state('closed');
	let viewerCount = $state(0);
	let hostConn: HubConnection | null = null;
	let hostInfo: { ips: string[]; port: number; protocol: string } | null = $state(null);
	let qrSvg = $state('');

	async function buildQR(url: string) {
		try {
			qrSvg = await QRCode.toString(url, { type: 'svg', margin: 1, width: 140 });
		} catch {
			qrSvg = '';
		}
	}

	$effect(() => {
		if (hostInfo && hostInfo.ips.length > 0) {
			const first = `${hostInfo.protocol}://${hostInfo.ips[0]}:${hostInfo.port}/view`;
			buildQR(first);
		} else {
			qrSvg = '';
		}
	});
	let lastSentSystemJSON = '';
	let systemFlushTimer: ReturnType<typeof setTimeout> | null = null;
	let stateFlushTimer: ReturnType<typeof setTimeout> | null = null;
	let pendingState: SimulationState | null = null;
	const STATE_THROTTLE_MS = 50; // ~20 Hz
	const SYSTEM_DEBOUNCE_MS = 100;

	async function startSharing() {
		try {
			const res = await fetch('/api/host-info');
			hostInfo = await res.json();
		} catch {
			hostInfo = null;
		}
		hostConn = new HubConnection({
			role: 'host',
			onStatus: (s) => { connStatus = s; },
			onMessage: (msg) => {
				if (msg.type === 'rejected') {
					alert(`Cannot share: ${msg.reason}`);
					stopSharing();
				} else if (msg.type === 'welcome') {
					hostConn?.send({ type: 'system', system: $system });
					lastSentSystemJSON = JSON.stringify($system);
					hostConn?.send({ type: 'state', state: simState });
				} else if (msg.type === 'viewers') {
					viewerCount = msg.count;
				}
			},
		});
		sharing = true;
	}

	function stopSharing() {
		hostConn?.close();
		hostConn = null;
		sharing = false;
		viewerCount = 0;
		hostInfo = null;
		if (systemFlushTimer) { clearTimeout(systemFlushTimer); systemFlushTimer = null; }
		if (stateFlushTimer) { clearTimeout(stateFlushTimer); stateFlushTimer = null; }
		pendingState = null;
		lastSentSystemJSON = '';
	}

	function toggleSharing() {
		if (sharing) stopSharing();
		else startSharing();
	}

	$effect(() => {
		const sys = $system;
		if (!sharing || !hostConn) return;
		const json = JSON.stringify(sys);
		if (json === lastSentSystemJSON) return;
		if (systemFlushTimer) clearTimeout(systemFlushTimer);
		systemFlushTimer = setTimeout(() => {
			if (!sharing || !hostConn) return;
			lastSentSystemJSON = json;
			hostConn.send({ type: 'system', system: sys });
			systemFlushTimer = null;
		}, SYSTEM_DEBOUNCE_MS);
	});

	$effect(() => {
		const s = simState;
		if (!sharing || !hostConn) return;
		pendingState = s;
		if (stateFlushTimer) return;
		stateFlushTimer = setTimeout(() => {
			stateFlushTimer = null;
			if (sharing && hostConn && pendingState) {
				hostConn.send({ type: 'state', state: pendingState });
				pendingState = null;
			}
		}, STATE_THROTTLE_MS);
	});

	const graphPalette = ['#4a90d9', '#dc2626', '#16a34a', '#f59e0b', '#9333ea', '#0891b2', '#db2777', '#65a30d'];

	function togglePlot(id: string) {
		if (plottedIds.includes(id)) {
			plottedIds = plottedIds.filter((x) => x !== id);
		} else {
			plottedIds = [...plottedIds, id];
		}
	}

	let graphData = $derived.by(() => {
		const allStates = [...simHistory, simState];
		const times = allStates.map((s) => s.time);
		const dt = $system.dt;
		const series = [];
		for (let i = 0; i < plottedIds.length; i++) {
			const id = plottedIds[i];
			const color = graphPalette[i % graphPalette.length];
			if ($system.stocks[id]) {
				const stock = $system.stocks[id];
				const values = allStates.map((s) => s.stocks[id] ?? stock.initialValue);
				series.push({ id, name: stock.label ?? stock.name, color, values });
			} else if ($system.flows[id]) {
				const flow = $system.flows[id];
				const values = allStates.map((s) =>
					evaluateRate(flow.rateExpression, $system.parameters, $system.stocks, s.stocks, $system.auxiliaries, { time: s.time, dt })
				);
				series.push({ id, name: flow.label ?? flow.name, color, values });
			} else if ($system.auxiliaries[id]) {
				const aux = $system.auxiliaries[id];
				const values = allStates.map((s) =>
					evaluateRate(aux.expression, $system.parameters, $system.stocks, s.stocks, $system.auxiliaries, { time: s.time, dt })
				);
				series.push({ id, name: aux.label ?? aux.name, color, values });
			}
		}
		return { series, times };
	});

	// Simulation loop
	$effect(() => {
		if (!running) return;
		const id = setInterval(() => {
			const dt = $system.dt;
			const runtime = $system.runtime;
			if (runtime !== undefined && simState.time + dt > runtime + 1e-9) {
				running = false;
				resetFlowAnimation();
				return;
			}
			simHistory = [...simHistory, simState];
			simState = simTick($system, simState, dt);
			animateFlows();

			const triggered = evaluateRules($system, simState);
			if (triggered.length > 0) {
				running = false;
				triggeredRuleName = triggered[0].name;
				resetFlowAnimation();
			} else if (runtime !== undefined && simState.time >= runtime - 1e-9) {
				running = false;
				resetFlowAnimation();
			}
		}, tickDelay);
		return () => clearInterval(id);
	});

	function resetSimulation() {
		running = false;
		triggeredRuleName = null;
		simState = initSimulation($system);
		simHistory = [];
		dashOffset = 0;
		resetFlowAnimation();
	}

	function stepForward() {
		simHistory = [...simHistory, simState];
		simState = simTick($system, simState, $system.dt);
	}

	function stepBack() {
		if (simHistory.length === 0) return;
		simState = simHistory[simHistory.length - 1];
		simHistory = simHistory.slice(0, -1);
	}

	function animateFlows() {
		if (!cy) return;
		const sys = $system;
		for (const flow of Object.values(sys.flows)) {
			const rate = evaluateRate(flow.rateExpression, sys.parameters, sys.stocks, simState.stocks, sys.auxiliaries, { time: simState.time, dt: sys.dt });
			dashOffset += rate * 0.5;
			const inEdge = cy.getElementById(`${flow.id}-in`);
			const outEdge = cy.getElementById(`${flow.id}-out`);
			if (inEdge.length) {
				inEdge.style({
					'line-style': 'dashed',
					'line-dash-pattern': [8, 4],
					'line-dash-offset': -dashOffset,
				});
			}
			if (outEdge.length) {
				outEdge.style({
					'line-style': 'dashed',
					'line-dash-pattern': [8, 4],
					'line-dash-offset': -dashOffset,
				});
			}
		}
	}

	function resetFlowAnimation() {
		if (!cy) return;
		const pipeEdges = cy.$('edge[type="pipe"], edge[type="pipe-out"]');
		pipeEdges.style({
			'line-style': 'solid',
			'line-dash-pattern': [0, 0] as any,
			'line-dash-offset': 0,
		});
	}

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
			const nodeType = evt.target.data('type');

			if (mode === 'add-flow') {
				if (nodeType === 'valve' || nodeType === 'parameter' || nodeType === 'auxiliary' || nodeType === 'loop') return;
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
			instance.$('edge.highlighted').removeClass('highlighted');
			if (nodeType === 'cloud') {
				selectedCloud = resolveCloudInfo(instance, nodeId);
			} else {
				selectedCloud = null;
			}
			if (nodeType === 'valve') {
				instance.getElementById(`${nodeId}-in`).addClass('highlighted');
				instance.getElementById(`${nodeId}-out`).addClass('highlighted');
			}
		});

		cy.on('tap', (evt) => {
			if (evt.target === cy) {
				if (mode === 'add-flow') {
					const pos = evt.position;
					if (!flowSource) {
						// First click on empty canvas: create a cloud as source
						const cloudId = `cloud-${uuid4()}`;
						instance.add({
							group: 'nodes',
							data: { id: cloudId, type: 'cloud' },
							position: { x: pos.x, y: pos.y },
						});
						flowSource = cloudId;
					} else {
						// Second click on empty canvas: create a cloud as target
						const cloudId = `cloud-${uuid4()}`;
						instance.add({
							group: 'nodes',
							data: { id: cloudId, type: 'cloud' },
							position: { x: pos.x, y: pos.y },
						});
						createFlow(flowSource, cloudId);
						resetMode();
					}
					return;
				}
				instance.$('edge.highlighted').removeClass('highlighted');
				selectedId = null;
				selectedCloud = null;
			}
		});

		// Hydrate existing stocks
		const stocks = Object.values($system.stocks);
		let hasPositions = false;
		for (const stock of stocks) {
			const opts: any = {
				group: 'nodes',
				data: { id: stock.id, label: stock.label ?? stock.name, type: 'stock' },
			};
			if (stock.x != null && stock.y != null) {
				opts.position = { x: stock.x, y: stock.y };
				hasPositions = true;
			}
			cy.add(opts);
		}

		// Hydrate existing flows as valve nodes + cloud sources/sinks + pipe edges
		const flows = Object.values($system.flows);
		for (const flow of flows) {
			const hasSource = flow.source && cy.getElementById(flow.source).length;
			const hasTarget = flow.target && cy.getElementById(flow.target).length;
			if (!hasSource && !hasTarget) continue;

			const sourceId = hasSource ? flow.source! : `${flow.id}-cloud-src`;
			const targetId = hasTarget ? flow.target! : `${flow.id}-cloud-tgt`;

			let position: { x: number; y: number };
			if (flow.x != null && flow.y != null) {
				position = { x: flow.x, y: flow.y };
				hasPositions = true;
			} else {
				const sp = hasSource ? cy.getElementById(sourceId).position() : { x: 100, y: 200 };
				const tp = hasTarget ? cy.getElementById(targetId).position() : { x: 500, y: 200 };
				position = { x: (sp.x + tp.x) / 2, y: (sp.y + tp.y) / 2 };
			}

			if (!hasSource) {
				cy.add({
					group: 'nodes',
					data: { id: sourceId, type: 'cloud', label: flow.sourceCloudLabel ?? '' },
					position: { x: position.x - 120, y: position.y },
				});
			}
			if (!hasTarget) {
				cy.add({
					group: 'nodes',
					data: { id: targetId, type: 'cloud', label: flow.targetCloudLabel ?? '' },
					position: { x: position.x + 120, y: position.y },
				});
			}

			cy.add({
				group: 'nodes',
				data: { id: flow.id, label: flow.label ?? flow.name, type: 'valve' },
				position,
			});
			if (flow.labelPosition && flow.labelPosition !== 'bottom') {
				applyLabelPosition(flow.id, flow.labelPosition);
			}
			cy.add({
				group: 'edges',
				data: { id: `${flow.id}-in`, source: sourceId, target: flow.id, type: 'pipe' },
			});
			cy.add({
				group: 'edges',
				data: { id: `${flow.id}-out`, source: flow.id, target: targetId, type: 'pipe-out' },
			});
		}

		// Hydrate existing parameters
		const params = Object.values($system.parameters);
		for (const param of params) {
			const opts: any = {
				group: 'nodes',
				data: { id: param.id, label: param.label ?? param.name, type: 'parameter' },
			};
			if (param.x != null && param.y != null) {
				opts.position = { x: param.x, y: param.y };
				hasPositions = true;
			}
			cy.add(opts);
		}

		// Hydrate existing auxiliaries
		const auxs = Object.values($system.auxiliaries);
		for (const aux of auxs) {
			const opts: any = {
				group: 'nodes',
				data: { id: aux.id, label: aux.label ?? aux.name, type: 'auxiliary' },
			};
			if (aux.x != null && aux.y != null) {
				opts.position = { x: aux.x, y: aux.y };
				hasPositions = true;
			}
			cy.add(opts);
		}

		// Hydrate existing loops
		const loops = Object.values($system.loops);
		for (const loop of loops) {
			const defaultLabel = loop.loopType === 'reinforcing' ? 'R' : 'B';
			const opts: any = {
				group: 'nodes',
				data: { id: loop.id, label: loop.label ?? defaultLabel, type: 'loop', loopType: loop.loopType },
			};
			if (loop.x != null && loop.y != null) {
				opts.position = { x: loop.x, y: loop.y };
				hasPositions = true;
			}
			cy.add(opts);
		}

		if (!hasPositions && (stocks.length > 0 || params.length > 0)) {
			cy.layout({ name: 'grid' }).run();
		}

		// Persist node positions on drag
		cy.on('dragfree', 'node', (evt) => {
			const node = evt.target;
			const id = node.id();
			const pos = node.position();
			system.update((s) => {
				if (s.stocks[id]) {
					return { ...s, stocks: { ...s.stocks, [id]: { ...s.stocks[id], x: pos.x, y: pos.y } } };
				} else if (s.flows[id]) {
					return { ...s, flows: { ...s.flows, [id]: { ...s.flows[id], x: pos.x, y: pos.y } } };
				} else if (s.parameters[id]) {
					return { ...s, parameters: { ...s.parameters, [id]: { ...s.parameters[id], x: pos.x, y: pos.y } } };
				} else if (s.auxiliaries[id]) {
					return { ...s, auxiliaries: { ...s.auxiliaries, [id]: { ...s.auxiliaries[id], x: pos.x, y: pos.y } } };
				} else if (s.loops[id]) {
					return { ...s, loops: { ...s.loops, [id]: { ...s.loops[id], x: pos.x, y: pos.y } } };
				}
				return s;
			});
		});

		syncInfluenceEdges();
	}

	function handleAddStock() {
		if (!cy) return;
		resetMode();

		const id = uuid4();
		const stockNum = Object.keys($system.stocks).length + 1;
		const stock = { id, name: `stock${stockNum}`, initialValue: 0 };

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

		const isCloudSource = sourceId.startsWith('cloud-');
		const isCloudTarget = targetId.startsWith('cloud-');

		const id = uuid4();
		const flowNum = Object.keys($system.flows).length + 1;
		const flow = {
			id,
			name: `flow${flowNum}`,
			labelPosition: 'bottom' as const,
			source: isCloudSource ? undefined : sourceId,
			target: isCloudTarget ? undefined : targetId,
			rateExpression: '0',
		};

		system.update((s) => ({
			...s,
			flows: { ...s.flows, [id]: flow },
		}));

		const sp = cy.getElementById(sourceId).position();
		const tp = cy.getElementById(targetId).position();

		cy.add({
			group: 'nodes',
			data: { id, label: flow.name, type: 'valve' },
			position: { x: (sp.x + tp.x) / 2, y: (sp.y + tp.y) / 2 },
		});
		cy.add({
			group: 'edges',
			data: { id: `${id}-in`, source: sourceId, target: id, type: 'pipe' },
		});
		cy.add({
			group: 'edges',
			data: { id: `${id}-out`, source: id, target: targetId, type: 'pipe-out' },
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
		const param = { id, name: `param${paramNum}`, value: 0 };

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

	function handleAddAuxiliary() {
		if (!cy) return;
		resetMode();

		const id = uuid4();
		const auxNum = Object.keys($system.auxiliaries).length + 1;
		const aux = { id, name: `aux${auxNum}`, expression: '0' };

		system.update((s) => ({
			...s,
			auxiliaries: { ...s.auxiliaries, [id]: aux },
		}));

		const extent = cy.extent();
		const x = (extent.x1 + extent.x2) / 2 + (Math.random() - 0.5) * 100;
		const y = (extent.y1 + extent.y2) / 2 + (Math.random() - 0.5) * 100;

		cy.add({
			group: 'nodes',
			data: { id, label: aux.name, type: 'auxiliary' },
			position: { x, y },
		});

		cy.$(':selected').unselect();
		cy.getElementById(id).select();
		selectedId = id;
	}

	function handleAddLoop() {
		if (!cy) return;
		resetMode();

		const id = uuid4();
		const loopNum = Object.keys($system.loops).length + 1;
		const loop = { id, name: `loop${loopNum}`, loopType: 'reinforcing' as const };

		system.update((s) => ({
			...s,
			loops: { ...s.loops, [id]: loop },
		}));

		const extent = cy.extent();
		const x = (extent.x1 + extent.x2) / 2 + (Math.random() - 0.5) * 100;
		const y = (extent.y1 + extent.y2) / 2 + (Math.random() - 0.5) * 100;

		cy.add({
			group: 'nodes',
			data: { id, label: 'R', type: 'loop', loopType: 'reinforcing' },
			position: { x, y },
		});

		cy.$(':selected').unselect();
		cy.getElementById(id).select();
		selectedId = id;
	}

	function handleLoopTypeChange(id: string, loopType: string) {
		cy?.getElementById(id).data('loopType', loopType);
	}

	function syncInfluenceEdges() {
		if (!cy) return;
		const sys = $system;

		cy.$('edge[type="influence"]').remove();

		for (const [flowId, flow] of Object.entries(sys.flows)) {
			if (!flow.rateExpression) continue;
			const paramIds = findReferencedParameters(flow.rateExpression, sys.parameters);
			for (const paramId of paramIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${paramId}-${flowId}`,
						source: paramId,
						target: flowId,
						type: 'influence',
						targetType: 'valve',
						sourceType: 'parameter',
					},
				});
			}
			const stockIds = findReferencedStocks(flow.rateExpression, sys.stocks);
			for (const stockId of stockIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${stockId}-${flowId}`,
						source: stockId,
						target: flowId,
						type: 'influence',
						targetType: 'valve',
					},
				});
			}
			const auxIds = findReferencedAuxiliaries(flow.rateExpression, sys.auxiliaries);
			for (const auxId of auxIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${auxId}-${flowId}`,
						source: auxId,
						target: flowId,
						type: 'influence',
						targetType: 'valve',
					},
				});
			}
		}

		// Draw influence edges into auxiliaries (from params, stocks, other auxiliaries)
		for (const [auxId, aux] of Object.entries(sys.auxiliaries)) {
			if (!aux.expression) continue;
			const paramIds = findReferencedParameters(aux.expression, sys.parameters);
			for (const paramId of paramIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${paramId}-${auxId}`,
						source: paramId,
						target: auxId,
						type: 'influence',
						targetType: 'auxiliary',
					},
				});
			}
			const stockIds = findReferencedStocks(aux.expression, sys.stocks);
			for (const stockId of stockIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${stockId}-${auxId}`,
						source: stockId,
						target: auxId,
						type: 'influence',
						targetType: 'auxiliary',
					},
				});
			}
			const otherAuxIds = findReferencedAuxiliaries(aux.expression, sys.auxiliaries).filter(id => id !== auxId);
			for (const otherAuxId of otherAuxIds) {
				cy.add({
					group: 'edges',
					data: {
						id: `inf-${otherAuxId}-${auxId}`,
						source: otherAuxId,
						target: auxId,
						type: 'influence',
						targetType: 'auxiliary',
					},
				});
			}
		}
	}

	function handleNameChange(id: string, _name: string) {
		// If a parameter, stock, or auxiliary was renamed, influence arrows may need updating
		if ($system.parameters[id] || $system.stocks[id] || $system.auxiliaries[id]) {
			syncInfluenceEdges();
		}
	}

	function handleLabelChange(id: string, label: string) {
		cy?.getElementById(id).data('label', label);
	}

	function applyLabelPosition(id: string, pos: string) {
		if (!cy) return;
		const node = cy.getElementById(id);
		const posMap: Record<string, Record<string, any>> = {
			bottom: { 'text-valign': 'bottom', 'text-halign': 'center', 'text-margin-y': -2, 'text-margin-x': 0 },
			top: { 'text-valign': 'top', 'text-halign': 'center', 'text-margin-y': 2, 'text-margin-x': 0 },
			left: { 'text-valign': 'center', 'text-halign': 'left', 'text-margin-x': -6, 'text-margin-y': -10 },
			right: { 'text-valign': 'center', 'text-halign': 'right', 'text-margin-x': 6, 'text-margin-y': -10 },
		};
		const styles = posMap[pos] ?? posMap.bottom;
		node.style(styles);
	}

	function handleLabelPosChange(id: string, position: string) {
		applyLabelPosition(id, position);
	}

	function handleRateChange(_id: string, _rateExpression: string) {
		syncInfluenceEdges();
	}

	function resolveCloudInfo(instance: Core, cloudId: string): { flowId: string; side: 'source' | 'target'; label: string } | null {
		const edges = instance.getElementById(cloudId).connectedEdges('[type="pipe"],[type="pipe-out"]');
		if (edges.length === 0) return null;
		const edge = edges[0];
		const edgeId = edge.id() as string;
		const isSource = edge.source().id() === cloudId;
		// Edge IDs are `{flowId}-in` (source→valve) or `{flowId}-out` (valve→target)
		const flowId = edgeId.replace(/-in$|-out$/, '');
		const side = isSource ? 'source' : 'target';
		const flow = $system.flows[flowId];
		const label = side === 'source' ? flow?.sourceCloudLabel ?? '' : flow?.targetCloudLabel ?? '';
		return { flowId, side, label };
	}

	function handleCloudLabelChange(flowId: string, side: 'source' | 'target', label: string) {
		if (!cy) return;
		const field = side === 'source' ? 'sourceCloudLabel' : 'targetCloudLabel';
		system.update((s) => ({
			...s,
			flows: {
				...s.flows,
				[flowId]: { ...s.flows[flowId], [field]: label || undefined },
			},
		}));
		// Update the cytoscape cloud node label
		const cloudId = side === 'source' ? `${flowId}-cloud-src` : `${flowId}-cloud-tgt`;
		let node = cy.getElementById(cloudId);
		// For interactively created clouds, find via edges
		if (node.length === 0 && selectedId) {
			node = cy.getElementById(selectedId);
		}
		node.data('label', label);
		selectedCloud = { flowId, side, label };
	}

	function deleteSelected() {
		if (!cy || !selectedId) return;
		const id = selectedId;
		const sys = $system;

		if (sys.stocks[id]) {
			const connectedFlowIds = Object.entries(sys.flows)
				.filter(([, f]) => f.source === id || f.target === id)
				.map(([fid]) => fid);

			system.update((s) => {
				const { [id]: _, ...stocks } = s.stocks;
				const flows = { ...s.flows };
				for (const fid of connectedFlowIds) {
					delete flows[fid];
				}
				return { ...s, stocks, flows };
			});

			for (const fid of connectedFlowIds) {
				cy.getElementById(fid).remove();
			}
		} else if (sys.flows[id]) {
			system.update((s) => {
				const { [id]: _, ...flows } = s.flows;
				return { ...s, flows };
			});
		} else if (sys.parameters[id]) {
			system.update((s) => {
				const { [id]: _, ...parameters } = s.parameters;
				return { ...s, parameters };
			});
		} else if (sys.auxiliaries[id]) {
			system.update((s) => {
				const { [id]: _, ...auxiliaries } = s.auxiliaries;
				return { ...s, auxiliaries };
			});
		} else if (sys.loops[id]) {
			system.update((s) => {
				const { [id]: _, ...loops } = s.loops;
				return { ...s, loops };
			});
		}

		cy.getElementById(id).remove();
		selectedId = null;
		syncInfluenceEdges();
	}

	function handleKeydown(event: KeyboardEvent) {
		const inInput = document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT';

		if (event.key === 'Escape' && mode === 'add-flow') {
			resetMode();
		}
		if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId && !inInput) {
			deleteSelected();
		}
		if (inInput) return;

		if (event.key === ' ') {
			event.preventDefault();
			running = !running;
			if (!running) resetFlowAnimation();
		}
		if ((event.key === '=' || event.key === '+') && cy) {
			event.preventDefault();
			cy.zoom({ level: cy.zoom() * 1.2, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
		}
		if (event.key === '-' && cy) {
			event.preventDefault();
			cy.zoom({ level: cy.zoom() / 1.2, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
		}
		if (event.key === '0' && cy) {
			event.preventDefault();
			cy.fit(undefined, 50);
		}
		const panStep = 50;
		if (event.key === 'ArrowUp' && cy) {
			event.preventDefault();
			cy.panBy({ x: 0, y: panStep });
		}
		if (event.key === 'ArrowDown' && cy) {
			event.preventDefault();
			cy.panBy({ x: 0, y: -panStep });
		}
		if (event.key === 'ArrowLeft' && cy) {
			event.preventDefault();
			cy.panBy({ x: panStep, y: 0 });
		}
		if (event.key === 'ArrowRight' && cy) {
			event.preventDefault();
			cy.panBy({ x: -panStep, y: 0 });
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="simulator">
	<h1 class="system-title">{$system.name}</h1>
	<Toolbar
		{mode}
		onaddstock={handleAddStock}
		onaddflow={handleAddFlow}
		onaddparameter={handleAddParameter}
		onaddauxiliary={handleAddAuxiliary}
		onaddloop={handleAddLoop}
	/>
	<SimulationControls
		{running}
		time={simState.time}
		{tickDelay}
		dt={$system.dt}
		runtime={$system.runtime}
		integrator={$system.integrator ?? 'euler'}
		canStepBack={simHistory.length > 0}
		ontoggle={() => { running = !running; triggeredRuleName = null; if (!running) resetFlowAnimation(); }}
		onreset={resetSimulation}
		onstepback={stepBack}
		onstepforward={stepForward}
		ondelaychange={(d) => { tickDelay = d; }}
		ondtchange={(d) => { system.update((s) => ({ ...s, dt: d })); }}
		onruntimechange={(r) => { system.update((s) => { const next = { ...s }; if (r === undefined) delete next.runtime; else next.runtime = r; return next; }); }}
		onintegratorchange={(i) => { system.update((s) => ({ ...s, integrator: i })); }}
		{sharing}
		{viewerCount}
		onsharingtoggle={toggleSharing}
	/>
	{#if sharing && hostInfo}
		<div class="share-banner" class:disconnected={connStatus !== 'open'}>
			<div class="share-banner-text">
				<span class="share-status">
					{connStatus === 'open' ? 'Sharing live' : connStatus === 'connecting' ? 'Connecting…' : 'Disconnected'}
				</span>
				{#each hostInfo.ips as ip}
					<code>{hostInfo.protocol}://{ip}:{hostInfo.port}/view</code>
				{/each}
				{#if hostInfo.ips.length === 0}
					<code>Open /view on this machine to test</code>
				{/if}
			</div>
			{#if qrSvg}
				<div class="share-qr" title="Scan to join">{@html qrSvg}</div>
			{/if}
		</div>
	{/if}
	<div class="workspace">
		<div class="canvas-area">
			<Canvas onready={handleReady} />
			<ParametersPanel onselect={(id) => { selectedId = id; cy?.$(':selected').unselect(); cy?.getElementById(id).select(); }} />
				<StatePanel stockValues={simState.stocks} time={simState.time} onselect={(id) => { selectedId = id; cy?.$(':selected').unselect(); cy?.getElementById(id).select(); }} />
			{#if plottedIds.length > 0}
				<Graph series={graphData.series} times={graphData.times} onclose={() => { plottedIds = []; }} />
			{/if}
		</div>
		<div class="sidebar">
			<Inspector {selectedId} stockValues={simState.stocks} {plottedIds} onplottoggle={togglePlot} cloud={selectedCloud} onnamechange={handleNameChange} onlabelchange={handleLabelChange} onlabelposchange={handleLabelPosChange} onratechange={handleRateChange} oncloudlabelchange={handleCloudLabelChange} onlooptypechange={handleLoopTypeChange} ondelete={deleteSelected} />
			<div class="time-display">
				t = {simState.time}
				{#if triggeredRuleName}
					<div class="rule-triggered">Rule: {triggeredRuleName}</div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.simulator {
		display: flex;
		flex-direction: column;
		height: 100vh;
	}

	.system-title {
		margin: 0;
		padding: 0.5rem 0.75rem;
		font-size: 1.75rem;
		font-weight: 600;
		color: #111;
		border-bottom: 1px solid #eee;
		background: #fff;
	}

	.workspace {
		display: flex;
		flex: 1;
		min-height: 0;
	}

	.canvas-area {
		position: relative;
		flex: 1;
		display: flex;
		min-height: 0;
	}

	.sidebar {
		display: flex;
		flex-direction: column;
		width: 280px;
		border-left: 1px solid #ddd;
	}

	.sidebar :global(.inspector) {
		flex: 1;
		width: auto;
		border-left: none;
	}

	.time-display {
		padding: 1rem;
		text-align: center;
		font-size: 2rem;
		font-variant-numeric: tabular-nums;
		color: #333;
		border-top: 1px solid #ddd;
		background: #fff;
	}

	.rule-triggered {
		font-size: 1.25rem;
		color: #dc2626;
		margin-top: 0.25rem;
	}

	.share-banner {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		padding: 0.4rem 0.75rem;
		background: #ecfdf5;
		border-bottom: 1px solid #a7f3d0;
		font-size: 0.8rem;
		color: #065f46;
	}

	.share-banner-text {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
		flex: 1;
	}

	.share-qr {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 70px;
		height: 70px;
		flex-shrink: 0;
	}

	.share-qr :global(svg) {
		width: 100%;
		height: 100%;
		display: block;
	}

	.share-banner.disconnected {
		background: #fef2f2;
		border-bottom-color: #fecaca;
		color: #991b1b;
	}

	.share-banner code {
		background: #fff;
		border: 1px solid currentColor;
		padding: 0.1rem 0.4rem;
		border-radius: 3px;
		font-family: ui-monospace, SFMono-Regular, monospace;
	}

	.share-status {
		font-weight: 600;
	}
</style>
