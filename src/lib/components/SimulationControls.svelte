<script lang="ts">
	interface Props {
		running: boolean;
		time: number;
		tickDelay: number;
		dt: number;
		runtime?: number;
		integrator?: 'euler' | 'rk4';
		canStepBack: boolean;
		sharing?: boolean;
		viewerCount?: number;
		ontoggle?: () => void;
		onreset?: () => void;
		onstepback?: () => void;
		onstepforward?: () => void;
		ondelaychange?: (delay: number) => void;
		ondtchange?: (dt: number) => void;
		onruntimechange?: (runtime: number | undefined) => void;
		onintegratorchange?: (integrator: 'euler' | 'rk4') => void;
		onsharingtoggle?: () => void;
	}

	let { running, time, tickDelay, dt, runtime, integrator = 'euler', canStepBack, sharing = false, viewerCount = 0, ontoggle, onreset, onstepback, onstepforward, ondelaychange, ondtchange, onruntimechange, onintegratorchange, onsharingtoggle }: Props = $props();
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
	<div class="num-control">
		<label for="sim-dt">dt</label>
		<input
			id="sim-dt"
			type="number"
			min="0"
			step="any"
			value={dt}
			disabled={running}
			onchange={(e) => {
				const v = Number(e.currentTarget.value);
				if (Number.isFinite(v) && v > 0) ondtchange?.(v);
			}}
		/>
	</div>
	<div class="num-control">
		<label for="sim-runtime">runtime</label>
		<input
			id="sim-runtime"
			type="number"
			min="0"
			step="any"
			placeholder="∞"
			value={runtime ?? ''}
			disabled={running}
			onchange={(e) => {
				const raw = e.currentTarget.value;
				if (raw === '') { onruntimechange?.(undefined); return; }
				const v = Number(raw);
				if (Number.isFinite(v) && v > 0) onruntimechange?.(v);
			}}
		/>
	</div>
	<div class="num-control">
		<label for="sim-integrator">solver</label>
		<select
			id="sim-integrator"
			value={integrator}
			disabled={running}
			onchange={(e) => onintegratorchange?.(e.currentTarget.value as 'euler' | 'rk4')}
			title="Euler is simpler; RK4 is a more accurate fourth-order method"
		>
			<option value="euler">Euler</option>
			<option value="rk4">RK4</option>
		</select>
	</div>
	<button class="sim-btn share-btn" class:sharing onclick={onsharingtoggle} title={sharing ? 'Stop sharing' : 'Share to LAN'}>
		{sharing ? `Sharing · ${viewerCount}` : 'Share to LAN'}
	</button>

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

	.num-control {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.num-control label {
		color: #555;
		font-size: 0.8rem;
	}

	.num-control input[type='number'] {
		width: 64px;
		padding: 0.15rem 0.3rem;
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
	}

	.num-control select {
		padding: 0.15rem 0.3rem;
		font-size: 0.8rem;
	}

	.share-btn.sharing {
		background: #16a34a;
		color: #fff;
		border-color: #15803d;
	}

</style>
