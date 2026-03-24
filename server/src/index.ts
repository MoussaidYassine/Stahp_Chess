import { config } from 'dotenv';
import { resolve } from 'path';
// Use process.cwd() so compiled output structure (tsc rootDir/outDir) doesn't affect prod paths.
config({ path: resolve(process.cwd(), '.env') });
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import lobbiesRouter from './routes/lobbies';
import customGamesRouter from './routes/custom-games';
import agentRouter from './routes/agent';
import { handleConnection } from './ws/gameSession';
import { closeExpiredLobbies } from './db/queries';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/lobbies', lobbiesRouter);
app.use('/api/custom-games', customGamesRouter);
app.use('/api/agent', agentRouter);

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', handleConnection);

// Passively close expired lobbies every minute
setInterval(closeExpiredLobbies, 60_000);

// In production, serve the built React app (must come after API routes)
if (process.env.NODE_ENV === 'production') {
  const clientDist = resolve(process.cwd(), 'client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(resolve(clientDist, 'index.html')));
}

const PORT = process.env.PORT ?? 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
