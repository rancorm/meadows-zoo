<script lang="ts">
	import { system } from '$lib/stores';
	import { evaluateRate } from '$lib/utils/rateEvaluator';

	interface Props {
		stockValues?: Record<string, number>;
		time?: number;
		onselect?: (id: string) => void;
	}

	let { stockValues = {}, time = 0, onselect }: Props = $props();

	let stocks = $derived(Object.values($system.stocks));
	let flows = $derived(Object.values($system.flows));
	let auxiliaries = $derived(Object.values($system.auxiliaries));
	let flowValues = $derived(
		Object.fromEntries(
			flows.map((flow) => [
				flow.id,
				evaluateRate(flow.rateExpression, $system.parameters, $system.stocks, stockValues, $system.auxiliaries, { time, dt: $system.dt }),
			])
		)
	);
	let auxiliaryValues = $derived(
		Object.fromEntries(
			auxiliaries.map((aux) => [
				aux.id,
				evaluateRate(aux.expression, $system.parameters, $system.stocks, stockValues, $system.auxiliaries, { time, dt: $system.dt }),
			])
		)
	);
	let hasItems = $derived(stocks.length > 0 || flows.length > 0 || auxiliaries.length > 0);
	function valueColor(v: number): string { return Math.abs(v) < 0.00005 ? '#dc2626' : '#4a90d9'; }
</script>

{#if hasItems}
	<div class="panel">
		<h4>State</h4>
		{#if stocks.length > 0}
			<ul>
				{#each stocks as stock}
					<li>
						<button class="row" onclick={() => onselect?.(stock.id)}>
							<span class="item-name">{stock.label ?? stock.name}</span>
							<span class="item-value" style="color: {valueColor(stockValues[stock.id] ?? stock.initialValue)}">{(stockValues[stock.id] ?? stock.initialValue).toFixed(2)}{stock.units ? ` ${stock.units}` : ''}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		{#if flows.length > 0}
			{#if stocks.length > 0}
				<hr />
			{/if}
			<ul>
				{#each flows as flow}
					<li>
						<button class="row" onclick={() => onselect?.(flow.id)}>
							<span class="item-name">{flow.label ?? flow.name}</span>
							<span class="item-value" style="color: {valueColor(flowValues[flow.id])}">{flowValues[flow.id].toFixed(4)}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		{#if auxiliaries.length > 0}
			{#if stocks.length > 0 || flows.length > 0}
				<hr />
			{/if}
			<ul>
				{#each auxiliaries as aux}
					<li>
						<button class="row" onclick={() => onselect?.(aux.id)}>
							<span class="item-name">{aux.label ?? aux.name}</span>
							<span class="item-value" style="color: {valueColor(auxiliaryValues[aux.id])}">{auxiliaryValues[aux.id].toFixed(4)}{aux.units ? ` ${aux.units}` : ''}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.panel {
		position: absolute;
		bottom: 0.75rem;
		right: 0.75rem;
		background: rgba(255, 255, 255, 0.92);
		border: 1px solid #ddd;
		border-radius: 6px;
		padding: 0.5rem 0.6rem;
		min-width: 140px;
		max-width: 220px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
	}

	h4 {
		margin: 0 0 0.35rem;
		font-size: 0.75rem;
		color: #888;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	hr {
		border: none;
		border-top: 1px solid #e5e5e5;
		margin: 0.35rem 0;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li + li {
		margin-top: 0.15rem;
	}

	.row {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		width: 100%;
		padding: 0.2rem 0.3rem;
		border: none;
		border-radius: 3px;
		background: none;
		cursor: pointer;
		font-size: 0.85rem;
		text-align: left;
		min-width: auto;
		min-height: auto;
	}

	.row:hover {
		background: #f0f0f0;
	}

	.item-name {
		color: #333;
	}

	.item-value {
		font-variant-numeric: tabular-nums;
	}
</style>
