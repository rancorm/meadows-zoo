import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { playwright } from '@vitest/browser-playwright';
import { sveltekit } from '@sveltejs/kit/vite';
import { WebSocketServer } from 'ws';
import { SOCKET_PATH } from './src/lib/wire';

function socketPlugin(): Plugin {
	return {
		name: 'meadows-zoo-ws',
		async configureServer(server) {
			const { hub } = await import('./server/hub.js');
			const wss = new WebSocketServer({ noServer: true });
			server.httpServer?.on('upgrade', (req, socket, head) => {
				if (req.url !== SOCKET_PATH) return;
				wss.handleUpgrade(req, socket, head, (ws) => {
					ws.on('message', (data) => hub.handleMessage(ws, data.toString()));
					ws.on('close', () => hub.handleClose(ws));
					ws.on('error', () => hub.handleClose(ws));
				});
			});
		},
	};
}

export default defineConfig({
	server: {
		allowedHosts: ['meadowszoo.ca'],
	},
	plugins: [sveltekit(), socketPlugin()],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
