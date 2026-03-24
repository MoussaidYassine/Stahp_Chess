 
import { useParams, useNavigate } from 'react-router-dom';
import type { CustomGame, Lobby } from 'chess-powers-shared';
import PieceMovePreview from '../components/PieceMovePreview';
import { timeRemaining } from '../utils/time';
import { getStoredName, setStoredName } from '../utils/playerName';
import { useEffect, useState } from 'react';

export default function CustomGameDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [game, setGame] = useState<CustomGame | null>(null);
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [playerName, setPlayerName] = useState(getStoredName);
  const [lockLobby, setLockLobby] = useState(false);
  const [lobbyPassword, setLobbyPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [tick, setTick] = useState(0);
  const [expandedCode, setExpandedCode] = useState<Set<number>>(new Set());
  const [presets, setPresets] = useState<{ key: string; category: string; initialMinutes: number; incrementSeconds: number }[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('3+0');

  useEffect(() => {
    fetch(`/api/custom-games/${id}`)
      .then(r => r.json())
      .then((data: CustomGame) => setGame(data));

    fetch('/api/lobbies')
      .then(r => r.json())
      .then((data: Lobby[]) => setLobbies(data.filter(l => l.customGameId === id)));

    fetch('/api/lobbies/time-controls/presets')
      .then(r => r.json())
      .then((data: { items: { key: string; category: string; initialMinutes: number; incrementSeconds: number }[]; default: { initialMinutes: number; incrementSeconds: number } }) => {
        setPresets(data.items);
        const def = data.items.find(p => p.initialMinutes === data.default.initialMinutes && p.incrementSeconds === data.default.incrementSeconds);
        if (def) setSelectedKey(def.key);
      })
      .catch(() => {
        setPresets([]);
        setSelectedKey('3+0');
      });
  }, [id]);

  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleCreateLobby() {
    if (!playerName.trim() || !game || creating) return;
    if (lockLobby && !lobbyPassword.trim()) return;
    setCreating(true);
    setStoredName(playerName);
    try {
      const body: Record<string, string> = { customGameId: game.id, createdBy: playerName, timeControlKey: selectedKey };
      if (lockLobby && lobbyPassword.trim()) body.password = lobbyPassword.trim();
      const res = await fetch('/api/lobbies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const lobby = await res.json() as Lobby;
      navigate(`/lobbies/${lobby.id}?name=${encodeURIComponent(playerName)}`);
    } finally {
      setCreating(false);
    }
  }

  function toggleCode(i: number) {
    setExpandedCode(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  }

  if (!game) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, color: 'var(--text-muted)' }}>
        Loading...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 24px' }}>
      <button className="btn-ghost" style={{ marginBottom: 24, padding: '6px 12px', fontSize: 13 }} onClick={() => navigate('/')}>
        ← Back
      </button>

      {/* Header */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{game.name}</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Created by {game.createdBy} &middot; {new Date(game.createdAt).toLocaleDateString()}
        </p>
      </div>

      {/* Custom Pieces */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: 'var(--text)' }}>
          Custom Pieces ({game.pieces.length})
        </h2>
        {game.pieces.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Standard chess rules — no custom pieces.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {game.pieces.map((piece, i) => (
              <div key={i} style={{
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 16,
              }}>
                <div className="piece-detail-row" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                  <PieceMovePreview code={piece.code} baseType={piece.baseType} name={piece.name} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>{piece.name}</span>
                      <span className="badge badge-grey" style={{ fontSize: 11 }}>
                        {piece.appliesTo === 'both' ? 'both colors' : piece.appliesTo}
                      </span>
                      <span className="badge badge-grey" style={{ fontSize: 11 }}>{piece.baseType}</span>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 10 }}>{piece.summary}</p>
                    <button
                      className="btn-ghost"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                      onClick={() => toggleCode(i)}
                    >
                      {expandedCode.has(i) ? '▲ Hide code' : '▼ View code'}
                    </button>
                  </div>
                </div>
                {expandedCode.has(i) && (
                  <pre style={{
                    marginTop: 12,
                    padding: '12px 14px',
                    background: '#1a1a1a',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    fontSize: 12,
                    color: '#e8e6e3',
                    overflowX: 'auto',
                    lineHeight: 1.6,
                    whiteSpace: 'pre',
                  }}>
                    <code>{piece.code}</code>
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Open Lobbies */}
      {lobbies.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: 'var(--text)' }}>Open Lobbies</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {lobbies.map(lobby => (
              <div key={lobby.id} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '10px 14px',
              }}>
                <div>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                    {lobby.createdBy}
                    {lobby.isLocked && <span style={{ marginLeft: 6, fontSize: 12 }}>🔒</span>}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 10 }}>
                    {tick >= 0 && timeRemaining(lobby.expiresAt)} remaining
                  </span>
                </div>
                <button
                  className="btn-primary"
                  style={{ fontSize: 13, padding: '5px 14px' }}
                  onClick={() => navigate(`/lobbies/${lobby.id}`)}
                >
                  Join
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Lobby */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: 'var(--text)' }}>Create a Lobby</h2>
        <div className="lobby-create-row" style={{ display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: '1 1 240px' }}
            type="text"
            placeholder="Your name"
            value={playerName}
            onChange={e => setPlayerName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreateLobby()}
          />
          <select
            className="input"
            style={{ flex: '0 0 180px' }}
            value={selectedKey}
            onChange={e => setSelectedKey(e.target.value)}
            aria-label="Time control"
          >
            {presets.length > 0 ? presets.map(p => (
              <option key={p.key} value={p.key}>
                {p.category} — {p.initialMinutes}+{p.incrementSeconds}
              </option>
            )) : (
              <>
                <option value="1+0">bullet — 1+0</option>
                <option value="3+0">blitz — 3+0</option>
                <option value="5+0">blitz — 5+0</option>
                <option value="10+0">rapid — 10+0</option>
                <option value="30+0">classical — 30+0</option>
              </>
            )}
          </select>
          <button
            className="btn-primary"
            style={{ background: 'var(--success, #2ecc71)', minWidth: 140 }}
            onClick={handleCreateLobby}
            disabled={!playerName.trim() || creating || (lockLobby && !lobbyPassword.trim())}
          >
            {creating ? 'Creating...' : 'Create Lobby'}
          </button>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer', userSelect: 'none' }}>
          <input
            type="checkbox"
            checked={lockLobby}
            onChange={e => { setLockLobby(e.target.checked); if (!e.target.checked) setLobbyPassword(''); }}
          />
          🔒 Password-protect this lobby
        </label>
        {lockLobby && (
          <input
            className="input"
            style={{ marginTop: 8, width: '100%', boxSizing: 'border-box' }}
            type="password"
            placeholder="Set a lobby password"
            value={lobbyPassword}
            onChange={e => setLobbyPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreateLobby()}
          />
        )}
      </div>
    </div>
  );
}
