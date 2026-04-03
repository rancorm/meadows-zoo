<script lang="ts">
  import { CreateStockSchema } from '$lib/models/stock';
  import { v4 as uuid4 } from 'uuid';

  let form = $state({
	name: '',
	initialValue: 0,
	label: '',
	units: '',
	});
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

    if (!isValid) {
		console.log('Invalid form');
		return;
	}

    // simulate creating a stock (client-only)
    const stock = {
	  id: uuid4(),
      ...form
    };

    console.log('Created stock:', stock);

    successMessage = `Stock '${stock.name}' created.`;

    // reset form
    form.name = '';
	form.initialValue = 0;
	form.label = '';
	errors = {};
  }
</script>

<input
  bind:value={form.name}
  placeholder="Stock Name"
/>
<input
  type="number"
  bind:value={form.initialValue}
  placeholder="Stock Initial Value"
/>
<input
  bind:value={form.label}
  placeholder="Stock Label"
/>
<input
  bind:value={form.units}
  placeholder="Stock Units"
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
