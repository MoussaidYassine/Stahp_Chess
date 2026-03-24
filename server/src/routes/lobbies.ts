import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import type { TimeControl } from 'chess-powers-shared';
import { getAllOpenLobbies, getLobbyById, createLobby } from '../db/queries';
import { TIME_CONTROL_PRESETS, DEFAULT_TIME_CONTROL } from '../timeControls';

const router = Router();
const TIME_CONTROL_BY_KEY = new Map(
  TIME_CONTROL_PRESETS.map((preset) => [preset.key, preset])
);

function normalizeTimeControl(input: unknown): TimeControl | null {
  if (!input || typeof input !== 'object') return null;
  const value = input as Record<string, unknown>;
  const category = value.category;
  const initialMinutes = value.initialMinutes;
  const incrementSeconds = value.incrementSeconds;
  if (
    typeof category !== 'string' ||
    typeof initialMinutes !== 'number' ||
    typeof incrementSeconds !== 'number'
  ) {
    return null;
  }
  const matched = TIME_CONTROL_PRESETS.find(
    (preset) =>
      preset.category === category &&
      preset.initialMinutes === initialMinutes &&
      preset.incrementSeconds === incrementSeconds
  );
  if (!matched) return null;
  return {
    category: matched.category,
    initialMinutes: matched.initialMinutes,
    incrementSeconds: matched.incrementSeconds,
  };
}

router.get('/', (req, res) => {
  const page   = Math.max(1, parseInt(req.query.page  as string) || 1);
  const limit  = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 9));
  const offset = (page - 1) * limit;
  res.json(getAllOpenLobbies(limit, offset));
});

router.get('/time-controls/presets', (_req, res) => {
  res.json({
    items: TIME_CONTROL_PRESETS,
    default: DEFAULT_TIME_CONTROL,
  });
});

router.get('/:id', (req, res) => {
  const lobby = getLobbyById(req.params.id);
  if (!lobby) return res.status(404).json({ error: 'Lobby not found' });
  res.json(lobby);
});

router.post('/', (req, res) => {
  const { customGameId, createdBy, password, timeControlKey, timeControl } = req.body as {
    customGameId: string;
    createdBy: string;
    password?: string;
    timeControlKey?: string;
    timeControl?: TimeControl;
  };

  if (!customGameId || !createdBy) {
    return res.status(400).json({ error: 'customGameId and createdBy are required' });
  }

  let selectedTimeControl: TimeControl = DEFAULT_TIME_CONTROL;
  if (typeof timeControlKey === 'string') {
    const preset = TIME_CONTROL_BY_KEY.get(timeControlKey);
    if (!preset) {
      return res.status(400).json({ error: 'Invalid timeControlKey. Use a supported preset.' });
    }
    selectedTimeControl = {
      category: preset.category,
      initialMinutes: preset.initialMinutes,
      incrementSeconds: preset.incrementSeconds,
    };
  } else if (timeControl !== undefined) {
    const normalized = normalizeTimeControl(timeControl);
    if (!normalized) {
      return res.status(400).json({ error: 'Invalid timeControl. Use a supported preset value.' });
    }
    selectedTimeControl = normalized;
  }

  const lobby = createLobby({
    id: uuid(),
    customGameId,
    createdBy,
    password: password?.trim() || undefined,
    timeControl: selectedTimeControl,
  });

  res.status(201).json(lobby);
});

export default router;
