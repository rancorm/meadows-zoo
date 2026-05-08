import type { Core } from 'cytoscape';
import type { System } from '$lib/models/system';
import { findReferencedParameters, findReferencedStocks, findReferencedAuxiliaries } from '$lib/utils/rateParser';

const labelPosStyles: Record<string, Record<string, unknown>> = {
	bottom: { 'text-valign': 'bottom', 'text-halign': 'center', 'text-margin-y': -2, 'text-margin-x': 0 },
	top: { 'text-valign': 'top', 'text-halign': 'center', 'text-margin-y': 2, 'text-margin-x': 0 },
	left: { 'text-valign': 'center', 'text-halign': 'left', 'text-margin-x': -6, 'text-margin-y': -10 },
	right: { 'text-valign': 'center', 'text-halign': 'right', 'text-margin-x': 6, 'text-margin-y': -10 },
};

export function applyLabelPosition(cy: Core, id: string, pos: string) {
	const node = cy.getElementById(id);
	if (!node || node.length === 0) return;
	const styles = labelPosStyles[pos] ?? labelPosStyles.bottom;
	node.style(styles as Record<string, string | number>);
}

/**
 * Populate a Cytoscape canvas from a System. Clears existing elements first.
 * Used by both the editor and the read-only viewer.
 */
export function hydrateCanvas(cy: Core, sys: System) {
	cy.elements().remove();

	let hasPositions = false;

	for (const stock of Object.values(sys.stocks)) {
		const opts: Record<string, unknown> = {
			group: 'nodes',
			data: { id: stock.id, label: stock.label ?? stock.name, type: 'stock' },
		};
		if (stock.x != null && stock.y != null) {
			opts.position = { x: stock.x, y: stock.y };
			hasPositions = true;
		}
		cy.add(opts as unknown as Parameters<Core['add']>[0]);
	}

	for (const flow of Object.values(sys.flows)) {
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
			applyLabelPosition(cy, flow.id, flow.labelPosition);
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

	for (const param of Object.values(sys.parameters)) {
		const opts: Record<string, unknown> = {
			group: 'nodes',
			data: { id: param.id, label: param.label ?? param.name, type: 'parameter' },
		};
		if (param.x != null && param.y != null) {
			opts.position = { x: param.x, y: param.y };
			hasPositions = true;
		}
		cy.add(opts as unknown as Parameters<Core['add']>[0]);
	}

	for (const aux of Object.values(sys.auxiliaries)) {
		const opts: Record<string, unknown> = {
			group: 'nodes',
			data: { id: aux.id, label: aux.label ?? aux.name, type: 'auxiliary' },
		};
		if (aux.x != null && aux.y != null) {
			opts.position = { x: aux.x, y: aux.y };
			hasPositions = true;
		}
		cy.add(opts as unknown as Parameters<Core['add']>[0]);
	}

	for (const loop of Object.values(sys.loops)) {
		const defaultLabel = loop.loopType === 'reinforcing' ? 'R' : 'B';
		const opts: Record<string, unknown> = {
			group: 'nodes',
			data: { id: loop.id, label: loop.label ?? defaultLabel, type: 'loop', loopType: loop.loopType },
		};
		if (loop.x != null && loop.y != null) {
			opts.position = { x: loop.x, y: loop.y };
			hasPositions = true;
		}
		cy.add(opts as unknown as Parameters<Core['add']>[0]);
	}

	if (!hasPositions && (Object.keys(sys.stocks).length > 0 || Object.keys(sys.parameters).length > 0)) {
		cy.layout({ name: 'grid' }).run();
	}

	syncInfluenceEdges(cy, sys);
}

export function syncInfluenceEdges(cy: Core, sys: System) {
	cy.$('edge[type="influence"]').remove();

	for (const [flowId, flow] of Object.entries(sys.flows)) {
		if (!flow.rateExpression) continue;
		for (const paramId of findReferencedParameters(flow.rateExpression, sys.parameters)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${paramId}-${flowId}`, source: paramId, target: flowId, type: 'influence', targetType: 'valve', sourceType: 'parameter' },
			});
		}
		for (const stockId of findReferencedStocks(flow.rateExpression, sys.stocks)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${stockId}-${flowId}`, source: stockId, target: flowId, type: 'influence', targetType: 'valve' },
			});
		}
		for (const auxId of findReferencedAuxiliaries(flow.rateExpression, sys.auxiliaries)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${auxId}-${flowId}`, source: auxId, target: flowId, type: 'influence', targetType: 'valve' },
			});
		}
	}

	for (const [auxId, aux] of Object.entries(sys.auxiliaries)) {
		if (!aux.expression) continue;
		for (const paramId of findReferencedParameters(aux.expression, sys.parameters)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${paramId}-${auxId}`, source: paramId, target: auxId, type: 'influence', targetType: 'auxiliary' },
			});
		}
		for (const stockId of findReferencedStocks(aux.expression, sys.stocks)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${stockId}-${auxId}`, source: stockId, target: auxId, type: 'influence', targetType: 'auxiliary' },
			});
		}
		for (const otherAuxId of findReferencedAuxiliaries(aux.expression, sys.auxiliaries).filter((id) => id !== auxId)) {
			cy.add({
				group: 'edges',
				data: { id: `inf-${otherAuxId}-${auxId}`, source: otherAuxId, target: auxId, type: 'influence', targetType: 'auxiliary' },
			});
		}
	}
}
