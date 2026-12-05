import test from "node:test";
import assert from "node:assert/strict";
import { createInitialChessState, getLegalChessMoves, applyChessMove, isChessInCheck, getChessGameStatus, getChessDrawReason, chooseHermitChessMove } from "../src/chess-game.js";

const empty = () => Array.from({length:8},()=>Array(8).fill(null));
const position = (board, turn="white", castling={white:{kingSide:false,queenSide:false},black:{kingSide:false,queenSide:false}}, enPassant=null, halfmove=0, fullmove=1) => ({board,turn,castling,enPassant,halfmove,fullmove});
const move = (state, from, to, promotion) => applyChessMove(state,{from,to,...(promotion?{promotion}:{})});

test("initial position has twenty legal moves and immutable state",()=>{
 const state=createInitialChessState();
 assert.equal(getLegalChessMoves(state).length,20);
 assert.equal(state.turn,"white");
 assert.ok(Object.isFrozen(state.board[0]));
});

test("pawn double-step records en-passant target and en-passant capture removes the pawn",()=>{
 let s=createInitialChessState();
 s=move(s,{row:6,col:4},{row:4,col:4});
 assert.deepEqual(s.enPassant,{row:5,col:4});
 s=move(s,{row:1,col:0},{row:2,col:0});
 s=move(s,{row:4,col:4},{row:3,col:4});
 s=move(s,{row:1,col:3},{row:3,col:3});
 assert.ok(getLegalChessMoves(s).some(m=>m.enPassant&&m.from.row===3&&m.from.col===4&&m.to.row===2&&m.to.col===3));
 s=move(s,{row:3,col:4},{row:2,col:3});
 assert.equal(s.board[3][3],null);
 assert.equal(s.board[2][3],"P");
});

test("castling is legal only when rights, path, and king safety permit it",()=>{
 const board=empty(); board[7][4]="K";board[7][7]="R";board[0][4]="k";
 const s=position(board,"white",{white:{kingSide:true,queenSide:false},black:{kingSide:false,queenSide:false}});
 assert.ok(getLegalChessMoves(s).some(m=>m.castle==="kingSide"));
 const next=move(s,{row:7,col:4},{row:7,col:6});
 assert.equal(next.board[7][6],"K");assert.equal(next.board[7][5],"R");
 assert.equal(next.castling.white.kingSide,false);
});

test("castling through an attacked square is rejected",()=>{
 const board=empty();board[7][4]="K";board[7][7]="R";board[0][4]="k";board[0][5]="r";
 const s=position(board,"white",{white:{kingSide:true,queenSide:false},black:{kingSide:false,queenSide:false}});
 assert.ok(!getLegalChessMoves(s).some(m=>m.castle==="kingSide"));
});

test("promotion offers all four choices and applies the selected piece",()=>{
 const board=empty();board[7][7]="K";board[0][7]="k";board[1][0]="P";
 const s=position(board);
 const promotions=getLegalChessMoves(s).filter(m=>m.from.row===1&&m.from.col===0&&m.to.row===0&&m.to.col===0);
 assert.deepEqual(promotions.map(m=>m.promotion).sort(),["b","n","q","r"]);
 const next=move(s,{row:1,col:0},{row:0,col:0},"n");
 assert.equal(next.board[0][0],"N");
 assert.throws(()=>applyChessMove(s,{from:{row:1,col:0},to:{row:0,col:0}}),/Illegal/);
});

test("legal move generation never permits a king to move into check",()=>{
 const board=empty();board[7][4]="K";board[0][0]="k";board[0][4]="r";
 const s=position(board);
 assert.ok(isChessInCheck(s,"white"));
 assert.ok(!getLegalChessMoves(s).some(m=>m.to.row===6&&m.to.col===4));
});

test("Fool's Mate is detected as checkmate",()=>{
 let s=createInitialChessState();
 s=move(s,{row:6,col:5},{row:5,col:5});
 s=move(s,{row:1,col:4},{row:3,col:4});
 s=move(s,{row:6,col:6},{row:4,col:6});
 s=move(s,{row:0,col:3},{row:4,col:7});
 assert.deepEqual(getChessGameStatus(s),{status:"checkmate",winner:"black",loser:"white",inCheck:true,legalMoveCount:0});
 assert.equal(chooseHermitChessMove(s).status,"game-over");
});

test("stalemate and insufficient material are identified",()=>{
 const board=empty();board[0][0]="k";board[2][2]="K";board[1][2]="Q";
 const s=position(board,"black");
 assert.equal(getChessGameStatus(s).status,"stalemate");
 assert.equal(getChessDrawReason(s),"stalemate");
 const kings=empty();kings[0][0]="k";kings[7][7]="K";
 assert.equal(getChessDrawReason(position(kings)),"insufficient-material");
});

test("Hermit chooses a legal move and explains the choice",()=>{
 const s=createInitialChessState(), decision=chooseHermitChessMove(s,{depth:1});
 assert.equal(decision.status,"chosen");
 assert.ok(getLegalChessMoves(s).some(m=>m.from.row===decision.move.from.row&&m.from.col===decision.move.from.col&&m.to.row===decision.move.to.row&&m.to.col===decision.move.to.col));
 assert.ok(decision.reason.length>20);
});
