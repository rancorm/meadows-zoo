import type { Parameter } from '$lib/models/parameter';

/**
 * Find which parameters are referenced by name in a rate expression.
 * Returns an array of parameter IDs whose names appear as whole words in the expression.
 */
export function findReferencedParameters(
	expr: string,
	parameters: Record<string, Parameter>,
): string[] {
	if (!expr.trim()) return [];

	const ids: string[] = [];
	for (const [id, param] of Object.entries(parameters)) {
		const escaped = param.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const regex = new RegExp(`\\b${escaped}\\b`);
		if (regex.test(expr)) {
			ids.push(id);
		}
	}
	return ids;
}
