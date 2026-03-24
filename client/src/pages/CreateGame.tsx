import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CustomPieceDefinition } from 'chess-powers-shared';
import { sendAgentMessage, type AgentMessage } from '../agent/client';
import { getStoredName, setStoredName } from '../utils/playerName';

const BASE_SYMBOLS: Record<string, string> = {
  pawn: '♟', rook: '♜', knight: '♞', bishop: '♝', queen: '♛', king: '♚',
};

export default function CreateGame() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<{ lobbyName: string; pieces: CustomPieceDefinition[] } | null>(null);
  const [playerName, setPlayerName] = useState(getStoredName);
  const [saving, setSaving] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const hasStarted = messages.length > 0 || pending;

  async function handleSend() {
    if (!input.trim() || pending) return;
    const newMessages: AgentMessage[] = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    setPending(true);

    const response = await sendAgentMessage(newMessages);
    setPending(false);

    if (response.type === 'clarification') {
      setMessages(prev => [...prev, { role: 'assistant', content: response.question }]);
    } else if (response.type === 'lobby') {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Here's "${response.lobbyName}" with ${response.pieces.length} custom piece(s). Review it on the right, then save.`,
      }]);
      setPreview({ lobbyName: response.lobbyName, pieces: response.pieces });
    } else {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${response.message}` }]);
    }

    setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }

  async function handleSave() {
    if (!preview || !playerName.trim() || saving) return;
    setSaving(true);
    setStoredName(playerName);
    try {
      const res = await fetch('/api/custom-games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: preview.lobbyName, pieces: preview.pieces, createdBy: playerName }),
      });
      const game = await res.json() as { id: string };
      navigate(`/custom-games/${game.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="create-layout" style={{ display: 'flex', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>

      {/* ── Left: Chat ── */}
      <div className="create-chat-panel" style={{
        flex: preview ? '0 0 60%' : '1',
        display: 'flex',
        flexDirection: 'column',
        borderRight: preview ? '1px solid var(--border)' : 'none',
        transition: 'flex 0.3s',
      }}>
        {/* Chat header */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 2 }}>New Game Type</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Describe your custom piece rules to the AI agent.</p>
        </div>

        {/* Message thread */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '20px 24px',
          display: 'flex', flexDirection: 'column', gap: 12,
        }}>
          {!hasStarted && (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', padding: '48px 24px' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🤖</div>
              <p style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)', marginBottom: 6 }}>Tell me your chess rules</p>
              <p style={{ fontSize: 13 }}>
                Try <em>"Make pawns move like knights"</em> or<br />
                <em>"Queens explode when they capture"</em>
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} style={{
              display: 'flex',
              flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
              gap: 10, alignItems: 'flex-end',
            }}>
              {m.role === 'assistant' && (
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'var(--surface2)', border: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, flexShrink: 0,
                }}>🤖</div>
              )}
              <div style={{
                maxWidth: '72%', padding: '10px 14px',
                borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: m.role === 'user' ? 'var(--accent)' : 'var(--surface2)',
                color: m.role === 'user' ? '#fff' : 'var(--text)',
                fontSize: 14, lineHeight: 1.55,
                border: m.role === 'assistant' ? '1px solid var(--border)' : 'none',
              }}>
                {m.content}
              </div>
            </div>
          ))}

          {pending && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: 'var(--surface2)', border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, flexShrink: 0,
              }}>🤖</div>
              <div style={{
                padding: '12px 16px', background: 'var(--surface2)',
                border: '1px solid var(--border)', borderRadius: '16px 16px 16px 4px',
              }}>
                <div className="typing-dots"><span /><span /><span /></div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input bar */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10, flexShrink: 0 }}>
          <input
            className="input"
            style={{ flex: 1 }}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Describe your piece rules..."
            disabled={pending}
          />
          <button className="btn-primary" onClick={handleSend} disabled={pending || !input.trim()}>
            Send
          </button>
        </div>
      </div>

      {/* ── Right: Preview (only shown after first agent response) ── */}
      {preview && (
        <div className="create-preview-panel" style={{ flex: '0 0 40%', display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 24, gap: 16 }}>
          {/* Game name */}
          <div className="card">
            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
              Preview
            </p>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>{preview.lobbyName}</h2>
          </div>

          {/* Piece list */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14, color: 'var(--text)' }}>
              Custom Pieces ({preview.pieces.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {preview.pieces.map((p, i) => (
                <div key={i} style={{
                  background: 'var(--surface2)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '10px 14px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 18 }}>{BASE_SYMBOLS[p.baseType] ?? '♟'}</span>
                    <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{p.name}</span>
                    <span className="badge badge-grey" style={{ fontSize: 10, marginLeft: 'auto' }}>
                      {p.appliesTo === 'both' ? 'both' : p.appliesTo}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{p.summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Save */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12, color: 'var(--text)' }}>Save Game Type</h3>
            <input
              className="input"
              style={{ width: '100%', marginBottom: 10, boxSizing: 'border-box' }}
              type="text"
              placeholder="Your name"
              value={playerName}
              onChange={e => setPlayerName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
            <button
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={handleSave}
              disabled={!playerName.trim() || saving}
            >
              {saving ? 'Saving...' : 'Save & Continue'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
