import { z } from 'zod';

export const SimulationStateSchema = z.object({
  time: z.number().finite(),
  stocks: z.record(z.string().uuid(), z.number().finite()),
});

export type SimulationState = z.infer<typeof SimulationStateSchema>;
