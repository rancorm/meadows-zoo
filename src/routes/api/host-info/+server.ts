import { json } from '@sveltejs/kit';
import { networkInterfaces } from 'node:os';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const ips: string[] = [];
	for (const ifaces of Object.values(networkInterfaces())) {
		if (!ifaces) continue;
		for (const iface of ifaces) {
			if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address);
		}
	}
	const port = url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80;
	return json({ ips, port, protocol: url.protocol.replace(':', '') });
};
