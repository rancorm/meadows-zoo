<script lang="ts">
	import { system } from '$lib/stores';
	import { tick } from 'svelte';

	interface Props {
		selectedId: string | null;
		onnamechange?: (id: string, name: string) => void;
		onratechange?: (id: string, rateExpression: string) => void;
		ondelete?: () => void;
	}

	let { selectedId, onnamechange, onratechange, ondelete }: Props = $props();

	let nameInput: HTMLInputElement | undefined = $state(undefined);
	let prevSelectedId: string | null = $state(null);

	let stock = $derived(selectedId ? $system.stocks[selectedId] ?? null : null);
	let flow = $derived(selectedId && !stock ? $system.flows[selectedId] ?? null : null);
	let parameter = $derived(selectedId && !stock && !flow ? $system.parameters[selectedId] ?? null : null);

	// Resolve source/target stock names for flow display
	let flowSourceName = $derived(flow?.source ? $system.stocks[flow.source]?.name ?? '?' : '?');
	let flowTargetName = $derived(flow?.target ? $system.stocks[flow.target]?.name ?? '?' : '?');

	$effect(() => {
		if (selectedId !== prevSelectedId) {
			prevSelectedId = selectedId;
			if (selectedId && nameInput) {
				tick().then(() => nameInput?.focus());
			}
		}
	});

	function updateStock(field: string, value: string | number | undefined) {
		if (!selectedId) return;
		system.update((s) => ({
			...s,
			stocks: {
				...s.stocks,
				[selectedId]: { ...s.stocks[selectedId], [field]: value },
			},
		}));
		if (field === 'name' && typeof value === 'string') {
			onnamechange?.(selectedId, value);
		}
	}

	function updateParameter(field: string, value: string | number | undefined) {
		if (!selectedId) return;
		system.update((s) => ({
			...s,
			parameters: {
				...s.parameters,
				[selectedId]: { ...s.parameters[selectedId], [field]: value },
			},
		}));
		if (field === 'name' && typeof value === 'string') {
			onnamechange?.(selectedId, value);
		}
	}

	function updateFlow(field: string, value: string) {
		if (!selectedId) return;
		system.update((s) => ({
			...s,
			flows: {
				...s.flows,
				[selectedId]: { ...s.flows[selectedId], [field]: value },
			},
		}));
		if (field === 'name') {
			onnamechange?.(selectedId, value);
		}
		if (field === 'rateExpression') {
			onratechange?.(selectedId, value);
		}
	}
</script>

<aside class="inspector">
	<h3>Inspector</h3>
	{#if stock}
		<div class="field">
			<label for="stock-name">Name</label>
			<input
				id="stock-name"
				bind:this={nameInput}
				value={stock.name}
				oninput={(e) => updateStock('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="stock-initial">Initial Value</label>
			<input
				id="stock-initial"
				type="number"
				value={stock.initialValue}
				oninput={(e) => updateStock('initialValue', Number(e.currentTarget.value))}
			/>
		</div>
		<div class="field">
			<label for="stock-units">Units</label>
			<input
				id="stock-units"
				value={stock.units ?? ''}
				oninput={(e) => updateStock('units', e.currentTarget.value || undefined)}
			/>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if flow}
		<div class="field">
			<label for="flow-name">Name</label>
			<input
				id="flow-name"
				bind:this={nameInput}
				value={flow.name}
				oninput={(e) => updateFlow('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="flow-rate">Rate</label>
			<input
				id="flow-rate"
				value={flow.rateExpression}
				oninput={(e) => updateFlow('rateExpression', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<span class="field-label">Source</span>
			<span class="readonly">{flowSourceName}</span>
		</div>
		<div class="field">
			<span class="field-label">Target</span>
			<span class="readonly">{flowTargetName}</span>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if parameter}
		<div class="field">
			<label for="param-name">Name</label>
			<input
				id="param-name"
				bind:this={nameInput}
				value={parameter.name}
				oninput={(e) => updateParameter('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="param-value">Value</label>
			<input
				id="param-value"
				type="number"
				value={parameter.value}
				oninput={(e) => updateParameter('value', Number(e.currentTarget.value))}
			/>
		</div>
		<div class="field">
			<label for="param-units">Units</label>
			<input
				id="param-units"
				value={parameter.units ?? ''}
				oninput={(e) => updateParameter('units', e.currentTarget.value || undefined)}
			/>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else}
		<p class="placeholder">Nothing selected</p>
	{/if}
</aside>

<style>
	.inspector {
		width: 280px;
		border-left: 1px solid #ddd;
		background: #fff;
		padding: 0.75rem;
		overflow-y: auto;
	}

	.inspector h3 {
		margin: 0 0 0.75rem;
		font-size: 1rem;
	}

	.placeholder {
		color: #999;
		font-size: 0.9rem;
	}

	.field {
		margin-bottom: 0.75rem;
	}

	.field label,
	.field .field-label {
		display: block;
		font-size: 0.8rem;
		color: #555;
		margin-bottom: 0.2rem;
	}

	.field input {
		width: 100%;
		box-sizing: border-box;
		font-size: 0.9rem;
		padding: 0.3rem 0.4rem;
	}

	.readonly {
		font-size: 0.9rem;
		color: #333;
	}

	.delete-btn {
		margin-top: 0.5rem;
		padding: 0.3rem 0.6rem;
		font-size: 0.85rem;
		color: #dc2626;
		background: none;
		border: 1px solid #dc2626;
		cursor: pointer;
		min-width: auto;
		min-height: auto;
	}

	.delete-btn:hover {
		background: #fef2f2;
	}
</style>
