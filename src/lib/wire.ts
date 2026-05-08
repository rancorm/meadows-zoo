import type { System } from '$lib/models/system';
import type { SimulationState } from '$lib/models/simulation';

export type Role = 'host' | 'viewer';

export type ClientMessage =
	| { type: 'hello'; role: Role }
	| { type: 'system'; system: System }
	| { type: 'state'; state: SimulationState };

export type ServerMessage =
	| { type: 'welcome'; role: Role }
	| { type: 'rejected'; reason: string }
	| { type: 'snapshot'; system: System | null; state: SimulationState | null }
	| { type: 'system'; system: System }
	| { type: 'state'; state: SimulationState }
	| { type: 'viewers'; count: number }
	| { type: 'host-gone' };

export const SOCKET_PATH = '/socket';
