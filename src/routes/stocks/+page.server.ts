// +page.server.ts
import { fail } from '@sveltejs/kit';
import { CreateStockSchema } from '$lib/models/stock';
import { randomUUID } from 'crypto';

export const actions = {
  default: async ({ request }) => {
    const data = Object.fromEntries(await request.formData());

    const result = CreateStockSchema.safeParse(data);

    if (!result.success) {
      return fail(400, {
        errors: result.error.flatten(),
        values: data
      });
    }

    const stock = {
      id: randomUUID(),
      ...result.data
    };

    return { success: true, stock };
  }
};
