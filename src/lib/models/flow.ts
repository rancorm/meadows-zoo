import { z } from 'zod';

export const FlowSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),

	source: z.string().uuid().optional(),
	target: z.string().uuid().optional(),

	// placeholder — runtime only
	rate: z.function(
		.args(z.any())
		.returns(z.number()),
});

export type Flow = z.infer<typeof FlowSchema>;
