import {createInitialChessState,getLegalChessMoves,applyChessMove,getChessGameStatus,getChessDrawReason,chooseHermitChessMove} from "../src/chess-game.js";
const $=id=>document.getElementById(id);
let state=createInitialChessState(),selected=null,history=[],depth=2,pendingPromotion=null;
const glyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const same=(a,b)=>a.row===b.row&&a.col===b.col;
const algebraic=s=>String.fromCharCode(65+s.col)+(8-s.row);
const describe=m=>algebraic(m.from)+"–"+algebraic(m.to)+(m.promotion?"="+m.promotion.toUpperCase():"")+(m.castle?" O-O":"");
function status(){const game=getChessGameStatus(state),draw=getChessDrawReason(state);return {game,draw,over:game.status==="checkmate"||game.status==="stalemate"||Boolean(draw)}}
function render(){
 const board=$("board"),moves=getLegalChessMoves(state),options=selected?moves.filter(m=>same(m.from,selected)):[];
 board.replaceChildren();
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  const cell=document.createElement("button");cell.type="button";cell.className="square "+((r+c)%2?"dark":"light");
  const target=options.some(m=>same(m.to,{row:r,col:c}));
  if(target)cell.classList.add(moves.some(m=>same(m.from,selected)&&same(m.to,{row:r,col:c})&&state.board[r][c])?"capture":"target");
  if(selected&&same(selected,{row:r,col:c}))cell.classList.add("selected");
  const piece=state.board[r][c],coord=algebraic({row:r,col:c});
  const pieceLabel=piece?(piece===piece.toUpperCase()?"white ":"black ")+({p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"}[piece.toLowerCase()]):"empty";
  cell.setAttribute("aria-label",coord+", "+pieceLabel+(target?", legal destination":""));
  if(piece){const token=document.createElement("span");token.className="piece "+(piece===piece.toUpperCase()?"white":"black");token.textContent=glyph[piece];token.setAttribute("aria-hidden","true");cell.append(token)}
  cell.addEventListener("click",()=>click(r,c));board.append(cell);
 }
 const {game,draw,over}=status();
 $("status").textContent=game.status==="checkmate"?(game.winner==="white"?"You win by checkmate!":"Hermit wins by checkmate!") : game.status==="stalemate"?"Draw by stalemate.":draw?"Draw: "+draw.replaceAll("-"," ")+".":state.turn==="white"?"Your turn. Select a white piece.":"Hermit is considering the position…";
 $("detail").textContent=over?"Game over. Start a new game to play again.":game.inCheck?(state.turn==="white"?"Your king is in check.":"Hermit's king is in check."):"Legal destinations are highlighted. Select a destination to move.";
 $("history").replaceChildren();for(const item of history){const li=document.createElement("li");li.textContent=item;$("history").append(li)}
}
function click(row,col){
 if(state.turn!=="white"||status().over||pendingPromotion)return;
 const target={row,col},moves=getLegalChessMoves(state);
 if(selected){
  const candidates=moves.filter(m=>same(m.from,selected)&&same(m.to,target));
  if(candidates.length){
   if(candidates.some(m=>m.promotion)){pendingPromotion=candidates;$("promotion").hidden=false;$("promotion-piece").value="q";$("detail").textContent="Choose the piece for your promotion.";return}
   commit(candidates[0],"You");selected=null;render();if(!status().over)setTimeout(hermitTurn,250);return;
  }
 }
 if(state.board[row][col]&&state.board[row][col]===state.board[row][col].toUpperCase()&&state.board[row][col]!=="")selected=target;else selected=null;
 render();
}
function commit(move,who){state=applyChessMove(state,move);history.push(who+": "+describe(move));selected=null;render()}
function hermitTurn(){
 if(state.turn!=="black"||status().over)return;
 $("status").textContent="Hermit is thinking…";$("reason").textContent="I am evaluating legal continuations and checking the king-safety consequences.";
 const decision=chooseHermitChessMove(state,{depth});
 if(decision.status!=="chosen")return;
 $("reason").textContent=decision.reason;$("analysis").textContent="Search depth: "+decision.depth+" plies · Position score: "+decision.score;
 commit(decision.move,"Hermit");
}
$("promotion-confirm").addEventListener("click",()=>{if(!pendingPromotion)return;const choice=$("promotion-piece").value,move=pendingPromotion.find(m=>m.promotion===choice);pendingPromotion=null;$("promotion").hidden=true;if(move){commit(move,"You");if(!status().over)setTimeout(hermitTurn,250)}});
$("promotion-cancel").addEventListener("click",()=>{pendingPromotion=null;$("promotion").hidden=true;$("detail").textContent="Promotion cancelled. Choose another legal move.";render()});
$("difficulty").addEventListener("change",event=>{depth=Number(event.target.value);$("analysis").textContent="Search depth: "+depth+" plies. The next Hermit move will use this strength."});
$("new-game").addEventListener("click",()=>{state=createInitialChessState();selected=null;history=[];pendingPromotion=null;$("promotion").hidden=true;$("reason").textContent="A fresh board. I will develop pieces, protect my king, and look for tactical opportunities.";$("analysis").textContent="Search depth: "+depth+" plies";render()});
$("hint").addEventListener("click",()=>{if(state.turn!=="white"||status().over||pendingPromotion)return;const decision=chooseHermitChessMove(state,{depth:2});$("reason").textContent=decision.status==="chosen"?"If I were playing this position, I would consider "+describe(decision.move)+". "+decision.reason:"There is no hint available for this position.";$("analysis").textContent="Hint only; your turn remains yours."});
render();
