import { z } from 'zod';

export const AuxiliarySchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),
	expression: z.string().default('0'),
	units: z.string().min(1).optional(),
	x: z.number().finite().optional(),
	y: z.number().finite().optional(),
});

export type Auxiliary = z.infer<typeof AuxiliarySchema>;
