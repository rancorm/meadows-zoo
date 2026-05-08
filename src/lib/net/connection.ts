import type { ClientMessage, ServerMessage } from '$lib/wire';
import { SOCKET_PATH } from '$lib/wire';

export type ConnectionStatus = 'connecting' | 'open' | 'closed';

export interface ConnectionOptions {
	role: 'host' | 'viewer';
	onMessage: (msg: ServerMessage) => void;
	onStatus?: (status: ConnectionStatus) => void;
	autoReconnect?: boolean;
}

export class HubConnection {
	private ws: WebSocket | null = null;
	private opts: ConnectionOptions;
	private closed = false;
	private retryDelay = 500;

	constructor(opts: ConnectionOptions) {
		this.opts = opts;
		this.connect();
	}

	private url(): string {
		const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
		return `${proto}//${location.host}${SOCKET_PATH}`;
	}

	private connect() {
		if (this.closed) return;
		this.opts.onStatus?.('connecting');
		const ws = new WebSocket(this.url());
		this.ws = ws;
		ws.addEventListener('open', () => {
			this.retryDelay = 500;
			this.opts.onStatus?.('open');
			ws.send(JSON.stringify({ type: 'hello', role: this.opts.role }));
		});
		ws.addEventListener('message', (ev) => {
			try {
				const msg = JSON.parse(ev.data) as ServerMessage;
				this.opts.onMessage(msg);
			} catch {
				// drop malformed
			}
		});
		ws.addEventListener('close', () => {
			this.opts.onStatus?.('closed');
			if (this.closed || this.opts.autoReconnect === false) return;
			setTimeout(() => this.connect(), this.retryDelay);
			this.retryDelay = Math.min(this.retryDelay * 2, 8000);
		});
		ws.addEventListener('error', () => {
			ws.close();
		});
	}

	send(msg: ClientMessage) {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(msg));
		}
	}

	close() {
		this.closed = true;
		this.ws?.close();
	}
}
