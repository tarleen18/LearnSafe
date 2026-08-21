import { WebSocketServer } from 'ws';
import { readDb, writeDb } from './storage';

interface WebSocketMessage {
  type: 'join' | 'message' | 'leave';
  room: string;
  sender: string;
  text?: string;
  timestamp: string;
}

interface Client {
  id: string;
  ws: any;
  room: string;
  sender: string;
}

const clients: Map<string, Client> = new Map();

export function startWebSocketServer(port: number = 3001) {
  const wss = new WebSocketServer({ port });

  console.log(`WebSocket server running on ws://localhost:${port}`);

  wss.on('connection', (ws) => {
    const clientId = `client-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    console.log(`Client connected: ${clientId}`);

    ws.on('message', async (data: string) => {
      try {
        const message: WebSocketMessage = JSON.parse(data);

        if (message.type === 'join') {
          const client: Client = {
            id: clientId,
            ws,
            room: message.room,
            sender: message.sender,
          };
          clients.set(clientId, client);

          broadcast({
            type: 'join',
            room: message.room,
            sender: message.sender,
            text: `${message.sender} joined the session`,
            timestamp: new Date().toISOString(),
          });
        }

        if (message.type === 'message') {
          const db = await readDb();
          const newMessage = {
            id: `m-${Date.now()}`,
            sender: message.sender,
            text: message.text || '',
            mine: false,
            room: message.room,
            createdAt: new Date().toISOString(),
          };

          const updated = {
            ...db,
            chatMessages: [...db.chatMessages, newMessage],
          };

          await writeDb(updated);

          broadcast({
            type: 'message',
            room: message.room,
            sender: message.sender,
            text: message.text,
            timestamp: new Date().toISOString(),
          });
        }

        if (message.type === 'leave') {
          clients.delete(clientId);
          broadcast({
            type: 'leave',
            room: message.room,
            sender: message.sender,
            text: `${message.sender} left the session`,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(clientId);
      console.log(`Client disconnected: ${clientId}`);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for ${clientId}:`, error);
    });
  });

  return wss;
}

function broadcast(message: WebSocketMessage) {
  const payload = JSON.stringify(message);
  for (const [, client] of clients) {
    if (client.room === message.room && client.ws.readyState === 1) {
      try {
        client.ws.send(payload);
      } catch (error) {
        console.error('Broadcast error:', error);
      }
    }
  }
}
