import { z } from 'zod';

export const FlowSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),

	source: z.string().uuid().optional(),
	target: z.string().uuid().optional(),

	rateExpression: z.string().default('0'),
});

export type Flow = z.infer<typeof FlowSchema>;
