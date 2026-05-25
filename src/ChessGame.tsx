import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Move, Square } from 'chess.js';
import { Chessboard, PieceDropHandlerArgs, SquareHandlerArgs } from 'react-chessboard';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Brain,
  Crown,
  History,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Sword,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import ChessLogo from '../ChessLogo.png';

/* ─── types ────────────────────────────────────────────────── */
type Side = 'w' | 'b';
type Orientation = 'white' | 'black';
type Difficulty = 'easy' | 'medium' | 'hard';
type GameReason = 'checkmate' | 'stalemate' | 'draw' | 'repetition' | 'insufficient' | null;
type MobileTab = 'board' | 'info' | 'settings';

type CaptureEvent = {
  id: number;
  captured: string;
  mover: Side;
  san: string;
  from: Square;
  to: Square;
};

/* ─── constants ────────────────────────────────────────────── */
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

const PIECE_LABELS: Record<string, string> = {
  p: '♟ Pawn', n: '♞ Knight', b: '♝ Bishop',
  r: '♜ Rook', q: '♛ Queen', k: '♚ King',
};
const PIECE_UNICODE: Record<string, string> = {
  p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚',
};

const PIECE_VALUES: Record<string, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

const PAWN_TABLE = [
  0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50,
  10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
  0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
  5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0,
];
const KNIGHT_TABLE = [
  -50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
  -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
  -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
  -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50,
];
const BISHOP_TABLE = [
  -20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
  -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
  -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
  -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20,
];
const ROOK_TABLE = [
  0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5,
  -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
  -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
  -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0,
];
const QUEEN_TABLE = [
  -20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
  -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
  0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10,
  -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20,
];
const KING_TABLE = [
  -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
  20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20,
];
const TABLES: Record<string, number[]> = {
  p: PAWN_TABLE, n: KNIGHT_TABLE, b: BISHOP_TABLE,
  r: ROOK_TABLE, q: QUEEN_TABLE, k: KING_TABLE,
};

/* ─── helpers ──────────────────────────────────────────────── */
function pieceName(piece: string) {
  return PIECE_LABELS[piece.toLowerCase()] ?? 'piece';
}
function pieceIcon(piece: string) {
  return PIECE_UNICODE[piece.toLowerCase()] ?? '?';
}

function findKingSquare(game: Chess, color: Side): Square | null {
  const board = game.board();
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (cell?.type === 'k' && cell.color === color)
        return `${FILES[f]}${8 - r}` as Square;
    }
  return null;
}

function getStatusCopy(game: Chess) {
  if (game.isCheckmate()) {
    const winner: Side = game.turn() === 'w' ? 'b' : 'w';
    return { over: true, reason: 'checkmate' as GameReason, winner, message: `Checkmate! ${winner === 'w' ? 'White' : 'Black'} wins.` };
  }
  if (game.isStalemate()) return { over: true, reason: 'stalemate' as GameReason, winner: null, message: 'Stalemate.' };
  if (game.isInsufficientMaterial()) return { over: true, reason: 'insufficient' as GameReason, winner: null, message: 'Draw — insufficient material.' };
  if (game.isThreefoldRepetition()) return { over: true, reason: 'repetition' as GameReason, winner: null, message: 'Draw — threefold repetition.' };
  if (game.isDraw()) return { over: true, reason: 'draw' as GameReason, winner: null, message: 'Draw.' };
  return { over: false, reason: null as GameReason, winner: null as Side | null, message: '' };
}

function getMoveScore(move: Move) {
  let s = 0;
  if (move.captured) s += PIECE_VALUES[move.captured.toLowerCase()] ?? 0;
  if (move.promotion) s += 800;
  if (move.san.includes('+')) s += 20;
  if (move.san.includes('#')) s += 10000;
  return s;
}

function evaluateBoard(game: Chess): number {
  if (game.isCheckmate()) return game.turn() === 'w' ? -100000 : 100000;
  if (game.isDraw() || game.isStalemate()) return 0;
  let score = 0;
  const board = game.board();
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const c = board[r][f];
      if (!c) continue;
      const v = PIECE_VALUES[c.type] ?? 0;
      const idx = c.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const pos = TABLES[c.type]?.[idx] ?? 0;
      score += c.color === 'w' ? v + pos : -(v + pos);
    }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => getMoveScore(b) - getMoveScore(a));
}

function minimax(game: Chess, depth: number, alpha: number, beta: number, max: boolean): number {
  if (depth === 0 || game.isGameOver()) return evaluateBoard(game);
  const moves = orderMoves(game.moves({ verbose: true }) as Move[]);
  if (max) {
    let best = -Infinity;
    for (const m of moves) {
      game.move(m);
      best = Math.max(best, minimax(game, depth - 1, alpha, beta, false));
      game.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    game.move(m);
    best = Math.min(best, minimax(game, depth - 1, alpha, beta, true));
    game.undo();
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function chooseHardMove(game: Chess, depth: number): Move | null {
  const moves = orderMoves(game.moves({ verbose: true }) as Move[]);
  if (!moves.length) return null;
  let bestEval = Infinity;
  const candidates: Move[] = [];
  for (const m of moves) {
    game.move(m);
    const ev = minimax(game, depth - 1, -Infinity, Infinity, true);
    game.undo();
    if (ev < bestEval) { bestEval = ev; candidates.length = 0; candidates.push(m); }
    else if (ev === bestEval) candidates.push(m);
  }
  return candidates[Math.floor(Math.random() * candidates.length)] ?? moves[0];
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
/*                          COMPONENT                        */
/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export default function ChessGame() {
  const [game] = useState(() => new Chess());
  const [fen, setFen] = useState(game.fen());
  const [history, setHistory] = useState<Move[]>([]);
  const [moveFrom, setMoveFrom] = useState<Square | null>(null);
  const [optionSquares, setOptionSquares] = useState<Record<string, React.CSSProperties>>({});
  const [rightClickedSquares, setRightClickedSquares] = useState<Record<string, React.CSSProperties>>({});
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [captureFlashSquare, setCaptureFlashSquare] = useState<Square | null>(null);
  const [captureEvent, setCaptureEvent] = useState<CaptureEvent | null>(null);
  const [opponent, setOpponent] = useState<'human' | 'computer'>('computer');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [orientation, setOrientation] = useState<Orientation>('white');
  const [isThinking, setIsThinking] = useState(false);
  const [status, setStatus] = useState(() => getStatusCopy(game));
  const [mobileTab, setMobileTab] = useState<MobileTab>('board');
  const historyRef = useRef<HTMLDivElement | null>(null);

  const currentTurn = game.turn() === 'w' ? 'White' : 'Black';
  const isCheck = game.inCheck();
  const kingSquare = useMemo(() => (isCheck ? findKingSquare(game, game.turn() as Side) : null), [game, isCheck, fen]);

  const capturedPieces = useMemo(() => {
    const w: string[] = [];
    const b: string[] = [];
    history.forEach((m) => { if (m.captured) (m.color === 'w' ? w : b).push(m.captured); });
    return { whiteCaptures: w, blackCaptures: b };
  }, [history]);

  const clearSelection = useCallback(() => { setMoveFrom(null); setOptionSquares({}); }, []);

  const applyMove = useCallback(
    (args: { from: Square; to: Square; promotion?: string }) => {
      let applied: Move | null = null;
      try { applied = game.move(args); } catch { applied = null; }
      if (!applied) return null;
      setFen(game.fen());
      setHistory(game.history({ verbose: true }) as Move[]);
      setLastMove({ from: applied.from as Square, to: applied.to as Square });
      setStatus(getStatusCopy(game));
      if (applied.captured) {
        setCaptureEvent({ id: Date.now() + Math.random(), captured: applied.captured, mover: applied.color as Side, san: applied.san, from: applied.from as Square, to: applied.to as Square });
        setCaptureFlashSquare(applied.to as Square);
      }
      clearSelection();
      return applied;
    }, [game, clearSelection],
  );

  const getMoveOptions = useCallback((square: Square) => {
    const moves = game.moves({ square, verbose: true }) as Move[];
    if (!moves.length) { setOptionSquares({}); return false; }
    const opts: Record<string, React.CSSProperties> = {};
    moves.forEach((m) => {
      opts[m.to] = {
        background: game.get(m.to as Square) && game.get(m.to as Square)?.color !== game.get(square)?.color
          ? 'radial-gradient(circle, rgba(255,255,255,.82) 28%, rgba(248,113,113,.35) 29%, transparent 32%)'
          : 'radial-gradient(circle, rgba(255,255,255,.82) 20%, rgba(14,165,233,.36) 21%, transparent 25%)',
        borderRadius: '50%',
      };
    });
    opts[square] = { background: 'rgba(251, 191, 36, 0.38)' };
    setOptionSquares(opts);
    return true;
  }, [game]);

  const chooseComputerMove = useCallback((): Move | null => {
    const all = game.moves({ verbose: true }) as Move[];
    if (!all.length || game.isGameOver()) return null;
    if (difficulty === 'easy') return all[Math.floor(Math.random() * all.length)] ?? null;
    if (difficulty === 'medium') {
      const scored = all.map((m) => ({ m, s: getMoveScore(m) })).sort((a, b) => b.s - a.s);
      const top = scored[0]?.s ?? 0;
      const best = scored.filter((x) => x.s === top).map((x) => x.m);
      return best[Math.floor(Math.random() * Math.max(1, best.length))] ?? scored[0]?.m ?? null;
    }
    return chooseHardMove(game, 3);
  }, [difficulty, game]);

  const makeComputerMove = useCallback(() => {
    const m = chooseComputerMove();
    if (m) applyMove({ from: m.from as Square, to: m.to as Square, promotion: m.promotion || 'q' });
  }, [applyMove, chooseComputerMove]);

  useEffect(() => { if (!captureEvent) return; const t = setTimeout(() => setCaptureEvent(null), 1800); return () => clearTimeout(t); }, [captureEvent]);
  useEffect(() => { if (!captureFlashSquare) return; const t = setTimeout(() => setCaptureFlashSquare(null), 650); return () => clearTimeout(t); }, [captureFlashSquare]);
  useEffect(() => { historyRef.current && (historyRef.current.scrollTop = historyRef.current.scrollHeight); }, [history.length]);

  useEffect(() => {
    if (opponent !== 'computer' || game.turn() !== 'b' || game.isGameOver()) { setIsThinking(false); return; }
    setIsThinking(true);
    const t = setTimeout(() => { makeComputerMove(); setIsThinking(false); }, difficulty === 'hard' ? 260 : 420);
    return () => clearTimeout(t);
  }, [fen, game, makeComputerMove, opponent, difficulty]);

  const resetGame = () => {
    game.reset(); setFen(game.fen()); setHistory([]); setMoveFrom(null);
    setOptionSquares({}); setRightClickedSquares({}); setLastMove(null);
    setCaptureFlashSquare(null); setCaptureEvent(null); setStatus(getStatusCopy(game)); setIsThinking(false);
  };

  const flipBoard = () => setOrientation((v) => (v === 'white' ? 'black' : 'white'));

  function onSquareClick({ square }: SquareHandlerArgs) {
    const sq = square as Square;
    setRightClickedSquares({});
    if (!moveFrom) { if (getMoveOptions(sq)) setMoveFrom(sq); return; }
    if (moveFrom === sq) { clearSelection(); return; }
    if (!applyMove({ from: moveFrom, to: sq, promotion: 'q' })) { if (getMoveOptions(sq)) setMoveFrom(sq); }
  }
  function onSquareRightClick({ square }: SquareHandlerArgs) {
    const k = square as Square;
    const g = 'rgba(99,102,241,0.35)';
    setRightClickedSquares((c) => ({ ...c, [k]: c[k]?.boxShadow === `inset 0 0 0 4px ${g}` ? {} : { boxShadow: `inset 0 0 0 4px ${g}` } }));
  }
  function onPieceDrop({ sourceSquare, targetSquare, piece }: PieceDropHandlerArgs) {
    if (!targetSquare) return false;
    return Boolean(applyMove({ from: sourceSquare as Square, to: targetSquare as Square, promotion: piece.pieceType[1]?.toLowerCase() ?? 'q' }));
  }

  const squareStyles = useMemo<Record<string, React.CSSProperties>>(() => {
    const n: Record<string, React.CSSProperties> = { ...optionSquares, ...rightClickedSquares };
    if (lastMove) { n[lastMove.from] = { background: 'rgba(125,211,252,0.18)' }; n[lastMove.to] = { background: 'rgba(250,204,21,0.22)' }; }
    if (captureFlashSquare) n[captureFlashSquare] = { background: 'radial-gradient(circle, rgba(248,113,113,.55) 12%, rgba(248,113,113,.18) 48%, transparent 50%)' };
    if (kingSquare) n[kingSquare] = { boxShadow: 'inset 0 0 0 4px rgba(239,68,68,0.8)', background: 'rgba(248,113,113,0.18)' };
    return n;
  }, [captureFlashSquare, kingSquare, lastMove, optionSquares, rightClickedSquares]);

  const confetti = useMemo(() => Array.from({ length: 20 }).map((_, i) => ({ id: i, left: `${(i * 11) % 100}%`, delay: (i % 6) * 0.08, duration: 1.8 + (i % 5) * 0.18 })), [status.reason]);

  const diffMeta = { easy: { l: 'Easy', c: 'text-emerald-300' }, medium: { l: 'Medium', c: 'text-amber-300' }, hard: { l: 'Hard', c: 'text-rose-300' } } as const;

  /* ───────────────── Board widget (shared) ──────────────── */
  const boardWidget = (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/8 bg-slate-950/40 p-1 shadow-[0_0_0_1px_rgba(255,255,255,0.02)] sm:p-1.5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_65%)]" />
      <div className="relative h-full w-full">
        <Chessboard
          options={{
            position: fen,
            boardOrientation: orientation,
            showAnimations: true,
            animationDurationInMs: 260,
            allowDragging: true,
            allowDragOffBoard: false,
            allowAutoScroll: false,
            showNotation: true,
            clearArrowsOnPositionChange: true,
            boardStyle: { borderRadius: '12px', boxShadow: '0 24px 60px rgba(0,0,0,0.28)', width: '100%', height: '100%' },
            squareStyles,
            onSquareClick,
            onSquareRightClick,
            onPieceDrop,
          }}
        />

        {/* Victory overlay */}
        <AnimatePresence>
          {status.over && status.reason === 'checkmate' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm">
              <div className="absolute inset-0 overflow-hidden">
                {confetti.map((p) => (
                  <motion.span key={p.id}
                    initial={{ y: -20, opacity: 0, rotate: 0, scale: 0.6 }}
                    animate={{ y: ['-5%', '110%'], opacity: [0, 1, 0], rotate: [0, 360], scale: [0.6, 1, 0.7] }}
                    transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
                    className="absolute top-0 h-4 w-2 rounded-full bg-gradient-to-b from-amber-300 via-rose-300 to-sky-300"
                    style={{ left: p.left }} />
                ))}
              </div>
              <motion.div initial={{ scale: 0.85, y: 12 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                className="relative z-10 mx-3 w-full max-w-xs rounded-3xl border border-white/10 bg-white/10 p-5 text-center shadow-2xl shadow-black/40 backdrop-blur-xl sm:max-w-sm sm:p-6">
                <motion.div animate={{ rotate: [0, -5, 5, 0], scale: [1, 1.06, 1] }} transition={{ duration: 1.4, repeat: Infinity }}
                  className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 text-slate-950 sm:h-14 sm:w-14">
                  <Crown className="h-6 w-6 sm:h-7 sm:w-7" />
                </motion.div>
                <h2 className="text-xl font-semibold text-white sm:text-2xl">Checkmate</h2>
                <p className="mt-1 text-xs text-slate-200 sm:text-sm">{status.message}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:mt-4">
                  <button onClick={resetGame} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-100 sm:px-4 sm:py-2 sm:text-sm">
                    <Sword className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Play again
                  </button>
                  <button onClick={flipBoard} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15 sm:px-4 sm:py-2 sm:text-sm">
                    <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Flip
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  /* ─────────────── Info panel (captures + history) ───────── */
  const infoPanel = (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {/* Captured */}
      <div className="shrink-0 rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-white sm:text-sm">Captured pieces</h3>
          <Swords className="h-3.5 w-3.5 text-sky-300" />
        </div>
        {[
          { label: 'White', pieces: capturedPieces.whiteCaptures, dot: 'bg-sky-400' },
          { label: 'Black', pieces: capturedPieces.blackCaptures, dot: 'bg-rose-400' },
        ].map((g) => (
          <div key={g.label} className="mb-1.5 last:mb-0 rounded-xl border border-white/8 bg-black/20 px-2.5 py-1.5">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${g.dot}`} /> {g.label} captured
            </div>
            <div className="flex min-h-[22px] flex-wrap gap-1">
              {g.pieces.length === 0
                ? <span className="text-[10px] text-slate-500">—</span>
                : g.pieces.map((c, i) => (
                    <motion.span key={`${g.label}-${c}-${i}`} layout initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                      className="rounded-md border border-white/10 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {pieceIcon(c)}
                    </motion.span>
                  ))}
            </div>
          </div>
        ))}
      </div>

      {/* Move history */}
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
        <div className="mb-2 flex shrink-0 items-center justify-between">
          <h3 className="text-xs font-semibold text-white sm:text-sm">Move history</h3>
          <Trophy className="h-3.5 w-3.5 text-amber-300" />
        </div>
        <div ref={historyRef} className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
          {history.length === 0
            ? <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/20 p-3 text-center text-[11px] text-slate-400">No moves yet</div>
            : Array.from({ length: Math.ceil(history.length / 2) }).map((_, r) => (
                <motion.div key={r} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-[24px_1fr_1fr] items-center gap-1.5 rounded-lg border border-white/8 bg-black/20 px-2 py-1 text-[11px]">
                  <span className="text-slate-500">{r + 1}.</span>
                  <span className="font-medium text-white">{history[r * 2]?.san ?? ''}</span>
                  <span className="font-medium text-white">{history[r * 2 + 1]?.san ?? ''}</span>
                </motion.div>
              ))}
        </div>
      </div>
    </div>
  );

  /* ─────────────── Settings panel ────────────────────────── */
  const settingsPanel = (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">
      <div className="rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-white sm:text-sm">Game settings</h3>
          <User className="h-3.5 w-3.5 text-sky-300" />
        </div>

        <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-400">Opponent</label>
        <div className="mb-3 flex gap-1 rounded-xl bg-black/20 p-1">
          {(['human', 'computer'] as const).map((o) => (
            <button key={o} onClick={() => setOpponent(o)}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${opponent === o ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:text-white'}`}>
              {o === 'human' ? 'Local 1v1' : 'Computer'}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-400">Difficulty</label>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/20 p-1">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((lv) => {
            const active = difficulty === lv;
            return (
              <button key={lv} onClick={() => setDifficulty(lv)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${active ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:text-white'}`}>
                <span className={active ? 'text-slate-900' : diffMeta[lv].c}>{diffMeta[lv].l}</span>
              </button>
            );
          })}
        </div>
        {opponent === 'computer' && (
          <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
            {difficulty === 'easy' && 'Random moves — perfect for learning.'}
            {difficulty === 'medium' && 'Greedy captures with tactical awareness.'}
            {difficulty === 'hard' && 'Minimax search with positional evaluation.'}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
        <h3 className="mb-3 text-xs font-semibold text-white sm:text-sm">Actions</h3>
        <div className="flex flex-col gap-2">
          <button onClick={flipBoard}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15">
            <RotateCcw className="h-3.5 w-3.5" /> Flip board
          </button>
          <button onClick={resetGame}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-100">
            <RefreshCw className="h-3.5 w-3.5" /> New game
          </button>
        </div>
      </div>
    </div>
  );

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  /*                          RENDER                          */
  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  return (
    <div className="chess-root relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.14),_transparent_42%),linear-gradient(180deg,_#08111f_0%,_#0f172a_38%,_#111827_100%)] text-white">

      {/* ─── Header ─── */}
      <header className="z-10 flex shrink-0 items-center justify-between gap-2 border-b border-white/8 bg-white/5 px-3 py-2 backdrop-blur-xl sm:px-5 sm:py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg shadow-indigo-500/30 sm:h-9 sm:w-9">
            <img src={ChessLogo} alt="Chess logo" className="h-3.5 w-3.5 object-contain sm:h-4 sm:w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-xs font-semibold text-white sm:text-sm">Chess Arena</div>
            <div className="hidden text-[10px] text-slate-400 sm:block">
              {opponent === 'computer' ? `Vs computer · ${diffMeta[difficulty].l}` : 'Local 1v1'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium sm:px-3 sm:py-1 sm:text-xs ${status.over ? 'bg-amber-400/15 text-amber-100' : 'bg-emerald-400/15 text-emerald-100'}`}>
            {status.over ? 'Game over' : `${currentTurn}`}
          </span>
          {isThinking && (
            <span className="hidden items-center gap-1 rounded-full bg-sky-400/15 px-2.5 py-0.5 text-[10px] font-medium text-sky-100 sm:inline-flex">
              <Brain className="h-3 w-3" /> Thinking
            </span>
          )}
          {isCheck && !status.over && (
            <span className="rounded-full bg-red-400/15 px-2 py-0.5 text-[10px] font-medium text-red-200 sm:px-2.5">
              Check
            </span>
          )}

          {/* Desktop-only buttons */}
          <button onClick={flipBoard} className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/15 lg:inline-flex">
            <RotateCcw className="h-3.5 w-3.5" /> Flip
          </button>
          <button onClick={resetGame} className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-100 lg:inline-flex">
            <RefreshCw className="h-3.5 w-3.5" /> New
          </button>
        </div>
      </header>

      {/* ─── Desktop layout ─── */}
      <main className="hidden min-h-0 flex-1 gap-4 p-3 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5 lg:p-4">
        {/* Board */}
        <section className="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-2xl border border-white/8 bg-white/5 p-3 shadow-2xl shadow-slate-950/30 backdrop-blur-xl">
          <div className="flex w-full shrink-0 items-center justify-between gap-2 pb-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Swords className="h-3.5 w-3.5 text-sky-300" />
              <span>{status.over ? status.message : isCheck ? 'Check!' : 'Move freely'}</span>
            </div>
            {captureEvent && (
              <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] font-medium text-rose-100">
                {pieceName(captureEvent.captured)} captured
              </span>
            )}
          </div>
          <div className="flex w-full flex-1 items-center justify-center overflow-hidden">
            <div className="aspect-square w-full max-w-[min(100%,calc(100vh-140px))]">
              {boardWidget}
            </div>
          </div>
        </section>

        {/* Sidebar */}
        <aside className="flex min-h-0 flex-col gap-3">
          {/* Settings */}
          <div className="shrink-0 rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white">Settings</h3>
              <User className="h-3.5 w-3.5 text-sky-300" />
            </div>
            <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-400">Opponent</label>
            <div className="mb-2.5 flex gap-1 rounded-xl bg-black/20 p-1">
              {(['human', 'computer'] as const).map((o) => (
                <button key={o} onClick={() => setOpponent(o)}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${opponent === o ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:text-white'}`}>
                  {o === 'human' ? 'Local 1v1' : 'Computer'}
                </button>
              ))}
            </div>
            <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-400">Difficulty</label>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/20 p-1">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((lv) => (
                <button key={lv} onClick={() => setDifficulty(lv)}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${difficulty === lv ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:text-white'}`}>
                  <span className={difficulty === lv ? 'text-slate-900' : diffMeta[lv].c}>{diffMeta[lv].l}</span>
                </button>
              ))}
            </div>
            {opponent === 'computer' && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
                {difficulty === 'easy' && 'Random moves — great for learning.'}
                {difficulty === 'medium' && 'Greedy captures with tactics.'}
                {difficulty === 'hard' && 'Minimax search (depth 3).'}
              </p>
            )}
          </div>

          {/* Captured */}
          <div className="shrink-0 rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white">Captured</h3>
              <Swords className="h-3.5 w-3.5 text-sky-300" />
            </div>
            {[
              { label: 'White', pieces: capturedPieces.whiteCaptures, dot: 'bg-sky-400' },
              { label: 'Black', pieces: capturedPieces.blackCaptures, dot: 'bg-rose-400' },
            ].map((g) => (
              <div key={g.label} className="mb-1.5 last:mb-0 rounded-xl border border-white/8 bg-black/20 px-2 py-1.5">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400"><span className={`h-1.5 w-1.5 rounded-full ${g.dot}`} />{g.label}</div>
                <div className="flex min-h-[22px] flex-wrap gap-1">
                  {g.pieces.length === 0 ? <span className="text-[10px] text-slate-500">—</span> : g.pieces.map((c, i) => (
                    <motion.span key={`${g.label}-${c}-${i}`} layout initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                      className="rounded-md border border-white/10 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white">{pieceIcon(c)}</motion.span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* History */}
          <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/8 bg-white/5 p-3 backdrop-blur">
            <div className="mb-2 flex shrink-0 items-center justify-between">
              <h3 className="text-xs font-semibold text-white">Moves</h3>
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
            </div>
            <div ref={historyRef} className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
              {history.length === 0
                ? <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/20 p-3 text-center text-[10px] text-slate-400">No moves yet</div>
                : Array.from({ length: Math.ceil(history.length / 2) }).map((_, r) => (
                    <motion.div key={r} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-[20px_1fr_1fr] items-center gap-1 rounded-lg border border-white/8 bg-black/20 px-2 py-0.5 text-[10px]">
                      <span className="text-slate-500">{r + 1}.</span>
                      <span className="font-medium text-white">{history[r * 2]?.san ?? ''}</span>
                      <span className="font-medium text-white">{history[r * 2 + 1]?.san ?? ''}</span>
                    </motion.div>
                  ))}
            </div>
          </div>
        </aside>
      </main>

      {/* ─── Mobile layout ─── */}
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        {/* Tab content */}
        <div className="min-h-0 flex-1 overflow-hidden p-2 sm:p-3">
          <AnimatePresence mode="wait">
            {mobileTab === 'board' && (
              <motion.div key="board" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.18 }}
                className="flex h-full flex-col items-center justify-center">
                {/* Status bar */}
                <div className="mb-1.5 flex w-full shrink-0 items-center justify-between px-1 text-[10px] sm:mb-2 sm:text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <Swords className="h-3 w-3 text-sky-300" />
                    <span>{status.over ? status.message : isCheck ? 'Check!' : 'Your move'}</span>
                  </div>
                  {isThinking && <span className="flex items-center gap-1 text-sky-200"><Brain className="h-3 w-3" /> Thinking</span>}
                </div>
                {/* Board */}
                <div className="flex w-full flex-1 items-center justify-center overflow-hidden">
                  <div className="aspect-square w-full max-w-[min(100%,calc(100dvh-130px))]">
                    {boardWidget}
                  </div>
                </div>
              </motion.div>
            )}

            {mobileTab === 'info' && (
              <motion.div key="info" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}
                className="h-full">{infoPanel}</motion.div>
            )}

            {mobileTab === 'settings' && (
              <motion.div key="settings" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}
                className="h-full">{settingsPanel}</motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom tab bar */}
        <nav className="z-10 flex shrink-0 items-center justify-around border-t border-white/8 bg-slate-900/90 backdrop-blur-xl">
          {([
            { key: 'board' as MobileTab, icon: <Sparkles className="h-4 w-4" />, label: 'Board' },
            { key: 'info' as MobileTab, icon: <History className="h-4 w-4" />, label: 'Info' },
            { key: 'settings' as MobileTab, icon: <Settings className="h-4 w-4" />, label: 'Settings' },
          ]).map((tab) => (
            <button key={tab.key} onClick={() => setMobileTab(tab.key)}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition sm:py-3 ${
                mobileTab === tab.key ? 'text-sky-300' : 'text-slate-400'
              }`}>
              {tab.icon}
              <span>{tab.label}</span>
              {mobileTab === tab.key && (
                <motion.span layoutId="tabIndicator"
                  className="absolute top-0 left-1/4 right-1/4 h-0.5 rounded-full bg-sky-400" />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* ─── Capture toast ─── */}
      <AnimatePresence>
        {captureEvent && (
          <motion.div initial={{ opacity: 0, y: -12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none fixed right-3 top-14 z-50 rounded-2xl border border-white/10 bg-slate-950/90 px-3 py-2 text-white shadow-2xl shadow-black/30 backdrop-blur-xl sm:right-4 sm:top-16 sm:px-3.5 sm:py-2.5">
            <div className="flex items-center gap-2">
              <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 0.7, repeat: Infinity }}
                className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-orange-400 text-slate-950 sm:h-8 sm:w-8">
                <Sword className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </motion.div>
              <div>
                <div className="text-[9px] uppercase tracking-[0.2em] text-slate-400 sm:text-[10px]">Capture</div>
                <div className="text-[11px] font-medium sm:text-xs">{pieceName(captureEvent.captured)} · {captureEvent.san}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Non-checkmate game-over overlay ─── */}
      <AnimatePresence>
        {status.over && status.reason !== 'checkmate' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="mx-4 rounded-3xl border border-white/10 bg-white/10 p-5 text-center text-white shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-6">
              <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-amber-300 sm:h-10 sm:w-10" />
              <h2 className="text-lg font-semibold sm:text-xl">Game finished</h2>
              <p className="mt-1 text-xs text-slate-200 sm:text-sm">{status.message}</p>
              <button onClick={resetGame}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-slate-100 sm:mt-4 sm:text-sm">
                <Sword className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Play again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
