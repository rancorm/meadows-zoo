<script lang="ts">
	import { save } from '$lib/stores';

	interface Props {
		mode?: 'select' | 'add-flow';
		onaddstock?: () => void;
		onaddflow?: () => void;
		onaddparameter?: () => void;
		onaddauxiliary?: () => void;
		onaddloop?: () => void;
	}

	let { mode = 'select', onaddstock, onaddflow, onaddparameter, onaddauxiliary, onaddloop }: Props = $props();

	function home() {
		window.location.href = '/';
	}
</script>

<div class="toolbar">
	<button onclick={onaddstock}>Add Stock</button>
	<button class:active={mode === 'add-flow'} onclick={onaddflow}>Add Flow</button>
	<button onclick={onaddparameter}>Add Parameter</button>
	<button onclick={onaddauxiliary}>Add Auxiliary</button>
	<button onclick={onaddloop}>Add Loop</button>
	<button onclick={save}>Save</button>
	<span class="spacer"></span>
	<button onclick={home}>Home</button>
</div>

<style>
	.toolbar {
		display: flex;
		gap: 0.5rem;
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid #ddd;
		background: #fff;
	}

	.toolbar button {
		min-width: auto;
		min-height: auto;
		padding: 0.35rem 0.75rem;
		font-size: 0.9rem;
		cursor: pointer;
	}

	.spacer {
		flex: 1;
	}

	.toolbar button.active {
		background: #2563eb;
		color: #fff;
		border-color: #1d4ed8;
	}
</style>
