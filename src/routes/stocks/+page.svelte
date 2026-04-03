<script lang="ts">
  import { CreateStockSchema } from '$lib/models/stock';
  import { v4 as uuid4 } from 'uuid';

  let form = $state({ name: '' });
  let errors: Record<string, string[]> = $state({});
  let successMessage = $state('');
  
  function validate() {
    const result = CreateStockSchema.safeParse(form);

    errors = result.success
      ? {}
      : result.error.flatten().fieldErrors;

    return result.success;
  }

  function handleSubmit() {
    successMessage = '';

    const isValid = validate();

    if (!isValid) return;

    // simulate creating a stock (client-only)
    const stock = {
	  id: uuid4(),
      ...form
    };

    console.log('Created stock:', stock);

    successMessage = `Stock '${stock.name}' created.`;

    // reset form
    form.name = '';
    errors = {};
  }
</script>

<input
  bind:value={form.name}
  placeholder="Stock Name"
/>

{#if errors.name}
  <p style="color: red;">{errors.name[0]}</p>
{/if}

<button onclick={handleSubmit}>
  Create Stock
</button>

{#if successMessage}
  <p style="color: green;">{successMessage}</p>
{/if}
