import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import type { Lobby } from 'chess-powers-shared';
import { formatCountdown, isExpired } from '../utils/time';
import { getStoredName, setStoredName } from '../utils/playerName';

type Phase = 'loading' | 'form' | 'closed';

export default function LobbyDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [closedReason, setClosedReason] = useState('');
  const [name, setName] = useState(searchParams.get('name') || getStoredName());
  const [password, setPassword] = useState('');
  const [countdown, setCountdown] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetch(`/api/lobbies/${id}`)
      .then(r => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data: Lobby) => {
        if (data.status !== 'waiting') {
          setClosedReason('This lobby is no longer open.');
          setPhase('closed');
        } else {
          setLobby(data);
          setPhase('form');
        }
      })
      .catch(() => {
        setClosedReason('Lobby not found or has expired.');
        setPhase('closed');
      });
  }, [id]);

  // Live countdown — auto-closes when it hits 0
  useEffect(() => {
    if (!lobby) return;
    const tick = () => {
      setCountdown(formatCountdown(lobby.expiresAt));
      if (isExpired(lobby.expiresAt)) {
        setClosedReason('This lobby has expired.');
        setPhase('closed');
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lobby]);

  function handleJoin() {
    if (!name.trim()) { setFormError('Please enter your name.'); return; }
    if (lobby?.isLocked && !password.trim()) { setFormError('Please enter the lobby password.'); return; }
    setFormError('');
    setStoredName(name);
    const params = new URLSearchParams({ name: name.trim() });
    if (lobby?.isLocked && password.trim()) params.set('pwd', password.trim());
    navigate(`/game/${id}?${params.toString()}`);
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/lobbies/${id}`).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  }

  if (phase === 'loading') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, color: 'var(--text-muted)' }}>
        Loading lobby...
      </div>
    );
  }

  if (phase === 'closed') {
    return (
      <div style={{ maxWidth: 500, margin: '80px auto', padding: '0 24px', textAlign: 'center' }}>
        <div style={{
          background: 'rgba(192,57,43,0.12)',
          border: '1px solid var(--danger)',
          borderRadius: 10,
          padding: '32px 24px',
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🚪</div>
          <p style={{ fontWeight: 700, fontSize: 17, color: 'var(--danger)', marginBottom: 8 }}>Lobby Closed</p>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>{closedReason}</p>
          <button className="btn-primary" onClick={() => navigate('/')}>← Back to Home</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '48px 24px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 6 }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600, margin: 0 }}>
            {lobby!.customGame?.name ?? 'Custom Game'}
          </p>
          <span className="badge badge-grey" style={{ fontSize: 11 }}>
            {lobby!.timeControl.initialMinutes}+{lobby!.timeControl.incrementSeconds} {lobby!.timeControl.category}
          </span>
          {lobby!.isLocked && (
            <span style={{
              fontSize: 11,
              background: 'rgba(255,193,7,0.15)',
              color: '#ffc107',
              border: '1px solid rgba(255,193,7,0.4)',
              borderRadius: 4,
              padding: '1px 6px',
              fontWeight: 600,
            }}>
              🔒 LOCKED
            </span>
          )}
        </div>
        <div style={{ fontSize: 48, marginBottom: 8 }}>♟</div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Join Lobby</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Hosted by <strong>{lobby!.createdBy}</strong>
        </p>
      </div>

      {/* Countdown */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, padding: '12px 20px' }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Expires in</span>
        <span style={{
          fontSize: 20,
          fontWeight: 700,
          color: countdown === '0:00' ? 'var(--danger)' : 'var(--text)',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {countdown}
        </span>
      </div>

      {/* Join form */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
        <div>
          <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Your name</label>
          <input
            className="input"
            style={{ width: '100%', boxSizing: 'border-box' }}
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={e => { setName(e.target.value); setFormError(''); }}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            autoFocus={!name}
          />
        </div>

        {lobby!.isLocked && (
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Password</label>
            <input
              className="input"
              style={{ width: '100%', boxSizing: 'border-box' }}
              type="password"
              placeholder="Lobby password"
              value={password}
              onChange={e => { setPassword(e.target.value); setFormError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
            />
          </div>
        )}

        {formError && <p style={{ fontSize: 13, color: 'var(--danger)', margin: 0 }}>{formError}</p>}

        <button
          className="btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={handleJoin}
        >
          Join Game →
        </button>
      </div>

      {/* Footer actions */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={handleCopyLink}>
          {linkCopied ? '✓ Copied!' : '🔗 Copy Link'}
        </button>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => navigate(`/custom-games/${lobby!.customGameId}`)}>
          ← Back
        </button>
      </div>
    </div>
  );
}
