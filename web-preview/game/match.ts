import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'

export type { Color, PieceSymbol, Square }
export type Man = Readonly<{ id: string, square: Square, color: Color, type: PieceSymbol }>
export type Step = Readonly<{ from: Square, to: Square, promotion?: PieceSymbol }>
type Entry = Step & Readonly<{ color: Color, number: number, san: string, captured?: PieceSymbol }>

function outcome(chess: Chess, occurrences: number) {
  if (chess.isCheckmate()) return 'mate'
  if (chess.isStalemate()) return 'stalemate'
  if (chess.isInsufficientMaterial()) return 'material'
  if (occurrences >= 3) return 'repetition'
  if (chess.isDrawByFiftyMoves()) return 'fifty'
  return null
}

function snapshot(chess: Chess, ids: Map<Square, string>, history: readonly Entry[], seen: Map<string, number>) {
  const men = chess.board().flatMap(row => row.flatMap(p =>
    p ? [Object.freeze({ ...p, id: ids.get(p.square) ?? p.square })] : []))
  const turn = chess.turn()
  // chess.js 1.4 hashes a pinned en-passant pawn as having a capture right.
  // Its default FEN correctly includes the target only if the capture is legal.
  const fen = chess.fen()
  const key = fen.split(' ', 4).join(' ')
  const occurrences = (seen.get(key) ?? 0) + 1
  const check = chess.isCheck() ? men.find(m => m.type === 'k' && m.color === turn)!.square : null
  const position = Object.freeze({
    turn, fen, men: Object.freeze(men), history: Object.freeze(history),
    check,
    checkers: Object.freeze(check ? chess.attackers(check, turn === 'w' ? 'b' : 'w') : []),
    result: outcome(chess, occurrences),
  })
  seen.set(key, occurrences)
  return position
}
export type Position = ReturnType<typeof snapshot>
export type Transaction = Readonly<{ before: Position, after: Position, move: Entry }>

// Object identity pins an intent to one exact ply and game, even after a reset to identical FEN.
export class Match {
  #chess: Chess
  #position: Position
  #seen = new Map<string, number>()

  constructor(fen?: string) {
    this.#chess = new Chess(fen)
    this.#position = snapshot(this.#chess, new Map(), [], this.#seen)
  }

  get position() { return this.#position }

  legalMoves(square: Square) {
    if (this.position.result) return []
    return this.#chess.moves({ square, verbose: true })
      .filter(m => m.captured !== 'k')
      .map(({ from, to, promotion, captured }) => ({ from, to, promotion, captured }))
  }

  commit(before: Position, step: Step): Transaction | null {
    if (before !== this.position) return null
    const { from, to, promotion } = step
    if (!this.legalMoves(from).some(m => m.to === to && m.promotion === promotion)) return null

    const ids = new Map(before.men.map(m => [m.square, m.id]))
    const number = this.#chess.moveNumber()
    const played = this.#chess.move({ from, to, promotion })
    try {
      ids.set(to, ids.get(from)!)
      if (played.isKingsideCastle() || played.isQueensideCastle()) {
        const [start, end] = played.isKingsideCastle() ? ['h', 'f'] : ['a', 'd']
        ids.set((end + from[1]) as Square, ids.get((start + from[1]) as Square)!)
      }
      const { color, san, captured } = played
      const move = Object.freeze({ from, to, promotion, number, san, color, captured })
      const after = snapshot(this.#chess, ids, [...before.history, move], this.#seen)
      this.#position = after
      return Object.freeze({ before, after, move })
    } catch (error) {
      this.#chess.undo()
      throw error
    }
  }
}
