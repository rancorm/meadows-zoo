import type { Auxiliary } from '$lib/models/auxiliary';
import type { Parameter } from '$lib/models/parameter';
import type { Stock } from '$lib/models/stock';

/**
 * Find which named entities are referenced in a rate expression.
 * Returns an array of IDs whose names appear as whole words in the expression.
 */
function findReferencedNames(
	expr: string,
	entities: Record<string, { name: string }>,
): string[] {
	if (!expr.trim()) return [];

	const ids: string[] = [];
	for (const [id, entity] of Object.entries(entities)) {
		const escaped = entity.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const regex = new RegExp(`\\b${escaped}\\b`);
		if (regex.test(expr)) {
			ids.push(id);
		}
	}
	return ids;
}

/**
 * Find which parameters are referenced by name in a rate expression.
 */
export function findReferencedParameters(
	expr: string,
	parameters: Record<string, Parameter>,
): string[] {
	return findReferencedNames(expr, parameters);
}

/**
 * Find which stocks are referenced by name in a rate expression.
 */
export function findReferencedStocks(
	expr: string,
	stocks: Record<string, Stock>,
): string[] {
	return findReferencedNames(expr, stocks);
}

/**
 * Find which auxiliaries are referenced by name in a rate expression.
 */
export function findReferencedAuxiliaries(
	expr: string,
	auxiliaries: Record<string, Auxiliary>,
): string[] {
	return findReferencedNames(expr, auxiliaries);
}
