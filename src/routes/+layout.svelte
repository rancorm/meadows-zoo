<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let pageTitle = $derived(page.data.title ? `${data.name} - ${page.data.title}` : data.name);
</script>

<svelte:head>
	<title>{pageTitle}</title>

	<link rel="icon" href={favicon} />
	<link rel="stylesheet" href="/mz.css" />
</svelte:head>

{@render children()}
