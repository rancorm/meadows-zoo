<script lang="ts">
	interface Props {
		running: boolean;
		time: number;
		tickDelay: number;
		canStepBack: boolean;
		ontoggle?: () => void;
		onreset?: () => void;
		onstepback?: () => void;
		onstepforward?: () => void;
		ondelaychange?: (delay: number) => void;
	}

	let { running, time, tickDelay, canStepBack, ontoggle, onreset, onstepback, onstepforward, ondelaychange }: Props = $props();
</script>

<div class="sim-controls">
	<label class="toggle">
		<input type="checkbox" checked={running} onchange={ontoggle} />
		<span class="track"></span>
		<span class="toggle-label">{running ? 'Running' : 'Paused'}</span>
	</label>
	<button class="sim-btn" onclick={onstepback} disabled={running || !canStepBack} title="Step back">&larr;</button>
	<button class="sim-btn" onclick={onstepforward} disabled={running} title="Step forward">&rarr;</button>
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

	.toggle {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		cursor: pointer;
	}

	.toggle input {
		position: absolute;
		opacity: 0;
		width: 0;
		height: 0;
	}

	.track {
		position: relative;
		width: 36px;
		height: 20px;
		background: #d1d5db;
		border-radius: 10px;
		transition: background 0.2s;
	}

	.track::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 16px;
		height: 16px;
		background: #fff;
		border-radius: 50%;
		transition: transform 0.2s;
	}

	.toggle input:checked + .track {
		background: #16a34a;
	}

	.toggle input:checked + .track::after {
		transform: translateX(16px);
	}

	.toggle-label {
		font-size: 0.8rem;
		color: #555;
		min-width: 48px;
	}

	.sim-btn {
		min-width: auto;
		min-height: auto;
		padding: 0.25rem 0.65rem;
		font-size: 0.85rem;
		cursor: pointer;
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
