<script lang="ts">
  import { system } from '$lib/stores';
  import { CreateStockSchema } from '$lib/models/stock';
  import { v4 as uuid4 } from 'uuid';

  let { data } = $props();

  let stocks = $derived($system.stocks);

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

    const stock = {
	  id: uuid4(),
      name: form.name,
      initialValue: form.initialValue,
      ...(form.label ? { label: form.label } : {}),
      ...(form.units ? { units: form.units } : {}),
    };

    system.update((s) => ({
      ...s,
      stocks: { ...s.stocks, [stock.id]: stock },
    }));

    successMessage = `Stock '${stock.name}' created.`;

    // reset form
    form.name = '';
	form.initialValue = 0;
	errors = {};
  }
</script>

<h1>{data.title}</h1>

<div>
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
</div>

<button onclick={handleSubmit}>
  Create Stock
</button>

{#if errors.name}
  <p style="color: red;">{errors.name[0]}</p>
{/if}

{#if successMessage}
  <p style="color: green;">{successMessage}</p>
{/if}

{#each Object.entries(stocks) as [id, stock]}
  <div>
    <strong>{stock.name}</strong> — {stock.initialValue} {stock.units ?? ''}
  </div>
{/each}
