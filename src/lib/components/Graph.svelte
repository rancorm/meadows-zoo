<script lang="ts">
	interface Series {
		id: string;
		name: string;
		color: string;
		values: number[];
	}

	interface Props {
		series: Series[];
		times: number[];
		onclose?: () => void;
	}

	let { series, times, onclose }: Props = $props();

	const width = 520;
	const height = 220;
	const padding = { top: 12, right: 12, bottom: 28, left: 52 };
	const chartWidth = width - padding.left - padding.right;
	const chartHeight = height - padding.top - padding.bottom;

	let bounds = $derived.by(() => {
		if (series.length === 0 || times.length === 0) {
			return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
		}
		const allValues = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
		if (allValues.length === 0) {
			return { minX: times[0] ?? 0, maxX: times[times.length - 1] ?? 1, minY: 0, maxY: 1 };
		}
		let minY = Math.min(...allValues);
		let maxY = Math.max(...allValues);
		if (minY > 0) minY = 0;
		if (maxY === minY) maxY = minY + 1;
		const minX = times[0] ?? 0;
		const maxX = times[times.length - 1] ?? minX + 1;
		return { minX, maxX: maxX === minX ? minX + 1 : maxX, minY, maxY };
	});

	function xScale(t: number): number {
		const { minX, maxX } = bounds;
		return padding.left + ((t - minX) / (maxX - minX)) * chartWidth;
	}

	function yScale(v: number): number {
		const { minY, maxY } = bounds;
		return padding.top + chartHeight - ((v - minY) / (maxY - minY)) * chartHeight;
	}

	function pathD(values: number[]): string {
		return values
			.map((v, i) => {
				if (!Number.isFinite(v)) return '';
				return `${i === 0 ? 'M' : 'L'}${xScale(times[i] ?? 0).toFixed(1)},${yScale(v).toFixed(1)}`;
			})
			.filter(Boolean)
			.join(' ');
	}

	function formatTick(v: number): string {
		if (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0)) return v.toExponential(1);
		return v.toFixed(2);
	}
</script>

<div class="graph-panel">
	<div class="graph-header">
		<span class="title">Graph</span>
		{#if onclose}
			<button class="close-btn" onclick={onclose} title="Close">&times;</button>
		{/if}
	</div>
	<svg {width} {height} viewBox="0 0 {width} {height}">
		<!-- axes -->
		<line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="#ccc" />
		<line
			x1={padding.left}
			y1={height - padding.bottom}
			x2={width - padding.right}
			y2={height - padding.bottom}
			stroke="#ccc"
		/>
		<!-- y-axis labels -->
		<text x={padding.left - 6} y={padding.top + 4} text-anchor="end" font-size="10" fill="#666">
			{formatTick(bounds.maxY)}
		</text>
		<text
			x={padding.left - 6}
			y={height - padding.bottom + 3}
			text-anchor="end"
			font-size="10"
			fill="#666"
		>
			{formatTick(bounds.minY)}
		</text>
		<!-- x-axis labels -->
		<text x={padding.left} y={height - padding.bottom + 16} font-size="10" fill="#666">
			t={bounds.minX}
		</text>
		<text
			x={width - padding.right}
			y={height - padding.bottom + 16}
			text-anchor="end"
			font-size="10"
			fill="#666"
		>
			t={bounds.maxX}
		</text>
		<!-- series paths -->
		{#each series as s (s.id)}
			<path d={pathD(s.values)} stroke={s.color} stroke-width="1.5" fill="none" />
		{/each}
	</svg>
	{#if series.length > 0}
		<div class="legend">
			{#each series as s (s.id)}
				<span class="legend-item">
					<span class="swatch" style="background: {s.color}"></span>
					{s.name}
				</span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.graph-panel {
		position: absolute;
		top: 0.75rem;
		left: 0.75rem;
		background: rgba(255, 255, 255, 0.95);
		border: 1px solid #ddd;
		border-radius: 6px;
		padding: 0.5rem;
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
	}

	.graph-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.25rem;
	}

	.title {
		font-size: 0.75rem;
		color: #888;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.close-btn {
		all: unset;
		cursor: pointer;
		color: #999;
		font-size: 1.1rem;
		padding: 0 0.4rem;
		line-height: 1;
	}

	.close-btn:hover {
		color: #333;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.3rem;
		font-size: 0.75rem;
		color: #333;
	}

	.legend-item {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}

	.swatch {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 2px;
	}
</style>
