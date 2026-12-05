const SIZE = 8;
const SIDES = Object.freeze(["white", "black"]);
const TYPES = "pnbrqk";
const VALUES = Object.freeze({ p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 });
const PROMOTIONS = Object.freeze(["q", "r", "b", "n"]);
const START = Object.freeze([
  ["r","n","b","q","k","b","n","r"],
  Array(8).fill("p"), Array(8).fill(null), Array(8).fill(null),
  Array(8).fill(null), Array(8).fill(null), Array(8).fill("P"),
  ["R","N","B","Q","K","B","N","R"]
]);

const sideOf = piece => !piece ? null : piece === piece.toUpperCase() ? "white" : "black";
const typeOf = piece => piece?.toLowerCase() ?? null;
const inside = (row, col) => row >= 0 && row < SIZE && col >= 0 && col < SIZE;
const opposite = side => side === "white" ? "black" : "white";
const cloneBoard = board => board.map(row => [...row]);
const square = (row, col) => Object.freeze({ row, col });
const sameSquare = (a, b) => a.row === b.row && a.col === b.col;
const freezeState = state => Object.freeze({
  board: Object.freeze(state.board.map(row => Object.freeze([...row]))),
  turn: state.turn,
  castling: Object.freeze({
    white: Object.freeze({ ...state.castling.white }),
    black: Object.freeze({ ...state.castling.black })
  }),
  enPassant: state.enPassant ? square(state.enPassant.row, state.enPassant.col) : null,
  halfmove: state.halfmove,
  fullmove: state.fullmove
});

function validateState(state) {
  if (!state || !Array.isArray(state.board) || state.board.length !== SIZE ||
      state.board.some(row => !Array.isArray(row) || row.length !== SIZE ||
        row.some(piece => piece !== null && (typeof piece !== "string" || piece.length !== 1 || !TYPES.includes(piece.toLowerCase())))) ||
      !SIDES.includes(state.turn) || !state.castling || !state.castling.white || !state.castling.black ||
      ["white", "black"].some(side => ["kingSide", "queenSide"].some(key => typeof state.castling[side][key] !== "boolean")) ||
      (state.enPassant !== null && state.enPassant !== undefined &&
        (!Number.isInteger(state.enPassant.row) || !Number.isInteger(state.enPassant.col) || !inside(state.enPassant.row, state.enPassant.col))) ||
      !Number.isSafeInteger(state.halfmove) || state.halfmove < 0 ||
      !Number.isSafeInteger(state.fullmove) || state.fullmove < 1)
    throw new TypeError("Invalid chess state.");
  return state;
}

export function createInitialChessState() {
  return freezeState({
    board: START.map(row => [...row]), turn: "white",
    castling: { white: { kingSide: true, queenSide: true }, black: { kingSide: true, queenSide: true } },
    enPassant: null, halfmove: 0, fullmove: 1
  });
}

function locateKing(board, side) {
  const king = side === "white" ? "K" : "k";
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++)
    if (board[row][col] === king) return { row, col };
  return null;
}

function isSquareAttacked(board, row, col, bySide) {
  const pawnRow = row + (bySide === "white" ? 1 : -1);
  const pawn = bySide === "white" ? "P" : "p";
  for (const dc of [-1, 1]) if (inside(pawnRow, col + dc) && board[pawnRow][col + dc] === pawn) return true;
  const knight = bySide === "white" ? "N" : "n";
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])
    if (inside(row + dr, col + dc) && board[row + dr][col + dc] === knight) return true;
  const king = bySide === "white" ? "K" : "k";
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++)
    if ((dr || dc) && inside(row + dr, col + dc) && board[row + dr][col + dc] === king) return true;
  const rays = [
    [-1,0,"rq"],[1,0,"rq"],[0,-1,"rq"],[0,1,"rq"],
    [-1,-1,"bq"],[-1,1,"bq"],[1,-1,"bq"],[1,1,"bq"]
  ];
  for (const [dr, dc, allowed] of rays) {
    let r = row + dr, c = col + dc;
    while (inside(r, c)) {
      const piece = board[r][c];
      if (piece) {
        if (sideOf(piece) === bySide && allowed.includes(typeOf(piece))) return true;
        break;
      }
      r += dr; c += dc;
    }
  }
  return false;
}

export function isChessInCheck(value, side = value?.turn) {
  const state = validateState(value);
  if (!SIDES.includes(side)) throw new TypeError("Invalid chess side.");
  const king = locateKing(state.board, side);
  if (!king) throw new TypeError(`The ${side} king is missing.`);
  return isSquareAttacked(state.board, king.row, king.col, opposite(side));
}

function addPawnMove(moves, from, to, piece, extra = {}) {
  const promotionRow = sideOf(piece) === "white" ? 0 : 7;
  if (to.row === promotionRow) {
    for (const promotion of PROMOTIONS) moves.push({ from, to, promotion, ...extra });
  } else moves.push({ from, to, ...extra });
}

function pseudoMoves(state) {
  const { board, turn, castling, enPassant } = state;
  const moves = [];
  const push = (from, to, extra = {}) => moves.push({ from: square(...from), to: square(...to), ...extra });
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) {
    const piece = board[row][col];
    if (!piece || sideOf(piece) !== turn) continue;
    const type = typeOf(piece), from = [row, col], forward = turn === "white" ? -1 : 1;
    if (type === "p") {
      const one = row + forward;
      if (inside(one, col) && !board[one][col]) {
        addPawnMove(moves, square(row, col), square(one, col), piece);
        const start = turn === "white" ? 6 : 1, two = row + forward * 2;
        if (row === start && !board[two][col]) push(from, [two, col]);
      }
      for (const dc of [-1, 1]) {
        const r = row + forward, c = col + dc;
        if (!inside(r, c)) continue;
        if (board[r][c] && sideOf(board[r][c]) !== turn) addPawnMove(moves, square(row, col), square(r, c), piece);
        else if (enPassant && enPassant.row === r && enPassant.col === c &&
                 board[row][c] === (turn === "white" ? "p" : "P")) push(from, [r, c], { enPassant: true });
      }
    } else if (type === "n") {
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const r=row+dr,c=col+dc;
        if (inside(r,c) && (!board[r][c] || sideOf(board[r][c]) !== turn)) push(from,[r,c]);
      }
    } else if (["b", "r", "q"].includes(type)) {
      const dirs = [];
      if (type !== "r") dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
      if (type !== "b") dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      for (const [dr,dc] of dirs) {
        let r=row+dr,c=col+dc;
        while (inside(r,c)) {
          if (!board[r][c]) push(from,[r,c]);
          else { if (sideOf(board[r][c]) !== turn) push(from,[r,c]); break; }
          r+=dr;c+=dc;
        }
      }
    } else if (type === "k") {
      for (let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) {
        if (!(dr||dc)) continue;
        const r=row+dr,c=col+dc;
        if (inside(r,c) && (!board[r][c] || sideOf(board[r][c]) !== turn)) push(from,[r,c]);
      }
      const home = turn === "white" ? 7 : 0, enemy = opposite(turn);
      if (row === home && col === 4 && !isSquareAttacked(board, home, 4, enemy)) {
        if (castling[turn].kingSide && board[home][7] === (turn === "white" ? "R" : "r") &&
            !board[home][5] && !board[home][6] && !isSquareAttacked(board,home,5,enemy) && !isSquareAttacked(board,home,6,enemy))
          push(from,[home,6],{ castle:"kingSide" });
        if (castling[turn].queenSide && board[home][0] === (turn === "white" ? "R" : "r") &&
            !board[home][1] && !board[home][2] && !board[home][3] &&
            !isSquareAttacked(board,home,3,enemy) && !isSquareAttacked(board,home,2,enemy))
          push(from,[home,2],{ castle:"queenSide" });
      }
    }
  }
  return moves;
}

function applyUnchecked(state, move) {
  const board = cloneBoard(state.board), piece = board[move.from.row][move.from.col];
  const captured = move.enPassant ? board[move.from.row][move.to.col] : board[move.to.row][move.to.col];
  board[move.from.row][move.from.col] = null;
  if (move.enPassant) board[move.from.row][move.to.col] = null;
  board[move.to.row][move.to.col] = move.promotion ? (sideOf(piece) === "white" ? move.promotion.toUpperCase() : move.promotion) : piece;
  if (move.castle) {
    const row = move.from.row;
    if (move.castle === "kingSide") { board[row][5] = board[row][7]; board[row][7] = null; }
    else { board[row][3] = board[row][0]; board[row][0] = null; }
  }
  const rights = {
    white: { ...state.castling.white }, black: { ...state.castling.black }
  };
  const revokeRook = (side, row, col) => {
    const home = side === "white" ? 7 : 0;
    if (row !== home) return;
    if (col === 0) rights[side].queenSide = false;
    if (col === 7) rights[side].kingSide = false;
  };
  if (typeOf(piece) === "k") rights[state.turn] = { kingSide:false, queenSide:false };
  if (typeOf(piece) === "r") revokeRook(state.turn, move.from.row, move.from.col);
  if (typeOf(captured) === "r") revokeRook(opposite(state.turn), move.to.row, move.to.col);
  const enPassant = typeOf(piece) === "p" && Math.abs(move.to.row - move.from.row) === 2
    ? { row:(move.to.row + move.from.row)/2, col:move.from.col } : null;
  return freezeState({
    board, turn:opposite(state.turn), castling:rights, enPassant,
    halfmove:typeOf(piece) === "p" || captured ? 0 : state.halfmove + 1,
    fullmove:state.fullmove + (state.turn === "black" ? 1 : 0)
  });
}

export function getLegalChessMoves(value, from = null) {
  const state = validateState(value), candidates = pseudoMoves(state);
  const legal = candidates.filter(move => {
    const next = applyUnchecked(state, move), king = locateKing(next.board, state.turn);
    return king && !isSquareAttacked(next.board, king.row, king.col, opposite(state.turn));
  }).filter(move => !from || sameSquare(move.from, from));
  return Object.freeze(legal.map(move => Object.freeze({
    from:square(move.from.row,move.from.col), to:square(move.to.row,move.to.col),
    ...(move.promotion ? {promotion:move.promotion} : {}),
    ...(move.castle ? {castle:move.castle} : {}),
    ...(move.enPassant ? {enPassant:true} : {})
  })));
}

export function applyChessMove(value, proposed) {
  const state = validateState(value);
  if (!proposed?.from || !proposed?.to) throw new TypeError("A chess move requires from and to squares.");
  const legal = getLegalChessMoves(state);
  const move = legal.find(item => sameSquare(item.from, proposed.from) && sameSquare(item.to, proposed.to) &&
    (item.promotion ?? null) === (proposed.promotion ?? null));
  if (!move) throw new TypeError("Illegal chess move.");
  return applyUnchecked(state, move);
}

export function getChessGameStatus(value) {
  const state = validateState(value), check = isChessInCheck(state, state.turn), moves = getLegalChessMoves(state);
  if (moves.length) return Object.freeze({ status:"active", turn:state.turn, inCheck:check, legalMoveCount:moves.length });
  if (check) return Object.freeze({ status:"checkmate", winner:opposite(state.turn), loser:state.turn, inCheck:true, legalMoveCount:0 });
  return Object.freeze({ status:"stalemate", winner:null, inCheck:false, legalMoveCount:0 });
}

function insufficientMaterial(board) {
  const pieces=[];
  for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
    const piece=board[row][col]; if(piece && typeOf(piece)!=="k") pieces.push({piece,row,col});
  }
  if (!pieces.length) return true;
  if (pieces.length===1 && ["b","n"].includes(typeOf(pieces[0].piece))) return true;
  if (pieces.every(x=>typeOf(x.piece)==="b")) {
    const colors=new Set(pieces.map(x=>(x.row+x.col)%2));
    return colors.size===1;
  }
  return false;
}

export function getChessDrawReason(value) {
  const state=validateState(value), status=getChessGameStatus(state);
  if(status.status==="checkmate") return null;
  if(status.status==="stalemate") return "stalemate";
  if(state.halfmove>=100) return "fifty-move-rule";
  if(insufficientMaterial(state.board)) return "insufficient-material";
  return null;
}

function evaluate(state, perspective) {
  let score=0;
  for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
    const piece=state.board[row][col]; if(!piece) continue;
    const side=sideOf(piece), sign=side===perspective?1:-1, type=typeOf(piece);
    score += sign*VALUES[type];
    const center=(3.5-Math.abs(3.5-row))+(3.5-Math.abs(3.5-col));
    if(type==="p") score += sign*(side==="white"?6-row:row-1)*7;
    if(["n","b"].includes(type)) score += sign*center*5;
    if(type==="q") score += sign*center*2;
  }
  return score;
}
function minimax(state, depth, alpha, beta, perspective) {
  const status=getChessGameStatus(state);
  if(status.status==="checkmate") return {score:status.winner===perspective?100000+depth:-100000-depth,move:null};
  if(status.status==="stalemate" || getChessDrawReason(state)) return {score:0,move:null};
  if(depth===0) return {score:evaluate(state,perspective),move:null};
  const moves=getLegalChessMoves(state), maximizing=state.turn===perspective;
  let best={score:maximizing?-Infinity:Infinity,move:null};
  for(const move of moves) {
    const child=applyUnchecked(state,move), result=minimax(child,depth-1,alpha,beta,perspective);
    if((maximizing&&result.score>best.score)||(!maximizing&&result.score<best.score)) best={score:result.score,move};
    if(maximizing) alpha=Math.max(alpha,best.score); else beta=Math.min(beta,best.score);
    if(beta<=alpha) break;
  }
  return best;
}

export function chooseHermitChessMove(value, {depth=2} = {}) {
  const state=validateState(value);
  if(!Number.isInteger(depth)||depth<1||depth>3) throw new RangeError("Search depth must be between 1 and 3.");
  const status=getChessGameStatus(state);
  if(status.status==="checkmate"||status.status==="stalemate"||getChessDrawReason(state))
    return Object.freeze({status:"game-over",move:null,reason:status.status==="checkmate"?"Checkmate.":"The position is drawn or has no legal moves."});
  const result=minimax(state,depth,-Infinity,Infinity,state.turn);
  if(!result.move) return Object.freeze({status:"no-move",move:null,reason:"No legal move is available."});
  const move=Object.freeze({...result.move});
  const captured=state.board[move.to.row][move.to.col];
  const reason=move.promotion?"I can promote this pawn and increase its power."
    :move.castle?"Castling moves my king toward safety while developing the rook."
    :captured?`I can win material by capturing the opposing ${typeOf(captured)}.`
    :status.inCheck?"I must answer the check while preserving the position."
    :"This move balances material, king safety, and central control.";
  return Object.freeze({status:"chosen",move,reason,score:result.score,depth});
}
