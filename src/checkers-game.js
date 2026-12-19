const SIZE = 8;
const SIDES = Object.freeze(["red", "black"]);
const PROMOTION_ROW = Object.freeze({ red: 7, black: 0 });
const FORWARD = Object.freeze({ red: 1, black: -1 });
const PIECE = Object.freeze({ red: "r", black: "b" });

function sideOf(piece) { return piece?.toLowerCase() === "r" ? "red" : piece?.toLowerCase() === "b" ? "black" : null; }
function inside(row, col) { return row >= 0 && row < SIZE && col >= 0 && col < SIZE; }
function cloneBoard(board) { return board.map(row => [...row]); }
function sameSquare(a, b) { return a.row === b.row && a.col === b.col; }
function moveKey(move) { return [move.from.row, move.from.col, move.to.row, move.to.col, ...move.captures.flatMap(p => [p.row,p.col])].join(":"); }
function freezeMove(move) {
  return Object.freeze({ from: Object.freeze({...move.from}), to: Object.freeze({...move.to}),
    captures: Object.freeze(move.captures.map(p => Object.freeze({...p}))) });
}
function directions(piece) {
  if (piece === "R" || piece === "B") return [-1, 1];
  return [FORWARD[sideOf(piece)]];
}
function captureSequences(board, row, col, piece, origin = {row,col}, captures = []) {
  const side = sideOf(piece), sequences = [];
  for (const dr of directions(piece)) for (const dc of [-1, 1]) {
    const middle = { row: row + dr, col: col + dc };
    const landing = { row: row + dr * 2, col: col + dc * 2 };
    if (!inside(landing.row, landing.col) || !inside(middle.row, middle.col) ||
        sideOf(board[middle.row][middle.col]) !== (side === "red" ? "black" : "red") ||
        board[landing.row][landing.col] !== null) continue;
    const next = cloneBoard(board);
    next[row][col] = null;
    next[middle.row][middle.col] = null;
    const promoted = piece === PIECE[side] && landing.row === PROMOTION_ROW[side];
    next[landing.row][landing.col] = promoted ? piece.toUpperCase() : piece;
    const taken = [...captures, middle];
    if (promoted) sequences.push({ from: origin, to: landing, captures: taken });
    else {
      const continuations = captureSequences(next, landing.row, landing.col, piece, origin, taken);
      if (continuations.length) sequences.push(...continuations);
      else sequences.push({ from: origin, to: landing, captures: taken });
    }
  }
  return sequences;
}
function allCaptures(board, side) {
  const result = [];
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) {
    const piece = board[row][col];
    if (sideOf(piece) === side) result.push(...captureSequences(board, row, col, piece));
  }
  return result;
}
function quietMoves(board, side) {
  const result=[];
  for(let row=0;row<SIZE;row++) for(let col=0;col<SIZE;col++) {
    const piece=board[row][col];
    if(sideOf(piece)!==side) continue;
    for(const dr of directions(piece)) for(const dc of [-1,1]) {
      const to={row:row+dr,col:col+dc};
      if(inside(to.row,to.col)&&board[to.row][to.col]===null)
        result.push({from:{row,col},to,captures:[]});
    }
  }
  return result;
}
function normalizeState(state) {
  let valid = Boolean(state && Array.isArray(state.board) && state.board.length === SIZE &&
    SIDES.includes(state.turn) && Number.isSafeInteger(state.ply) && state.ply >= 0);
  if (valid) {
    for (let rowIndex = 0; rowIndex < SIZE && valid; rowIndex++) {
      const rowDescriptor = Object.getOwnPropertyDescriptor(state.board, String(rowIndex));
      if (!rowDescriptor || !("value" in rowDescriptor) ||
          !Array.isArray(rowDescriptor.value) || rowDescriptor.value.length !== SIZE) {
        valid = false;
        break;
      }
      const row = rowDescriptor.value;
      for (let colIndex = 0; colIndex < SIZE; colIndex++) {
        const cellDescriptor = Object.getOwnPropertyDescriptor(row, String(colIndex));
        if (!cellDescriptor || !("value" in cellDescriptor) ||
            (cellDescriptor.value !== null && !["r", "R", "b", "B"].includes(cellDescriptor.value))) {
          valid = false;
          break;
        }
      }
    }
  }
  if (!valid) throw new TypeError("Invalid checkers state.");
  return state;
}
export function createInitialCheckersState() {
  const board=Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  for(let row=0;row<3;row++) for(let col=0;col<SIZE;col++) if((row+col)%2===1) board[row][col]="r";
  for(let row=5;row<8;row++) for(let col=0;col<SIZE;col++) if((row+col)%2===1) board[row][col]="b";
  return Object.freeze({board:Object.freeze(board.map(row=>Object.freeze(row))),turn:"red",ply:0});
}
export function getLegalCheckersMoves(value) {
  const state=normalizeState(value), captures=allCaptures(state.board,state.turn);
  const moves=captures.length?captures:quietMoves(state.board,state.turn);
  return Object.freeze(moves.map(freezeMove));
}
export function applyCheckersMove(value, proposed) {
  const state=normalizeState(value);
  const legal=getLegalCheckersMoves(state);
  const key=proposed&&proposed.from&&proposed.to
    ? [proposed.from.row,proposed.from.col,proposed.to.row,proposed.to.col,...(Array.isArray(proposed.captures)?proposed.captures.flatMap(p=>[p.row,p.col]):[])].join(":") : "";
  const move=legal.find(item=>moveKey(item)===key);
  if(!move) throw new TypeError("Illegal checkers move.");
  const board=cloneBoard(state.board), piece=board[move.from.row][move.from.col];
  board[move.from.row][move.from.col]=null;
  for(const captured of move.captures) board[captured.row][captured.col]=null;
  board[move.to.row][move.to.col]=(piece==="r"&&move.to.row===7)||(piece==="b"&&move.to.row===0)?piece.toUpperCase():piece;
  return Object.freeze({board:Object.freeze(board.map(row=>Object.freeze(row))),turn:state.turn==="red"?"black":"red",ply:state.ply+1});
}
export function getCheckersWinner(value) {
  const state=normalizeState(value);
  let red=0,black=0;
  for(const row of state.board) for(const piece of row) { if(sideOf(piece)==="red")red++; if(sideOf(piece)==="black")black++; }
  if(!red)return "black";
  if(!black)return "red";
  return getLegalCheckersMoves(state).length===0?(state.turn==="red"?"black":"red"):null;
}
function evaluate(state, perspective) {
  let score=0;
  for(let row=0;row<SIZE;row++) for(let col=0;col<SIZE;col++) {
    const piece=state.board[row][col]; if(!piece)continue;
    const side=sideOf(piece), sign=side===perspective?1:-1, king=piece===piece.toUpperCase();
    score+=sign*(king?175:100);
    if(!king) score+=sign*(side==="red"?row:7-row)*3;
    if(row>=2&&row<=5&&col>=2&&col<=5)score+=sign*5;
    if(col===0||col===7)score+=sign*2;
  }
  return score;
}
function search(state, depth, alpha, beta, perspective) {
  const winner=getCheckersWinner(state);
  if(winner)return {score:winner===perspective?100000+depth:-100000-depth,move:null};
  if(depth===0)return {score:evaluate(state,perspective),move:null};
  const moves=getLegalCheckersMoves(state);
  const maximizing=state.turn===perspective;
  let best={score:maximizing?-Infinity:Infinity,move:null};
  for(const move of moves) {
    const child=applyCheckersMove(state,move);
    const result=search(child,depth-1,alpha,beta,perspective);
    if((maximizing&&result.score>best.score)||(!maximizing&&result.score<best.score))best={score:result.score,move};
    if(maximizing)alpha=Math.max(alpha,best.score);else beta=Math.min(beta,best.score);
    if(beta<=alpha)break;
  }
  return best;
}
export function chooseHermitCheckersMove(state,{depth=5}={}) {
  normalizeState(state);
  if(!Number.isInteger(depth)||depth<1||depth>8)throw new RangeError("Search depth must be between 1 and 8.");
  if(getCheckersWinner(state))return Object.freeze({status:"game-over",move:null,reason:"The game has ended."});
  const result=search(state,depth,-Infinity,Infinity,state.turn);
  if(!result.move)return Object.freeze({status:"no-move",move:null,reason:"No legal move is available."});
  const move=freezeMove(result.move);
  const captures=move.captures.length;
  const piece=state.board[move.from.row][move.from.col];
  const reason=captures?captures>1?"I found a sequence that captures multiple pieces.":"I can capture an opposing piece, so I must take it."
    :piece===piece.toUpperCase()?"My king can move in either direction; this keeps the position active."
    :"I am advancing a piece while weighing central control and the safety of my formation.";
  return Object.freeze({status:"chosen",move,reason,score:result.score,depth});
}
