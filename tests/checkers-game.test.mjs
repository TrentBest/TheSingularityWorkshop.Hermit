import test from "node:test";
import assert from "node:assert/strict";
import { createInitialCheckersState, getLegalCheckersMoves, applyCheckersMove, getCheckersWinner, chooseHermitCheckersMove } from "../src/checkers-game.js";

test("initial board has twelve pieces per side and seven opening moves",()=>{
 const state=createInitialCheckersState();
 assert.equal(state.board.flat().filter(x=>x==="r").length,12);
 assert.equal(state.board.flat().filter(x=>x==="b").length,12);
 assert.equal(getLegalCheckersMoves(state).length,7);
 assert.equal(state.turn,"red");
});
test("moves are immutable, alternate turns, and reject illegal moves",()=>{
 const state=createInitialCheckersState(), move=getLegalCheckersMoves(state)[0];
 const next=applyCheckersMove(state,move);
 assert.equal(next.turn,"black"); assert.equal(next.ply,1);
 assert.equal(state.board.flat().filter(Boolean).length,24);
 assert.throws(()=>applyCheckersMove(state,{from:{row:2,col:1},to:{row:5,col:0},captures:[]}),/Illegal/);
 assert.ok(Object.isFrozen(next.board[0]));
});
test("mandatory captures exclude quiet moves and multi-jumps are generated",()=>{
 const board=Array.from({length:8},()=>Array(8).fill(null));
 board[2][1]="r"; board[3][2]="b"; board[5][4]="b"; board[7][0]="b";
 const state={board,turn:"red",ply:0}, moves=getLegalCheckersMoves(state);
 assert.equal(moves.length,1);
 assert.equal(moves[0].captures.length,2);
 assert.deepEqual(moves[0].to,{row:6,col:5});
 const next=applyCheckersMove(state,moves[0]);
 assert.equal(next.board[6][5],"r"); assert.equal(next.board.flat().filter(x=>x==="b").length,1);
});
test("men promote to kings and kings can move backwards",()=>{
 const board=Array.from({length:8},()=>Array(8).fill(null));
 board[6][1]="r";
 let state=applyCheckersMove({board,turn:"red",ply:0},getLegalCheckersMoves({board,turn:"red",ply:0})[0]);
 assert.equal(state.board[7][0],"R");
 const kingTurn={...state,turn:"red"};
 const kingMoves=getLegalCheckersMoves(kingTurn);
 assert.ok(kingMoves.some(m=>m.to.row===6&&m.to.col===1));
});
test("Hermit chooses only a legal move and reports a reason",()=>{
 const state=createInitialCheckersState(), decision=chooseHermitCheckersMove(state,{depth:3});
 assert.equal(decision.status,"chosen");
 assert.ok(getLegalCheckersMoves(state).some(m=>JSON.stringify(m)===JSON.stringify(decision.move)));
 assert.ok(decision.reason.length>20);
});
test("winner is detected when a side has no pieces",()=>{
 const board=Array.from({length:8},()=>Array(8).fill(null)); board[2][1]="r";
 assert.equal(getCheckersWinner({board,turn:"black",ply:0}),"red");
});

test("sparse board rows and cells are rejected as malformed states", () => {
 const outer = Array(8);
 assert.throws(() => getLegalCheckersMoves({board:outer,turn:"red",ply:0}), /Invalid checkers state/);
 const board = Array.from({length:8}, () => Array(8).fill(null));
 delete board[3][4];
 assert.throws(() => getLegalCheckersMoves({board,turn:"red",ply:0}), /Invalid checkers state/);
});
test("accessor-backed board cells are rejected without invoking the getter", () => {
 const board = Array.from({length:8}, () => Array(8).fill(null));
 let invoked = false;
 Object.defineProperty(board[2], "3", { configurable:true, enumerable:true, get() { invoked = true; return "r"; } });
 assert.throws(() => getLegalCheckersMoves({board,turn:"red",ply:0}), /Invalid checkers state/);
 assert.equal(invoked, false);
});
