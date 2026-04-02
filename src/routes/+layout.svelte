<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let pageTitle = data.name;
</script>

<svelte:head>
	<title>{pageTitle}</title>

	<link rel="icon" href={favicon} />
	<link rel="stylesheet" href="/mz.css" />
</svelte:head>

{@render children()}
