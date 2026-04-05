<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="error-page">
	<svg class="broken-system" viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg">
		<!-- Stock with crack -->
		<rect x="30" y="20" width="80" height="60" fill="none" stroke="#333" stroke-width="3"/>
		<line x1="55" y1="20" x2="65" y2="45" stroke="#333" stroke-width="2.5" stroke-linecap="round"/>
		<line x1="65" y1="45" x2="58" y2="55" stroke="#333" stroke-width="2.5" stroke-linecap="round"/>
		<line x1="58" y1="55" x2="68" y2="80" stroke="#333" stroke-width="2.5" stroke-linecap="round"/>
		<!-- Drips leaking out bottom -->
		<circle cx="60" cy="90" r="2" fill="#333"/>
		<circle cx="55" cy="100" r="1.5" fill="#555"/>
		<circle cx="63" cy="108" r="1" fill="#777"/>
		<!-- Broken flow arrow -->
		<line x1="110" y1="50" x2="145" y2="50" stroke="#333" stroke-width="3" stroke-linecap="round"/>
		<line x1="150" y1="47" x2="170" y2="65" stroke="#555" stroke-width="3" stroke-linecap="round"/>
		<!-- Disconnected parameter -->
		<circle cx="170" cy="110" r="7" fill="none" stroke="#555" stroke-width="2"/>
		<line x1="170" y1="100" x2="170" y2="80" stroke="#555" stroke-width="1.5" stroke-dasharray="4 4"/>
	</svg>
	<h1>{page.status}</h1>
	<p>{page.error?.message}</p>
	<a href="/">Back to Meadows Zoo</a>
</div>

<style>
	.error-page {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100vh;
		text-align: center;
	}

	.broken-system {
		width: 400px;
		height: 280px;
		margin-bottom: 1rem;
	}

	h1 {
		font-size: 3rem;
		margin: 0 0 0.5rem;
		color: #333;
	}

	p {
		font-size: 1.2rem;
		color: #555;
		margin: 0 0 1.5rem;
	}

	a {
		color: #333;
		font-size: 1rem;
	}
</style>
