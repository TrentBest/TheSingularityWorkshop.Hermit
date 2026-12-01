import {createInitialCheckersState,getLegalCheckersMoves,applyCheckersMove,getCheckersWinner,chooseHermitCheckersMove} from "../src/checkers-game.js";
const $=id=>document.getElementById(id);let state=createInitialCheckersState(),selected=null,history=[],depth=5;
function same(a,b){return a.row===b.row&&a.col===b.col}
function legalFrom(square){return getLegalCheckersMoves(state).filter(m=>same(m.from,square))}
function describe(move){const p=n=>String.fromCharCode(65+n.col)+(8-n.row);return p(move.from)+"–"+p(move.to)+(move.captures.length?" ×"+move.captures.length:"")}
function render(){
 const board=$("board"),moves=getLegalCheckersMoves(state),options=selected?moves.filter(m=>same(m.from,selected)):[];
 board.replaceChildren();
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  const square=document.createElement("button");square.type="button";square.className="square "+((r+c)%2?"dark":"light");
  const target=options.some(m=>same(m.to,{row:r,col:c}));if(target)square.classList.add("target");if(selected&&same(selected,{row:r,col:c}))square.classList.add("selected");
  square.setAttribute("aria-label",String.fromCharCode(65+c)+(8-r)+(state.board[r][c]?" "+(state.board[r][c].toLowerCase()==="r"?"red":"black")+" piece":" empty")+(target?", legal destination":""));
  const piece=state.board[r][c];if(piece){const token=document.createElement("span");token.className="piece "+(piece.toLowerCase()==="r"?"red":"black")+(piece===piece.toUpperCase()?" king":"");token.setAttribute("aria-hidden","true");square.append(token)}
  square.addEventListener("click",()=>click(r,c));board.append(square);
 }
 const winner=getCheckersWinner(state);
 $("status").textContent=winner?(winner==="red"?"You win!":"Hermit wins!"):(state.turn==="red"?"Your turn. Select a red piece.":"Hermit is considering the board…");
 $("detail").textContent=winner?"Game over. Start a new game to play again.":state.turn==="red"?"Mandatory captures are highlighted when available. Select a legal destination to move.":"Hermit is searching legal continuations.";
 $("history").replaceChildren();for(const item of history){const li=document.createElement("li");li.textContent=item;$("history").append(li)}
}
function click(row,col){
 if(state.turn!=="red"||getCheckersWinner(state))return;
 const square={row,col},moves=getLegalCheckersMoves(state);
 if(selected){const move=moves.find(m=>same(m.from,selected)&&same(m.to,square));if(move){commit(move,"You");selected=null;render();if(!getCheckersWinner(state))setTimeout(hermitTurn,350);return}}
 if(state.board[row][col]?.toLowerCase()==="r"){selected=square;$("detail").textContent=legalFrom(square).length+" legal move(s) from this piece."}else selected=null;
 render();
}
function commit(move,who){state=applyCheckersMove(state,move);history.push(who+": "+describe(move));render()}
function hermitTurn(){
 if(state.turn!=="black"||getCheckersWinner(state))return;
 $("status").textContent="Hermit is thinking…";$("reason").textContent="I am evaluating legal moves and looking ahead."; 
 const decision=chooseHermitCheckersMove(state,{depth});
 if(decision.status!=="chosen")return;
 $("reason").textContent=decision.reason;$("analysis").textContent="Search depth: "+decision.depth+" plies · Position score: "+decision.score;
 commit(decision.move,"Hermit");
}
$("difficulty").addEventListener("change",event=>{depth=Number(event.target.value);$("analysis").textContent="Search depth: "+depth+" plies. The next Hermit move will use this strength."});\n$("new-game").addEventListener("click",()=>{state=createInitialCheckersState();selected=null;history=[];$("reason").textContent="A fresh board. I will look for captures, protect my pieces, and work toward promotion.";$("analysis").textContent="Search depth: "+depth+" plies";render()});
$("hint").addEventListener("click",()=>{if(state.turn!=="red"||getCheckersWinner(state))return;const decision=chooseHermitCheckersMove(state,{depth:5});$("reason").textContent="If I were playing red, I would choose "+describe(decision.move)+". "+decision.reason;$("analysis").textContent="Hint only; your turn remains yours."});
render();
