<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="mz-content">
	<h1>{page.status}</h1>
	<p>{page.error?.message}</p>
	<a href="/">Back to Meadows Zoo</a>
</div>
