import { useEffect, useRef, useState, useCallback, useMemo, type KeyboardEvent } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import type { Color, Square, WSMessage, CustomPieceDefinition, Lobby } from 'chess-powers-shared';
import { Board } from '../engine/Board';
import { initializeBoard } from '../engine/setupBoard';
import { applyCustomPieces, boardToSnapshot } from '../engine/utils';
import ChessBoard, { type CellSnapshot } from '../components/ChessBoard';
import PlayerStrip from '../components/PlayerStrip';
import { formatSeconds } from '../utils/time';

export default function Game() {
  const { lobbyId } = useParams<{ lobbyId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const playerName = searchParams.get('name') ?? 'Anonymous';
  const pwd = searchParams.get('pwd') ?? undefined;

  const wsRef      = useRef<WebSocket | null>(null);
  const boardRef   = useRef<Board | null>(null);
  const myColorRef = useRef<Color | null>(null);

  const [myColor, setMyColor]               = useState<Color | null>(null);
  const [currentTurn, setCurrentTurn]       = useState<Color>('white');
  const [status, setStatus]                 = useState('Connecting...');
  const [gameOver, setGameOver]             = useState<string | null>(null);
  const [preGameError, setPreGameError]     = useState<string | null>(null);
  const [pieceErrors, setPieceErrors]       = useState<string[]>([]);
  const [lobbyPieces, setLobbyPieces]       = useState<CustomPieceDefinition[]>([]);
  const [lobbyInfo, setLobbyInfo]           = useState<Lobby | null>(null);
  const [rulesOpen, setRulesOpen]           = useState(false);
  const [linkCopied, setLinkCopied]         = useState(false);
  const [selected, setSelected]             = useState<Square | null>(null);
  const [validMoves, setValidMoves]         = useState<Square[]>([]);
  const [boardSnapshot, setBoardSnapshot]   = useState<CellSnapshot[][]>(
    Array.from({ length: 8 }, () => Array(8).fill(null))
  );
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const [chatMessages, setChatMessages] = useState<{ senderName: string; text: string; isMine: boolean }[]>([]);
  const [chatInput, setChatInput]       = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [whiteSeconds, setWhiteSeconds] = useState<number | null>(null);
  const [blackSeconds, setBlackSeconds] = useState<number | null>(null);
  const incrementRef = useRef<number>(0);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const cellSize = useMemo(() => {
    // 48px accounts for rank labels + page padding on both sides
    const available = windowWidth - 48;
    return available < 704 ? Math.max(36, Math.floor(available / 8)) : 88;
  }, [windowWidth]);

  // Global error trap for uncaught render/runtime errors
  useEffect(() => {
    const handler = (e: ErrorEvent) => console.error('[Game] uncaught error:', e.error ?? e.message, e);
    const rejHandler = (e: PromiseRejectionEvent) => console.error('[Game] unhandled rejection:', e.reason);
    window.addEventListener('error', handler);
    window.addEventListener('unhandledrejection', rejHandler);
    return () => {
      window.removeEventListener('error', handler);
      window.removeEventListener('unhandledrejection', rejHandler);
    };
  }, []);

  // Fetch lobby info for the waiting room display
  useEffect(() => {
    fetch(`/api/lobbies/${lobbyId}`)
      .then(r => r.ok ? r.json() : null)
      .then((data: Lobby | null) => {
        if (data) {
          setLobbyInfo(data);
          const startSecs = (data.timeControl.initialMinutes ?? 3) * 60;
          setWhiteSeconds(startSecs);
          setBlackSeconds(startSecs);
          incrementRef.current = data.timeControl.incrementSeconds ?? 0;
        }
      });
  }, [lobbyId]);

  useEffect(() => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('Waiting for opponent...');
      const joinMsg: WSMessage = {
        type: 'join_lobby',
        payload: pwd
          ? { lobbyId: lobbyId!, playerName, password: pwd }
          : { lobbyId: lobbyId!, playerName },
      };
      ws.send(JSON.stringify(joinMsg));
    };

    ws.onmessage = (event: MessageEvent<string>) => {
      const msg = JSON.parse(event.data) as WSMessage;

      if (msg.type === 'game_start') {
        const { color, pieces } = msg.payload;
        myColorRef.current = color;
        setMyColor(color);
        setCurrentTurn('white');
        setLobbyPieces(pieces);
        setStatus(color === 'white' ? 'Your turn!' : "Opponent's turn...");

        const board = initializeBoard();
        const errors = applyCustomPieces(board, pieces);
        if (errors.length) setPieceErrors(errors);
        boardRef.current = board;
        setBoardSnapshot(boardToSnapshot(board));

      } else if (msg.type === 'move_result') {
        try {
          const { from, to, currentTurn: nextTurn } = msg.payload;
          console.log('[move_result] from', from, 'to', to, 'nextTurn', nextTurn);
          const board = boardRef.current!;
          console.log('[move_result] board ok, getting squares');
          const moving   = board.getSquare(from.row, from.col);
          const captured = board.getSquare(to.row, to.col);
          console.log('[move_result] moving', moving?.type, moving?.color, '| captured', captured?.type, captured?.color);
          if (moving && captured) {
            console.log('[move_result] calling onCapture');
            try { moving.onCapture(captured, board); } catch(e) { console.error('[move_result] onCapture threw:', e); }
          }
          console.log('[move_result] calling movePiece');
          // Only move if onCapture didn't already reposition the piece (e.g. ally swap)
          if (board.getSquare(from.row, from.col) === moving) {
            board.movePiece(from, to);
          }
          console.log('[move_result] movePiece done, calling boardToSnapshot');
          const snap = boardToSnapshot(board);
          console.log('[move_result] snapshot ok, updating state');

          const inCheck = board.isInCheck(nextTurn);
          const hasMoves = board.hasLegalMoves(nextTurn);
          const isMe = nextTurn === myColorRef.current;

          if (!hasMoves) {
            if (inCheck) {
              const winner = nextTurn === 'white' ? 'black' : 'white';
              setGameOver(`${winner === myColorRef.current ? 'You win' : 'You lose'} — Checkmate`);
            } else {
              setGameOver('Draw — Stalemate');
            }
          }

          setCurrentTurn(nextTurn);
          // Apply increment to the player who just moved (opposite of nextTurn)
          if (whiteSeconds !== null && blackSeconds !== null) {
            if (nextTurn === 'white') {
              setBlackSeconds(s => (s !== null ? s + incrementRef.current : s));
            } else {
              setWhiteSeconds(s => (s !== null ? s + incrementRef.current : s));
            }
          }
          setSelected(null);
          setValidMoves([]);
          setBoardSnapshot(snap);
          if (hasMoves) {
            setStatus(inCheck
              ? (isMe ? 'Check! Your turn!' : "Check! Opponent's turn...")
              : (isMe ? 'Your turn!' : "Opponent's turn..."));
          }
          console.log('[move_result] state update done');
        } catch (e) {
          console.error('[move_result] CRASH:', e);
        }

      } else if (msg.type === 'game_over') {
        const { winner, reason } = msg.payload;
        setGameOver(winner === 'draw' ? `Draw — ${reason}` : `${winner} wins — ${reason}`);

      } else if (msg.type === 'opponent_left') {
        setGameOver('Opponent disconnected.');

      } else if (msg.type === 'lobby_closed') {
        if (myColorRef.current) {
          setGameOver(`Lobby closed: ${msg.payload.reason}`);
        } else {
          setPreGameError(msg.payload.reason);
        }

      } else if (msg.type === 'error') {
        if (myColorRef.current) {
          setStatus(`Error: ${msg.payload.message}`);
        } else {
          setPreGameError(msg.payload.message);
        }
      } else if (msg.type === 'chat_message') {
        setChatMessages(prev => [...prev, { ...msg.payload, isMine: false }]);
      }
    };

    ws.onclose = () => {
      // Only update status if we were already in a game
      if (myColorRef.current) setStatus('Disconnected.');
    };

    return () => ws.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lobbyId, playerName, pwd]);
  // Clock ticking
  useEffect(() => {
    if (!myColor || whiteSeconds === null || blackSeconds === null || gameOver) return;
    const timer = setInterval(() => {
      setWhiteSeconds((s) => {
        if (currentTurn !== 'white' || s === null) return s;
        const next = s - 1;
        if (next <= 0) {
          setGameOver('Black wins — Flag fall');
          return 0;
        }
        return next;
      });
      setBlackSeconds((s) => {
        if (currentTurn !== 'black' || s === null) return s;
        const next = s - 1;
        if (next <= 0) {
          setGameOver('White wins — Flag fall');
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentTurn, myColor, whiteSeconds, blackSeconds, gameOver]);


  const handleSquareClick = useCallback((sq: Square) => {
    if (!boardRef.current || !myColorRef.current || gameOver) return;
    if (currentTurn !== myColorRef.current) return;

    const board = boardRef.current;
    const clicked = board.getSquare(sq.row, sq.col);
    console.log('[click] sq', sq, '| piece', clicked?.type, clicked?.color);

    // Check valid move FIRST — a selected piece may target an ally square (e.g. swap)
    if (selected && validMoves.some(m => m.row === sq.row && m.col === sq.col)) {
      const msg: WSMessage = { type: 'move', payload: { from: selected, to: sq } };
      wsRef.current?.send(JSON.stringify(msg));
      setSelected(null);
      setValidMoves([]);
      return;
    }

    if (clicked && clicked.color === myColorRef.current) {
      console.log('[click] selecting piece, computing legal moves');
      let legalMoves: Square[] = [];
      try {
        legalMoves = board.getLegalMoves(clicked);
      } catch(e) {
        console.error('[click] getLegalMoves CRASH:', e);
      }
      console.log('[click] legal moves count:', legalMoves.length);
      setSelected(sq);
      setValidMoves(legalMoves);
      return;
    }

    setSelected(null);
    setValidMoves([]);
  }, [currentTurn, selected, validMoves, gameOver]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  function sendChat() {
    const text = chatInput.trim().slice(0, 200);
    if (!text || !wsRef.current || !myColor) return;
    wsRef.current.send(JSON.stringify({ type: 'chat_message', payload: { senderName: playerName, text } }));
    setChatMessages(prev => [...prev, { senderName: playerName, text, isMine: true }]);
    setChatInput('');
  }

  function handleChatKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') sendChat();
  }

  function copyLobbyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/lobbies/${lobbyId}`).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  }

  // Pre-game error (wrong password, lobby closed before joining)
  if (preGameError) {
    return (
      <div style={{ maxWidth: 500, margin: '80px auto', padding: '0 24px', textAlign: 'center' }}>
        <div style={{
          background: 'rgba(192,57,43,0.12)',
          border: '1px solid var(--danger)',
          borderRadius: 10,
          padding: '32px 24px',
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🚪</div>
          <p style={{ fontWeight: 700, fontSize: 17, color: 'var(--danger)', marginBottom: 8 }}>Cannot Join</p>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>{preGameError}</p>
          <button className="btn-primary" onClick={() => navigate(`/lobbies/${lobbyId}`)}>
            ← Back to Lobby
          </button>
        </div>
      </div>
    );
  }

  const isMyTurn = myColor === currentTurn && !gameOver;
  const opponentName = myColor === 'white' ? 'Black' : 'White';
  const opponentColor: Color = myColor === 'white' ? 'black' : 'white';
  const customGameId = lobbyInfo?.customGameId;
  const initialMins = lobbyInfo?.timeControl.initialMinutes;
  const incSecs = lobbyInfo?.timeControl.incrementSeconds;

  return (
    <div className="game-layout" style={{
      display: 'flex',
      alignItems: 'flex-start',
      padding: '32px 24px',
      gap: 32,
      maxWidth: 1100,
      margin: '0 auto',
    }}>
      {/* ── Board column ── */}
      <div className="game-board-col" style={{ display: 'flex', flexDirection: 'column' }}>
        <PlayerStrip
          name={myColor ? opponentName : 'Waiting...'}
          color={myColor ? opponentColor : null}
          isActive={!isMyTurn && !!myColor && !gameOver}
          secondsLeft={myColor ? (opponentColor === 'white' ? whiteSeconds ?? undefined : blackSeconds ?? undefined) : undefined}
        />

        {myColor ? (
          <ChessBoard
            snapshot={boardSnapshot}
            validMoves={validMoves}
            selected={selected}
            myColor={myColor}
            isMyTurn={isMyTurn}
            onSquareClick={handleSquareClick}
            cellSize={cellSize}
          />
        ) : (
          /* ── Waiting room ── */
          <div style={{
            width: cellSize * 8 + 20,
            height: cellSize * 8,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
            padding: 32,
          }}>
            {lobbyInfo?.customGame?.name && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600, margin: 0 }}>
                {lobbyInfo.customGame.name}
              </p>
            )}
            <div style={{ fontSize: 52 }}>♟</div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                Waiting for opponent...
              </p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Share this lobby link with a friend to start the game.
              </p>
            </div>
            <button
              className="btn-ghost"
              style={{ fontSize: 13 }}
              onClick={copyLobbyLink}
            >
              {linkCopied ? '✓ Copied!' : '🔗 Copy lobby link'}
            </button>
          </div>
        )}

        <PlayerStrip name={playerName} color={myColor} isActive={isMyTurn} secondsLeft={
          myColor ? (myColor === 'white' ? whiteSeconds ?? undefined : blackSeconds ?? undefined) : undefined
        } />
      </div>

      {/* ── Info panel ── */}
      <div className="game-info-panel" style={{
        width: 280,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        position: 'sticky',
        top: 56 + 32,
      }}>
        {/* Status */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 14, height: 14, borderRadius: '50%',
              background: isMyTurn ? 'var(--accent)' : 'var(--border)',
              transition: 'background 0.3s',
              flexShrink: 0,
            }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: isMyTurn ? 'var(--accent)' : 'var(--text-muted)' }}>
              {gameOver ? 'Game over' : status}
            </span>
          </div>
        </div>
        {/* Time control summary */}
        {initialMins !== undefined && (
          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Time control</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>
              {initialMins}+{incSecs ?? 0}
            </span>
          </div>
        )}

        {/* Game over banner */}
        {gameOver && (
          <div style={{
            background: 'rgba(192,57,43,0.12)',
            border: '1px solid var(--danger)',
            borderRadius: 8,
            padding: '14px 16px',
          }}>
            <p style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 10 }}>{gameOver}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {customGameId && (
                <button className="btn-primary" style={{ fontSize: 13, justifyContent: 'center' }} onClick={() => navigate(`/custom-games/${customGameId}`)}>
                  Play again
                </button>
              )}
              <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => navigate('/')}>
                ← Back to lobbies
              </button>
            </div>
          </div>
        )}

        {/* Custom rules */}
        {lobbyPieces.length > 0 && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <button
              style={{
                width: '100%', background: 'none', border: 'none',
                color: 'var(--text)', padding: '14px 16px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer', fontWeight: 600, fontSize: 14, fontFamily: 'inherit',
              }}
              onClick={() => setRulesOpen(o => !o)}
            >
              Custom Rules ({lobbyPieces.length})
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{rulesOpen ? '▲' : '▼'}</span>
            </button>
            {rulesOpen && (
              <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {lobbyPieces.map((p, i) => (
                  <div key={i}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', marginBottom: 2 }}>{p.name}</div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{p.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Piece errors */}
        {pieceErrors.length > 0 && (
          <div style={{
            background: 'rgba(255,193,7,0.1)',
            border: '1px solid rgba(255,193,7,0.4)',
            borderRadius: 8, padding: '12px 14px', fontSize: 13,
          }}>
            <p style={{ fontWeight: 600, color: '#ffc107', marginBottom: 6 }}>Some custom pieces failed to load:</p>
            <ul style={{ paddingLeft: 16, color: 'var(--text-muted)', lineHeight: 1.7 }}>
              {pieceErrors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}

        {/* Chat */}
        {myColor && (
          <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border)',
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--text-muted)',
            }}>
              Chat
            </div>
            <div style={{
              height: 180,
              overflowY: 'auto',
              padding: '10px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}>
              {chatMessages.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>No messages yet.</span>
              ) : (
                chatMessages.map((m, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.isMine ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>{m.senderName}</span>
                    <div style={{
                      background: m.isMine ? 'var(--accent)' : 'var(--surface-2, #2a2a2a)',
                      color: m.isMine ? '#fff' : 'var(--text)',
                      borderRadius: m.isMine ? '10px 10px 2px 10px' : '10px 10px 10px 2px',
                      padding: '6px 10px',
                      fontSize: 13,
                      maxWidth: '85%',
                      wordBreak: 'break-word',
                      lineHeight: 1.4,
                    }}>
                      {m.text}
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>
            <div style={{
              borderTop: '1px solid var(--border)',
              padding: '8px 10px',
              display: 'flex',
              gap: 6,
            }}>
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value.slice(0, 200))}
                onKeyDown={handleChatKey}
                placeholder="Send a message…"
                style={{
                  flex: 1,
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '6px 10px',
                  fontSize: 13,
                  color: 'var(--text)',
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              <button
                className="btn-primary"
                style={{ fontSize: 12, padding: '6px 10px', flexShrink: 0 }}
                onClick={sendChat}
                disabled={!chatInput.trim()}
              >
                Send
              </button>
            </div>
          </div>
        )}

        {/* Back button */}
        {!gameOver && (
          <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => navigate('/')}>
            ← Back to lobbies
          </button>
        )}
      </div>
    </div>
  );
}
