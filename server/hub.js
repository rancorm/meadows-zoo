/**
 * Single global room. First client to claim host wins; subsequent host
 * attempts are rejected. Viewers receive the latest snapshot on connect
 * and live relays thereafter.
 *
 * Plain JS so it can be imported by both the Vite dev plugin and the
 * production server.js without a TypeScript build step.
 */
class Hub {
	constructor() {
		/** @type {import('ws').WebSocket | null} */
		this.host = null;
		/** @type {Set<import('ws').WebSocket>} */
		this.viewers = new Set();
		/** @type {unknown} */
		this.latestSystem = null;
		/** @type {unknown} */
		this.latestState = null;
	}

	/**
	 * @param {import('ws').WebSocket} ws
	 * @param {unknown} msg
	 */
	send(ws, msg) {
		if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
	}

	/** @param {unknown} msg */
	broadcastToViewers(msg) {
		const payload = JSON.stringify(msg);
		for (const v of this.viewers) {
			if (v.readyState === v.OPEN) v.send(payload);
		}
	}

	notifyHostViewerCount() {
		if (this.host) this.send(this.host, { type: 'viewers', count: this.viewers.size });
	}

	/**
	 * @param {import('ws').WebSocket} ws
	 * @param {string} raw
	 */
	handleMessage(ws, raw) {
		/** @type {any} */
		let msg;
		try {
			msg = JSON.parse(raw);
		} catch {
			return;
		}
		if (!msg || typeof msg !== 'object') return;

		switch (msg.type) {
			case 'hello':
				if (msg.role === 'host') {
					if (this.host && this.host !== ws) {
						this.send(ws, { type: 'rejected', reason: 'host already connected' });
						return;
					}
					this.host = ws;
					this.send(ws, { type: 'welcome', role: 'host' });
					this.notifyHostViewerCount();
				} else {
					this.viewers.add(ws);
					this.send(ws, { type: 'welcome', role: 'viewer' });
					this.send(ws, {
						type: 'snapshot',
						system: this.latestSystem,
						state: this.latestState,
					});
					this.notifyHostViewerCount();
				}
				return;

			case 'system':
				if (ws !== this.host) return;
				this.latestSystem = msg.system;
				this.broadcastToViewers({ type: 'system', system: msg.system });
				return;

			case 'state':
				if (ws !== this.host) return;
				this.latestState = msg.state;
				this.broadcastToViewers({ type: 'state', state: msg.state });
				return;
		}
	}

	/** @param {import('ws').WebSocket} ws */
	handleClose(ws) {
		if (ws === this.host) {
			this.host = null;
			this.latestState = null;
			this.broadcastToViewers({ type: 'host-gone' });
			return;
		}
		if (this.viewers.delete(ws)) {
			this.notifyHostViewerCount();
		}
	}
}

export const hub = new Hub();
