import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getAllOpenLobbies, getLobbyById, createLobby } from '../db/queries';

const router = Router();

router.get('/', (req, res) => {
  const page   = Math.max(1, parseInt(req.query.page  as string) || 1);
  const limit  = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 9));
  const offset = (page - 1) * limit;
  res.json(getAllOpenLobbies(limit, offset));
});

router.get('/:id', (req, res) => {
  const lobby = getLobbyById(req.params.id);
  if (!lobby) return res.status(404).json({ error: 'Lobby not found' });
  res.json(lobby);
});

router.post('/', (req, res) => {
  const { customGameId, createdBy, password } = req.body as {
    customGameId: string;
    createdBy: string;
    password?: string;
  };

  if (!customGameId || !createdBy) {
    return res.status(400).json({ error: 'customGameId and createdBy are required' });
  }

  const lobby = createLobby({
    id: uuid(),
    customGameId,
    createdBy,
    password: password?.trim() || undefined,
  });

  res.status(201).json(lobby);
});

export default router;
