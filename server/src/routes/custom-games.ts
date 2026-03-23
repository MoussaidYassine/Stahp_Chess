import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getAllCustomGames, getCustomGameById, createCustomGame } from '../db/queries';
import type { CustomPieceDefinition } from 'chess-powers-shared';

const router = Router();

router.get('/', (req, res) => {
  const page   = Math.max(1, parseInt(req.query.page  as string) || 1);
  const limit  = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 9));
  const offset = (page - 1) * limit;
  res.json(getAllCustomGames(limit, offset));
});

router.get('/:id', (req, res) => {
  const game = getCustomGameById(req.params.id);
  if (!game) return res.status(404).json({ error: 'Custom game not found' });
  res.json(game);
});

router.post('/', (req, res) => {
  const { name, pieces, createdBy } = req.body as {
    name: string;
    pieces: CustomPieceDefinition[];
    createdBy: string;
  };

  if (!name || !createdBy) {
    return res.status(400).json({ error: 'name and createdBy are required' });
  }

  const game = createCustomGame({
    id: uuid(),
    name,
    createdBy,
    pieces: pieces ?? [],
  });

  res.status(201).json(game);
});

export default router;
