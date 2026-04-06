<script lang="ts">
	interface Props {
		running: boolean;
		time: number;
		tickDelay: number;
		ontoggle?: () => void;
		onreset?: () => void;
		ondelaychange?: (delay: number) => void;
	}

	let { running, time, tickDelay, ontoggle, onreset, ondelaychange }: Props = $props();
</script>

<div class="sim-controls">
	<button class="sim-btn" class:active={running} onclick={ontoggle}>
		{running ? 'Pause' : 'Play'}
	</button>
	<button class="sim-btn" onclick={onreset}>Reset</button>
	<div class="speed-control">
		<label for="tick-delay">Speed</label>
		<input
			id="tick-delay"
			type="range"
			min="50"
			max="2000"
			step="50"
			value={tickDelay}
			oninput={(e) => ondelaychange?.(Number(e.currentTarget.value))}
		/>
		<span class="delay-label">{tickDelay}ms</span>
	</div>
	<span class="time-display">t = {time.toFixed(1)}</span>
</div>

<style>
	.sim-controls {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.35rem 0.75rem;
		border-bottom: 1px solid #ddd;
		background: #fafafa;
		font-size: 0.85rem;
	}

	.sim-btn {
		min-width: auto;
		min-height: auto;
		padding: 0.25rem 0.65rem;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.sim-btn.active {
		background: #16a34a;
		color: #fff;
		border-color: #15803d;
	}

	.speed-control {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.speed-control label {
		color: #555;
		font-size: 0.8rem;
	}

	.speed-control input[type='range'] {
		width: 120px;
	}

	.delay-label {
		color: #888;
		font-size: 0.75rem;
		min-width: 48px;
	}

	.time-display {
		margin-left: auto;
		color: #555;
		font-variant-numeric: tabular-nums;
	}
</style>
