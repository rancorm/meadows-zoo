<script lang="ts">
	interface Props {
		onaddstock?: () => void;
		onaddflow?: () => void;
		onaddparameter?: () => void;
	}

	let { onaddstock, onaddflow, onaddparameter }: Props = $props();
</script>

<div class="toolbar">
	<button onclick={onaddstock}>Add Stock</button>
	<button onclick={onaddflow}>Add Flow</button>
	<button onclick={onaddparameter}>Add Parameter</button>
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
</style>
