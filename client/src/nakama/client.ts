import { Client, type Session, type Socket } from '@heroiclabs/nakama-js';

const NAKAMA_HOST = import.meta.env.VITE_NAKAMA_HOST || '127.0.0.1';
const NAKAMA_PORT = import.meta.env.VITE_NAKAMA_PORT || '7350';
const NAKAMA_KEY = import.meta.env.VITE_NAKAMA_KEY || 'defaultkey';
const USE_SSL = import.meta.env.VITE_NAKAMA_SSL === 'true';

export const client = new Client(NAKAMA_KEY, NAKAMA_HOST, NAKAMA_PORT, USE_SSL);

let currentSession: Session | null = null;
let currentSocket: Socket | null = null;

export async function authenticate(username?: string): Promise<Session> {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem('deviceId', deviceId);
  }
  // Create: true to auto-create account
  currentSession = await client.authenticateDevice(deviceId, true, username || undefined);
  return currentSession;
}

export async function getSocket(): Promise<Socket> {
  if (!currentSession) throw new Error('Not authenticated');
  if (currentSocket) return currentSocket;
  currentSocket = client.createSocket(USE_SSL, false);
  await currentSocket.connect(currentSession, true);
  return currentSocket;
}

export function getSession(): Session | null {
  return currentSession;
}

export function disconnectSocket(): void {
  if (currentSocket) {
    currentSocket.disconnect(false);
    currentSocket = null;
  }
}
