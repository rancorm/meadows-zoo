import { z } from 'zod';

export const FlowSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),

	source: z.string().uuid().optional(),
	target: z.string().uuid().optional(),

	labelPosition: z.enum(['top', 'bottom', 'left', 'right']).default('bottom'),
	sourceCloudLabel: z.string().optional(),
	targetCloudLabel: z.string().optional(),
	rateExpression: z.string().default('0'),
	x: z.number().finite().optional(),
	y: z.number().finite().optional(),
});

export type Flow = z.infer<typeof FlowSchema>;
