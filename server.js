import { handler } from './build/handler.js';
import { hub } from './server/hub.js';
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT) || 3000;
const SOCKET_PATH = '/socket';

const httpServer = createServer(handler);
const wss = new WebSocketServer({ noServer: true });

httpServer.on('upgrade', (req, socket, head) => {
	if (req.url !== SOCKET_PATH) {
		socket.destroy();
		return;
	}
	wss.handleUpgrade(req, socket, head, (ws) => {
		ws.on('message', (data) => hub.handleMessage(ws, data.toString()));
		ws.on('close', () => hub.handleClose(ws));
		ws.on('error', () => hub.handleClose(ws));
	});
});

httpServer.listen(PORT, () => {
	console.log(`meadows-zoo listening on http://0.0.0.0:${PORT}`);
});
