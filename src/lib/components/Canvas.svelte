<script lang="ts">
	import { onMount } from 'svelte';
	import cytoscape from 'cytoscape';
	import type { Core } from 'cytoscape';
	import valveIcon from '$lib/assets/valve.svg';
	import valveSelectedIcon from '$lib/assets/valve-selected.svg';

	let container: HTMLDivElement;
	let cy: Core | undefined = $state(undefined);

	interface Props {
		onready?: (cy: Core) => void;
	}

	let { onready }: Props = $props();

	onMount(() => {
		cy = cytoscape({
			container,
			elements: [],
			style: [
				{
					selector: 'node',
					style: {
						'background-color': '#fff',
						'border-width': 2,
						'border-color': '#000',
						'label': 'data(label)',
						'shape': 'rectangle',
						'text-valign': 'center',
						'text-halign': 'center',
						'color': '#000',
						'font-size': '14px',
						'width': 120,
						'height': 50,
						'text-wrap': 'wrap',
						'text-max-width': '100px',
					},
				},
				{
					selector: 'node:selected',
					style: {
						'border-width': 3,
						'border-color': '#dc2626',
					},
				},
				{
					selector: 'node[type="parameter"]',
					style: {
						'background-color': '#fff',
						'border-width': 2,
						'border-color': '#555',
						'shape': 'ellipse',
						'width': 20,
						'height': 20,
						'font-size': '12px',
						'text-halign': 'right',
						'text-valign': 'center',
						'text-margin-x': 6,
						'text-max-width': '80px',
						'color': '#333',
						'text-events': 'yes',
					},
				},
				{
					selector: 'node[type="parameter"]:selected',
					style: {
						'border-width': 3,
						'border-color': '#dc2626',
					},
				},
				{
					selector: 'node[type="auxiliary"]',
					style: {
						'background-color': '#fff',
						'border-width': 2,
						'border-color': '#8b5cf6',
						'shape': 'ellipse',
						'width': 30,
						'height': 30,
						'font-size': '12px',
						'text-halign': 'right',
						'text-valign': 'center',
						'text-margin-x': 6,
						'text-max-width': '80px',
						'color': '#333',
						'text-events': 'yes',
					},
				},
				{
					selector: 'node[type="auxiliary"]:selected',
					style: {
						'border-width': 3,
						'border-color': '#dc2626',
					},
				},
				{
					selector: 'node[type="loop"]',
					style: {
						'shape': 'ellipse',
						'width': 40,
						'height': 40,
						'border-width': 2,
						'label': 'data(label)',
						'font-size': '16px',
						'font-weight': 'bold',
						'text-valign': 'center',
						'text-halign': 'center',
						'text-max-width': '36px',
					},
				},
				{
					selector: 'node[type="loop"][loopType="reinforcing"]',
					style: {
						'background-color': '#2563eb',
						'background-opacity': 0.15,
						'border-color': '#2563eb',
						'color': '#2563eb',
					},
				},
				{
					selector: 'node[type="loop"][loopType="balancing"]',
					style: {
						'background-color': '#dc2626',
						'background-opacity': 0.15,
						'border-color': '#dc2626',
						'color': '#dc2626',
					},
				},
				{
					selector: 'node[type="loop"]:selected',
					style: {
						'border-width': 3,
						'border-color': '#dc2626',
					},
				},
				{
					selector: 'node[type="cloud"]',
					style: {
						'shape': 'rectangle',
						'background-opacity': 0,
						'background-image': `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 56"><path d="M16,44 C4,44 -2,36 4,26 C-2,18 4,8 16,12 C20,2 32,-2 40,6 C46,0 58,2 60,12 C70,6 80,16 74,26 C82,36 74,44 60,44 Z" fill="white" stroke="black" stroke-width="2.5" stroke-linejoin="round"/></svg>')}`,
						'background-fit': 'contain',
						'border-width': 0,
						'width': 150,
						'height': 106,
						'label': 'data(label)',
						'text-valign': 'bottom',
						'text-halign': 'center',
						'font-size': '14px',
						'text-margin-y': -30,
						'text-max-width': '80px',
						'color': '#333',
					},
				},
				{
					selector: 'node[type="cloud"]:selected',
					style: {
						'background-image': `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 56"><path d="M16,44 C4,44 -2,36 4,26 C-2,18 4,8 16,12 C20,2 32,-2 40,6 C46,0 58,2 60,12 C70,6 80,16 74,26 C82,36 74,44 60,44 Z" fill="white" stroke="#dc2626" stroke-width="2.5" stroke-linejoin="round"/></svg>')}`,
					},
				},
				{
					selector: 'node.flow-source',
					style: {
						'border-width': 3,
						'border-color': '#f59e0b',
						'border-style': 'dashed',
					},
				},
				{
					selector: 'node[type="valve"]',
					style: {
						'shape': 'rectangle',
						'background-opacity': 0,
						'background-image': valveIcon,
						'background-fit': 'contain',
						'border-width': 0,
						'width': 75,
						'height': 71,
						'font-size': '14px',
						'text-valign': 'bottom',
						'text-margin-y': -12,
						'text-max-width': '80px',
						'color': '#333',
					},
				},
				{
					selector: 'node[type="valve"]:selected',
					style: {
						'background-image': valveSelectedIcon,
					},
				},
				{
					selector: 'edge',
					style: {
						'width': 2,
						'line-color': '#666',
						'target-arrow-color': '#666',
						'target-arrow-shape': 'triangle',
						'curve-style': 'bezier',
						'label': 'data(label)',
						'font-size': '12px',
						'text-rotation': 'autorotate',
					},
				},
				{
					selector: 'edge[type="pipe"]',
					style: {
						'width': 3,
						'line-color': '#000',
						'target-arrow-color': '#000',
						'target-arrow-shape': 'none',
						'curve-style': 'straight',
						'label': '',
					},
				},
				{
					selector: 'edge[type="pipe-out"]',
					style: {
						'width': 3,
						'line-color': '#000',
						'target-arrow-color': '#000',
						'target-arrow-shape': 'triangle',
						'arrow-scale': 2.5,
						'curve-style': 'straight',
						'label': '',
					},
				},
				{
					selector: 'edge[type="influence"][targetType="valve"]',
					style: {
						'line-style': 'dashed',
						'line-color': '#9ca3af',
						'target-arrow-color': '#9ca3af',
						'target-arrow-shape': 'vee',
						'width': 1.5,
						'curve-style': 'unbundled-bezier',
						'control-point-distances': [160],
						'control-point-weights': [0.5],
						'label': '',
					},
				},
				{
					selector: 'edge[type="influence"][targetType="valve"][sourceType="parameter"]',
					style: {
						'control-point-distances': [20],
					},
				},
				{
					selector: 'edge[type="influence"][targetType="auxiliary"]',
					style: {
						'line-style': 'dashed',
						'line-color': '#9ca3af',
						'target-arrow-color': '#9ca3af',
						'target-arrow-shape': 'vee',
						'width': 1.5,
						'curve-style': 'unbundled-bezier',
						'control-point-distances': [20],
						'control-point-weights': [0.5],
						'label': '',
					},
				},
				{
					selector: 'edge:selected, edge.highlighted',
					style: {
						'width': 3,
						'line-color': '#dc2626',
						'target-arrow-color': '#dc2626',
					},
				},
			],
			layout: { name: 'preset' },
		});

		onready?.(cy);

		return () => {
			cy?.destroy();
		};
	});
</script>

<div class="canvas" bind:this={container}></div>

<style>
	.canvas {
		flex: 1;
		min-height: 0;
		background: #e5e7eb;
	}
</style>
