<script lang="ts">
	import { system } from '$lib/stores';

	interface Props {
		onselect?: (id: string) => void;
	}

	let { onselect }: Props = $props();

	let parameters = $derived(Object.values($system.parameters));
</script>

{#if parameters.length > 0}
	<div class="panel">
		<h4>Parameters</h4>
		<ul>
			{#each parameters as param}
				<li>
					<button class="param-row" onclick={() => onselect?.(param.id)}>
						<span class="param-name">{param.label ?? param.name}</span>
						<span class="param-value">{param.value}{param.units ? ` ${param.units}` : ''}</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
{/if}

<style>
	.panel {
		position: absolute;
		bottom: 0.75rem;
		left: 0.75rem;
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

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li + li {
		margin-top: 0.15rem;
	}

	.param-row {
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

	.param-row:hover {
		background: #f0f0f0;
	}

	.param-name {
		color: #333;
	}

	.param-value {
		color: #10b981;
		font-variant-numeric: tabular-nums;
	}
</style>
