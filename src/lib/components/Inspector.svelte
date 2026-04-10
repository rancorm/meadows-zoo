<script lang="ts">
	import { system } from '$lib/stores';
	import { evaluateRate } from '$lib/utils/rateEvaluator';
	import { tick } from 'svelte';
	import { v4 as uuid4 } from 'uuid';

	interface CloudInfo {
		flowId: string;
		side: 'source' | 'target';
		label: string;
	}

	interface Props {
		selectedId: string | null;
		stockValues?: Record<string, number>;
		plottedIds?: string[];
		cloud?: CloudInfo | null;
		onnamechange?: (id: string, name: string) => void;
		onlabelchange?: (id: string, label: string) => void;
		onlabelposchange?: (id: string, position: string) => void;
		onratechange?: (id: string, rateExpression: string) => void;
		oncloudlabelchange?: (flowId: string, side: 'source' | 'target', label: string) => void;
		onlooptypechange?: (id: string, loopType: string) => void;
		onplottoggle?: (id: string) => void;
		ondelete?: () => void;
	}

	let { selectedId, stockValues = {}, plottedIds = [], cloud, onnamechange, onlabelchange, onlabelposchange, onratechange, oncloudlabelchange, onlooptypechange, onplottoggle, ondelete }: Props = $props();

	let labelInput: HTMLInputElement | undefined = $state(undefined);
	let prevSelectedId: string | null = $state(null);

	let stock = $derived(selectedId ? $system.stocks[selectedId] ?? null : null);
	let flow = $derived(selectedId && !stock ? $system.flows[selectedId] ?? null : null);
	let parameter = $derived(selectedId && !stock && !flow ? $system.parameters[selectedId] ?? null : null);
	let auxiliary = $derived(selectedId && !stock && !flow && !parameter ? $system.auxiliaries[selectedId] ?? null : null);
	let loop = $derived(selectedId && !stock && !flow && !parameter && !auxiliary ? $system.loops[selectedId] ?? null : null);
	function valueColor(v: number): string { return Math.abs(v) < 0.005 ? '#dc2626' : '#4a90d9'; }

	// Resolve source/target stock names for flow display
	let flowSourceName = $derived(flow?.source ? $system.stocks[flow.source]?.name ?? '?' : '?');
	let flowTargetName = $derived(flow?.target ? $system.stocks[flow.target]?.name ?? '?' : '?');

	$effect(() => {
		if (selectedId !== prevSelectedId) {
			prevSelectedId = selectedId;
			if (selectedId && labelInput) {
				tick().then(() => labelInput?.focus());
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
		if (field === 'label' && typeof value === 'string') {
			onlabelchange?.(selectedId, value);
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
		if (field === 'label' && typeof value === 'string') {
			onlabelchange?.(selectedId, value);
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
		if (field === 'label') {
			onlabelchange?.(selectedId, value);
		}
		if (field === 'labelPosition') {
			onlabelposchange?.(selectedId, value);
		}
		if (field === 'rateExpression') {
			onratechange?.(selectedId, value);
		}
	}

	function updateLoop(field: string, value: string) {
		if (!selectedId) return;
		system.update((s) => ({
			...s,
			loops: {
				...s.loops,
				[selectedId]: { ...s.loops[selectedId], [field]: value },
			},
		}));
		if (field === 'name') {
			onnamechange?.(selectedId, value);
		}
		if (field === 'label') {
			onlabelchange?.(selectedId, value);
		}
	}

	async function copyName(text: string) {
		try {
			if (navigator.clipboard && window.isSecureContext) {
				await navigator.clipboard.writeText(text);
				return;
			}
		} catch {
			// fall through to legacy path
		}
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		try { document.execCommand('copy'); } catch { /* ignore */ }
		document.body.removeChild(ta);
	}

	function addRule() {
		const id = uuid4();
		const ruleNum = Object.keys($system.rules).length + 1;
		system.update((s) => ({
			...s,
			rules: {
				...s.rules,
				[id]: { id, name: `rule${ruleNum}`, expression: '', enabled: true },
			},
		}));
	}

	function updateRule(id: string, field: string, value: string) {
		system.update((s) => ({
			...s,
			rules: {
				...s.rules,
				[id]: { ...s.rules[id], [field]: value },
			},
		}));
	}

	function toggleRule(id: string) {
		system.update((s) => ({
			...s,
			rules: {
				...s.rules,
				[id]: { ...s.rules[id], enabled: !s.rules[id].enabled },
			},
		}));
	}

	function deleteRule(id: string) {
		system.update((s) => {
			const { [id]: _, ...rules } = s.rules;
			return { ...s, rules };
		});
	}

	function updateAuxiliary(field: string, value: string | number | undefined) {
		if (!selectedId) return;
		system.update((s) => ({
			...s,
			auxiliaries: {
				...s.auxiliaries,
				[selectedId]: { ...s.auxiliaries[selectedId], [field]: value },
			},
		}));
		if (field === 'name' && typeof value === 'string') {
			onnamechange?.(selectedId, value);
		}
		if (field === 'label' && typeof value === 'string') {
			onlabelchange?.(selectedId, value);
		}
		if (field === 'expression' && typeof value === 'string') {
			onratechange?.(selectedId, value);
		}
	}
</script>

<aside class="inspector">
	<h3>Inspector</h3>
	{#if stock}
		<div class="field">
			<label for="stock-label">Label</label>
			<input
				id="stock-label"
				bind:this={labelInput}
				value={stock.label ?? stock.name}
				oninput={(e) => updateStock('label', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<div class="label-row">
				<label for="stock-name">Name</label>
				<button type="button" class="copy-link" onclick={() => copyName(stock.name)} title="Copy name">Copy</button>
			</div>
			<input
				id="stock-name"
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
		<div class="field">
			<span class="field-label">Value</span>
			<span class="readonly" style:color={valueColor(selectedId && stockValues[selectedId] !== undefined ? stockValues[selectedId] : stock.initialValue)}>{(selectedId && stockValues[selectedId] !== undefined ? stockValues[selectedId] : stock.initialValue).toFixed(2)}{stock.units ? ` ${stock.units}` : ''}</span>
		</div>
		<div class="field">
			<label class="plot-toggle">
				<input type="checkbox" checked={plottedIds.includes(selectedId!)} onchange={() => onplottoggle?.(selectedId!)} />
				Plot on graph
			</label>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if flow}
		<div class="field">
			<label for="flow-label">Label</label>
			<input
				id="flow-label"
				bind:this={labelInput}
				value={flow.label ?? flow.name}
				oninput={(e) => updateFlow('label', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<div class="label-row">
				<label for="flow-name">Name</label>
				<button type="button" class="copy-link" onclick={() => copyName(flow.name)} title="Copy name">Copy</button>
			</div>
			<input
				id="flow-name"
				value={flow.name}
				oninput={(e) => updateFlow('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="flow-label-pos">Label Position</label>
			<select
				id="flow-label-pos"
				value={flow.labelPosition ?? 'bottom'}
				onchange={(e) => updateFlow('labelPosition', e.currentTarget.value)}
			>
				<option value="top">Top</option>
				<option value="bottom">Bottom</option>
				<option value="left">Left</option>
				<option value="right">Right</option>
			</select>
		</div>
		<div class="field">
			<label for="flow-rate">Rate</label>
			<input
				id="flow-rate"
				class="expr-input"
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
		<div class="field">
			<label class="plot-toggle">
				<input type="checkbox" checked={plottedIds.includes(selectedId!)} onchange={() => onplottoggle?.(selectedId!)} />
				Plot on graph
			</label>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if cloud}
		<div class="field">
			<label for="cloud-label">Label</label>
			<input
				id="cloud-label"
				bind:this={labelInput}
				value={cloud.label}
				oninput={(e) => oncloudlabelchange?.(cloud.flowId, cloud.side, e.currentTarget.value)}
			/>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if auxiliary}
		<div class="field">
			<label for="aux-label">Label</label>
			<input
				id="aux-label"
				bind:this={labelInput}
				value={auxiliary.label ?? auxiliary.name}
				oninput={(e) => updateAuxiliary('label', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<div class="label-row">
				<label for="aux-name">Name</label>
				<button type="button" class="copy-link" onclick={() => copyName(auxiliary.name)} title="Copy name">Copy</button>
			</div>
			<input
				id="aux-name"
				value={auxiliary.name}
				oninput={(e) => updateAuxiliary('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="aux-expression">Expression</label>
			<input
				id="aux-expression"
				class="expr-input"
				value={auxiliary.expression}
				oninput={(e) => updateAuxiliary('expression', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="aux-units">Units</label>
			<input
				id="aux-units"
				value={auxiliary.units ?? ''}
				oninput={(e) => updateAuxiliary('units', e.currentTarget.value || undefined)}
			/>
		</div>
		<div class="field">
			<label class="plot-toggle">
				<input type="checkbox" checked={plottedIds.includes(selectedId!)} onchange={() => onplottoggle?.(selectedId!)} />
				Plot on graph
			</label>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if loop}
		<div class="field">
			<label for="loop-label">Label</label>
			<input
				id="loop-label"
				bind:this={labelInput}
				value={loop.label ?? (loop.loopType === 'reinforcing' ? 'R' : 'B')}
				oninput={(e) => updateLoop('label', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="loop-name">Name</label>
			<input
				id="loop-name"
				value={loop.name}
				oninput={(e) => updateLoop('name', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<label for="loop-type">Type</label>
			<select
				id="loop-type"
				value={loop.loopType}
				onchange={(e) => {
					const newType = e.currentTarget.value;
					updateLoop('loopType', newType);
					const newLabel = newType === 'reinforcing' ? 'R' : 'B';
					updateLoop('label', newLabel);
					onlooptypechange?.(selectedId!, newType);
				}}
			>
				<option value="reinforcing">Reinforcing (R)</option>
				<option value="balancing">Balancing (B)</option>
			</select>
		</div>
		<button class="delete-btn" onclick={ondelete}>Delete</button>
	{:else if parameter}
		<div class="field">
			<label for="param-label">Label</label>
			<input
				id="param-label"
				bind:this={labelInput}
				value={parameter.label ?? parameter.name}
				oninput={(e) => updateParameter('label', e.currentTarget.value)}
			/>
		</div>
		<div class="field">
			<div class="label-row">
				<label for="param-name">Name</label>
				<button type="button" class="copy-link" onclick={() => copyName(parameter.name)} title="Copy name">Copy</button>
			</div>
			<input
				id="param-name"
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
		<div class="field">
			<label for="system-name">System Name</label>
			<input
				id="system-name"
				value={$system.name}
				oninput={(e) => system.update((s) => ({ ...s, name: e.currentTarget.value }))}
			/>
		</div>
		<div class="field">
			<label for="system-url">URL</label>
			<input
				id="system-url"
				type="url"
				value={$system.url ?? ''}
				placeholder="https://..."
				oninput={(e) => system.update((s) => ({ ...s, url: e.currentTarget.value || undefined }))}
			/>
		</div>
		<div class="field">
			<span class="field-label">Version</span>
			<span class="readonly">{$system.version}</span>
		</div>
		{#if $system.updatedAt}
			<div class="field">
				<span class="field-label">Updated</span>
				<span class="readonly">{new Date($system.updatedAt).toLocaleString()}</span>
			</div>
		{/if}

		<div class="rules-section">
			<div class="rules-header">
				<span class="field-label">Rules</span>
				<button class="add-rule-btn" onclick={addRule}>+ Add</button>
			</div>
			{#each Object.values($system.rules) as rule (rule.id)}
				<div class="rule-item">
					<input
						type="checkbox"
						checked={rule.enabled}
						onchange={() => toggleRule(rule.id)}
						title={rule.enabled ? 'Disable rule' : 'Enable rule'}
					/>
					<div class="rule-fields">
						<input
							class="rule-name-input"
							value={rule.name}
							placeholder="Name"
							oninput={(e) => updateRule(rule.id, 'name', e.currentTarget.value)}
						/>
						<input
							class="rule-expr-input"
							value={rule.expression}
							placeholder="e.g. population < 1"
							oninput={(e) => updateRule(rule.id, 'expression', e.currentTarget.value)}
						/>
					</div>
					<button class="rule-delete-btn" onclick={() => deleteRule(rule.id)} title="Remove rule">&times;</button>
				</div>
			{/each}
		</div>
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

	.label-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.2rem;
	}

	.label-row label {
		margin-bottom: 0;
	}

	.copy-link {
		all: unset;
		font-size: 0.75rem;
		cursor: pointer;
		color: #4a90d9;
	}

	.plot-toggle {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.85rem;
		color: #333;
		cursor: pointer;
		margin-bottom: 0;
	}

	.plot-toggle input[type="checkbox"] {
		margin: 0;
		width: auto;
	}

	.copy-link:hover {
		color: #2563eb;
	}

	.rules-section {
		margin-top: 1rem;
		border-top: 1px solid #e5e5e5;
		padding-top: 0.75rem;
	}

	.rules-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.5rem;
	}

	.rules-header .field-label {
		margin-bottom: 0;
	}

	.add-rule-btn {
		font-size: 0.75rem;
		padding: 0.15rem 0.4rem;
		min-width: auto;
		min-height: auto;
		cursor: pointer;
		background: none;
		border: 1px solid #ccc;
		border-radius: 3px;
	}

	.add-rule-btn:hover {
		background: #f5f5f5;
	}

	.rule-item {
		display: flex;
		align-items: flex-start;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}

	.rule-item input[type="checkbox"] {
		margin-top: 0.35rem;
		width: auto;
	}

	.rule-fields {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.rule-name-input,
	.rule-expr-input {
		width: 100%;
		box-sizing: border-box;
		font-size: 0.8rem;
		padding: 0.2rem 0.3rem;
	}

	.rule-expr-input,
	.expr-input {
		font-family: monospace;
	}

	.rule-delete-btn {
		font-size: 1rem;
		line-height: 1;
		padding: 0.1rem 0.3rem;
		min-width: auto;
		min-height: auto;
		cursor: pointer;
		background: none;
		border: none;
		color: #999;
	}

	.rule-delete-btn:hover {
		color: #dc2626;
	}
</style>
