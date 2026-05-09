import { evaluate } from 'mathjs';
import type { Auxiliary } from '$lib/models/auxiliary';
import type { Parameter } from '$lib/models/parameter';
import type { Stock } from '$lib/models/stock';

export interface TimeContext {
	time?: number;
	dt?: number;
}

/**
 * Build a scope object mapping parameter, stock, and auxiliary names to their current values.
 * Also injects `t` (current simulation time) and `dt` (step size) when provided.
 */
export function buildScope(
	parameters: Record<string, Parameter>,
	stocks: Record<string, Stock>,
	stockValues: Record<string, number>,
	auxiliaries: Record<string, Auxiliary> = {},
	timeContext: TimeContext = {},
): Record<string, number | boolean> {
	const scope: Record<string, number | boolean> = {};
	if (timeContext.time !== undefined) scope.t = timeContext.time;
	if (timeContext.dt !== undefined) scope.dt = timeContext.dt;
	for (const param of Object.values(parameters)) {
		scope[param.name] = param.value;
	}
	for (const [id, stock] of Object.entries(stocks)) {
		scope[stock.name] = stockValues[id] ?? stock.initialValue;
	}
	// Evaluate auxiliaries using the current scope (single pass).
	// Booleans are preserved so they can drive conditionals downstream.
	for (const aux of Object.values(auxiliaries)) {
		try {
			const result = evaluate(aux.expression, { ...scope });
			if (typeof result === 'boolean') {
				scope[aux.name] = result;
			} else if (typeof result === 'number' && isFinite(result)) {
				scope[aux.name] = result;
			} else {
				scope[aux.name] = 0;
			}
		} catch {
			scope[aux.name] = 0;
		}
	}
	return scope;
}

/**
 * Evaluate a rate expression string using mathjs.
 * Returns the numeric result, or 0 if the expression is invalid.
 */
export function evaluateRate(
	expr: string,
	parameters: Record<string, Parameter>,
	stocks: Record<string, Stock>,
	stockValues: Record<string, number> = {},
	auxiliaries: Record<string, Auxiliary> = {},
	timeContext: TimeContext = {},
): number {
	if (!expr.trim()) return 0;
	try {
		const scope = buildScope(parameters, stocks, stockValues, auxiliaries, timeContext);
		const result = evaluate(expr, scope);
		if (typeof result === 'number' && isFinite(result)) {
			return result;
		}
		return 0;
	} catch {
		return 0;
	}
}
