import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Lobby, CustomGame } from 'chess-powers-shared';
import { timeRemaining } from '../utils/time';

const BASE_SYMBOLS: Record<string, string> = {
  pawn: '♟', rook: '♜', knight: '♞', bishop: '♝', queen: '♛', king: '♚',
};

const PAGE_SIZE = 9;

export default function Home() {
  const [lobbies, setLobbies]           = useState<Lobby[]>([]);
  const [games, setGames]               = useState<CustomGame[]>([]);
  const [lobbiesTotal, setLobbiesTotal] = useState(0);
  const [gamesTotal, setGamesTotal]     = useState(0);
  const [lobbiesPage, setLobbiesPage]   = useState(1);
  const [gamesPage, setGamesPage]       = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(false);
  const [tick, setTick]                 = useState(0);
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const [lobbyRes, gameRes] = await Promise.all([
        fetch(`/api/lobbies?page=${lobbiesPage}&limit=${PAGE_SIZE}`).then(r => { if (!r.ok) throw new Error(); return r.json(); }),
        fetch(`/api/custom-games?page=${gamesPage}&limit=${PAGE_SIZE}`).then(r => { if (!r.ok) throw new Error(); return r.json(); }),
      ]);
      setLobbies(lobbyRes.items as Lobby[]);
      setLobbiesTotal(lobbyRes.total as number);
      setGames(gameRes.items as CustomGame[]);
      setGamesTotal(gameRes.total as number);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [lobbiesPage, gamesPage]);

  // Initial load + 30s polling
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // 1s tick for live countdowns
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 56 }}>
        <h1 className="hero-title" style={{ fontSize: 40, fontWeight: 700, color: 'var(--text)', marginBottom: 12 }}>
          Play Chess. <span style={{ color: 'var(--accent)' }}>Your Rules.</span>
        </h1>
        <p style={{ fontSize: 17, color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto 24px' }}>
          Create custom game types with AI-powered piece rules. Spin up a lobby and invite a friend.
        </p>
        <button className="btn-primary" style={{ fontSize: 16, padding: '10px 28px' }} onClick={() => navigate('/create')}>
          + New Game Type
        </button>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</p>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ color: 'var(--danger)', marginBottom: 16 }}>Failed to load data.</p>
          <button className="btn-ghost" onClick={fetchData}>Try again</button>
        </div>
      ) : (
        <>
          {/* ── Open Lobbies ── */}
          <section style={{ marginBottom: 48 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)' }}>Open Lobbies</h2>
              <button
                className="btn-ghost"
                style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={fetchData}
              >
                ↻ Refresh
              </button>
            </div>
            {lobbies.length === 0 ? (
              <div style={{
                padding: '24px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                color: 'var(--text-muted)',
                fontSize: 14,
                textAlign: 'center',
              }}>
                No open lobbies right now. Create a game type and start one!
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                  {lobbies.map(lobby => (
                    <LobbyCard
                      key={lobby.id}
                      lobby={lobby}
                      tick={tick}
                      onJoin={() => navigate(`/lobbies/${lobby.id}`)}
                    />
                  ))}
                </div>
                <Paginator page={lobbiesPage} total={lobbiesTotal} pageSize={PAGE_SIZE} onChange={setLobbiesPage} />
              </>
            )}
          </section>

          {/* ── Game Types ── */}
          <section>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: 'var(--text)' }}>Game Types</h2>
            {games.length === 0 ? (
              <EmptyGamesState onCreateClick={() => navigate('/create')} />
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                  {games.map(game => (
                    <GameTypeCard key={game.id} game={game} onClick={() => navigate(`/custom-games/${game.id}`)} />
                  ))}
                </div>
                <Paginator page={gamesPage} total={gamesTotal} pageSize={PAGE_SIZE} onChange={setGamesPage} />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function LobbyCard({ lobby, tick, onJoin }: { lobby: Lobby; tick: number; onJoin: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? 'var(--surface2)' : 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: 20,
        transition: 'background 0.15s, transform 0.15s, box-shadow 0.15s',
        transform: hovered ? 'translateY(-2px)' : 'none',
        boxShadow: hovered ? '0 6px 20px rgba(0,0,0,0.35)' : 'none',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1, paddingRight: 8 }}>
          {lobby.customGame?.name ?? 'Untitled'}
          {lobby.isLocked && <span style={{ marginLeft: 6, fontSize: 13 }} title="Password protected">🔒</span>}
        </span>
        <span className="badge badge-green" style={{ flexShrink: 0 }}>
          <span className="pulse-dot" />
          OPEN
        </span>
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
        by {lobby.createdBy} &middot; {tick >= 0 && timeRemaining(lobby.expiresAt)} left
      </p>
      <button
        className="btn-primary"
        style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}
        onClick={onJoin}
      >
        Join Game
      </button>
    </div>
  );
}

function GameTypeCard({ game, onClick }: { game: CustomGame; onClick: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? 'var(--surface2)' : 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: 20,
        cursor: 'pointer',
        transition: 'background 0.15s, transform 0.15s, box-shadow 0.15s',
        transform: hovered ? 'translateY(-2px)' : 'none',
        boxShadow: hovered ? '0 6px 20px rgba(0,0,0,0.35)' : 'none',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1, paddingRight: 8 }}>
          {game.name}
        </span>
        <span className="badge badge-grey" style={{ flexShrink: 0, fontSize: 11 }}>
          {game.pieces.length} piece{game.pieces.length !== 1 ? 's' : ''}
        </span>
      </div>

      {game.pieces.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {game.pieces.slice(0, 5).map((p, i) => (
            <span key={i} title={p.name} style={{ fontSize: 20, lineHeight: 1, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}>
              {BASE_SYMBOLS[p.baseType] ?? '♟'}
            </span>
          ))}
          {game.pieces.length > 5 && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)', alignSelf: 'center' }}>+{game.pieces.length - 5}</span>
          )}
        </div>
      )}

      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>by {game.createdBy}</span>
    </div>
  );
}

function Paginator({ page, total, pageSize, onChange }: {
  page: number; total: number; pageSize: number; onChange: (p: number) => void;
}) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginTop: 20 }}>
      <button
        className="btn-ghost"
        style={{ fontSize: 12, padding: '4px 12px' }}
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        ← Prev
      </button>
      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
        {page} / {totalPages}
      </span>
      <button
        className="btn-ghost"
        style={{ fontSize: 12, padding: '4px 12px' }}
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next →
      </button>
    </div>
  );
}

function EmptyGamesState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>♟</div>
      <p style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>No game types yet</p>
      <p style={{ marginBottom: 24 }}>Be the first to create a custom chess game type.</p>
      <button className="btn-primary" onClick={onCreateClick}>+ New Game Type</button>
    </div>
  );
}
