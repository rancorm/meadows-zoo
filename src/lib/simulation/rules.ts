import { evaluate } from 'mathjs';
import { buildScope } from '$lib/utils/rateEvaluator';
import type { System } from '$lib/models/system';
import type { SimulationState } from '$lib/models/simulation';

export interface TriggeredRule {
	id: string;
	name: string;
}

/**
 * Evaluate all enabled rules against the current simulation state.
 * Returns the list of rules whose expression evaluated to true.
 */
export function evaluateRules(system: System, state: SimulationState): TriggeredRule[] {
	const scope = buildScope(system.parameters, system.stocks, state.stocks, system.auxiliaries, {
		time: state.time,
		dt: system.dt,
	});

	const triggered: TriggeredRule[] = [];

	for (const rule of Object.values(system.rules)) {
		if (!rule.enabled || !rule.expression.trim()) continue;
		try {
			const result = evaluate(rule.expression, { ...scope });
			if (result === true) {
				triggered.push({ id: rule.id, name: rule.name });
			}
		} catch {
			// invalid expression — skip
		}
	}

	return triggered;
}
