import { z } from 'zod';

export const LoopSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),
	loopType: z.enum(['reinforcing', 'balancing']),
	x: z.number().finite().optional(),
	y: z.number().finite().optional(),
});

export type Loop = z.infer<typeof LoopSchema>;
