import { HERMIT_RIGS, getRigToys } from "../src/hermit-rig-catalog.js";
const $=id=>document.getElementById(id);
const room=$("room"), speech=$("hermit-speech"), title=$("context-title"), detail=$("context-detail"), state=$("presence-state");
const session={revision:1,focusedEntity:null,lastIntent:null,turns:0};
const entities={workbench:{name:"Workbench",detail:"A sturdy place for making, testing, and improving things.",reply:"The workbench has seen a few ambitious projects. What are we building today?"},lamp:{name:"Lantern",detail:"A warm pool of light. It makes this corner feel a little more welcoming.",reply:"I like the lantern too. It makes the Workshop feel lived in, doesn't it?"},book:{name:"Field notes",detail:"A stack of notes waiting for an idea worth recording.",reply:"Field notes! We can capture an idea here. What should we remember from this session?"}};
function say(text,mode="Here together"){speech.textContent=text;state.textContent=mode;}
function focusEntity(id){const entity=entities[id];if(!entity)return;session.focusedEntity=id;session.revision++;for(const button of room.querySelectorAll("[data-prop]"))button.setAttribute("aria-pressed",String(button.dataset.prop===id));$("scene-revision").textContent=`Workshop · scene ${session.revision}`;title.textContent=entity.name;detail.textContent=entity.detail;say(entity.reply,"Attending · "+entity.name);}
for(const button of room.querySelectorAll("[data-prop]")){button.addEventListener("click",()=>focusEntity(button.dataset.prop));}
room.addEventListener("pointermove",event=>{if(event.pointerType!=="mouse"&&event.pointerType!=="pen")return;const p=document.querySelector(".pupils");const r=room.getBoundingClientRect();const x=(event.clientX-r.left)/r.width-.5,y=(event.clientY-r.top)/r.height-.5;p.style.setProperty("--gx",`${Math.max(-5,Math.min(5,x*10))}px`);p.style.setProperty("--gy",`${Math.max(-3,Math.min(3,y*6))}px`);});
room.addEventListener("pointerleave",()=>{const p=document.querySelector(".pupils");p.style.setProperty("--gx","0px");p.style.setProperty("--gy","0px");});
$("composer").addEventListener("submit",event=>{event.preventDefault();const input=$("visitor-message"),message=input.value.trim();if(!message)return;session.turns++;session.lastIntent=message;const lower=message.toLowerCase();let response;
if(/hello|hi hermit|hey/.test(lower))response="Hello again. I'm right here. I can explore this room with you, or we can start making something.";
else if(/what can you do|help/.test(lower))response="I can respond to what you focus on in this room and help think through the next step. My actions here are local demonstrations, not live AI or physical control.";
else if(session.focusedEntity)response=`You mentioned “${message}” while ${entities[session.focusedEntity].name.toLowerCase()} is in focus. Let's use that as our starting point. What would you like to do next?`;
else response="I'm listening. I don't know the whole story yet, but we can work it out together. Is there something in the room you'd like to show me?";
title.textContent="Conversation";detail.textContent=`Session turn ${session.turns} · ${session.focusedEntity?entities[session.focusedEntity].name:"No object selected"} in focus`;say(response,"Listening · responding");input.value="";});
document.addEventListener("keydown",event=>{if(event.key==="Escape"){$("visitor-message").blur();}});

session.hostRevision=0;
window.addEventListener("hermit:host-observation-accepted",event=>{
  const observation=event.detail;
  if(!observation||!Number.isSafeInteger(observation.revision)||observation.revision<=session.hostRevision)return;
  session.hostRevision=observation.revision;
  if(observation.kind==="entity-focused"){
    focusEntity(observation.entityId);
    detail.textContent += ` · Host observation ${observation.revision}`;
    return;
  }
  if(observation.kind==="entity-cleared"){
    session.focusedEntity=null;
    for(const button of room.querySelectorAll("[data-prop]"))button.setAttribute("aria-pressed","false");
    title.textContent="Here together";
    detail.textContent="The host reports that nothing is currently in focus.";
    say("All right. We can look around together.","Attending · scene changed");
    return;
  }
  title.textContent=observation.kind==="scene-entered"?"Welcome to the scene":"The Workshop has changed";
  detail.textContent=`Host-confirmed scene update · revision ${observation.revision}`;
  say(observation.kind==="scene-entered"?"I see the Workshop has opened around us.":"Something in our surroundings has changed. Let's take a look.","Attending · host update");
});


// Form-aware toy objects in the inhabited Workshop. This is a deterministic
// local interaction fixture; physical simulation remains a host/Physics concern.
const rigPicker = $("active-rig");
const toyShelf = $("toy-shelf");
const roomToys = $("room-toys");
const toyFeedback = $("toy-feedback");
const toyGlyphs = {
  "warm-rock":"🪨","scent-trail":"👃","tunnel":"🕳️","rolling-orb":"🔮",
  "fetch-ball":"⚽","tug-rope":"🪢","scent-puzzle":"🧩","chew-toy":"🦴",
  "feather-wand":"🪶","hanging-bell":"🔔","perch-maze":"🪜","shiny-chime":"✨",
  "building-blocks":"🧱","paint-kit":"🎨","marble-run":"⚪","puppet-theatre":"🎭",
  "rolling-barrel":"🛢️","ground-poles":"🪵","grooming-brush":"🪥","treat-puzzle":"🍪",
  "rolling-mouse":"🐁","scratching-post":"🪵","sunbeam-platform":"☀️",
  "burrow-box":"📦","rattle-ball":"🟠","hide-and-seek":"🫣","pack-tug":"🪢",
  "tracking-puzzle":"🧭","howl-echo":"🔊","hay-maze":"🌾","dig-box":"🪴",
  "willow-ball":"🟢","tunnel-run":"🕳️","forage-board":"🥬","soft-bell":"🔔",
  "branch-maze":"🌿","meadow-course":"🌼","treasure-sort":"💰","wind-ribbons":"🎀",
  "crystal-puzzle":"💎","mountain-perch":"⛰️","glittering-hoard":"✨"
};
const rigPlayCopy = {
  snake:"slithers around it and gives it a curious nudge",
  dog:"bounds after it, catches it, and proudly brings it back",
  bird:"flutters over, perches nearby, and investigates it with a peck",
  humanoid:"reaches out, handles it, and starts making something",
  horse:"approaches with a careful step and nudges it into motion",
  cat:"stalks it, pauses, then makes a playful pounce",
  fox:"circles it, investigates the clues, and tests a hiding place",
  wolf:"tracks its trail and invites a cooperative turn",
  rabbit:"hops closer, noses it, and explores the nearest shelter",
  deer:"steps carefully closer and investigates the forage or course",
  dragon:"sweeps in on broad wings, carefully grasps it, and arranges it"
};
let activeRig = "dog";
let selectedToy = null;
let nextToyX = 38;
function renderRigOptions(){
  for(const [id,rig] of Object.entries(HERMIT_RIGS)){
    const option=document.createElement("option");option.value=id;option.textContent=rig.label;rigPicker.append(option);
  }
  rigPicker.value=activeRig;
}
function renderToyShelf(){
  toyShelf.replaceChildren();roomToys.replaceChildren();selectedToy=null;
  for(const toy of getRigToys(activeRig)){
    const button=document.createElement("button");button.type="button";button.dataset.toy=toy.id;
    button.textContent=toy.name;button.title=toy.description;button.setAttribute("aria-pressed","false");
    button.addEventListener("click",()=>placeToy(toy.id));
    toyShelf.append(button);
  }
  toyFeedback.textContent=HERMIT_RIGS[activeRig].label+" toys are ready. Select one to place it in the room.";
}
function placeToy(toyId){
  const toy=getRigToys(activeRig).find(item=>item.id===toyId);if(!toy)return;
  selectedToy=toyId;
  const existing=roomToys.querySelector('[data-room-toy="'+toyId+'"]');
  if(existing){existing.focus();existing.setAttribute("aria-pressed","true");}
  else{
    const object=document.createElement("button");object.type="button";object.className="room-toy";
    object.dataset.roomToy=toyId;object.style.setProperty("--toy-x",(34+(nextToyX%4)*12)+"%");
    object.style.setProperty("--toy-y",(42+Math.floor(nextToyX/4)*10)+"%");nextToyX++;
    object.setAttribute("aria-pressed","true");object.setAttribute("aria-label",toy.name+": play with this toy");
    const glyph=document.createElement("span");glyph.className="glyph";glyph.setAttribute("aria-hidden","true");glyph.textContent=toyGlyphs[toyId]||"🧸";
    const label=document.createElement("small");label.textContent=toy.name;
    object.append(glyph,label);object.addEventListener("click",()=>playWithToy(toyId,object));roomToys.append(object);
  }
  for(const button of toyShelf.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.toy===toyId));
  toyFeedback.textContent=toy.name+" is now in the room. Select the object to see how "+HERMIT_RIGS[activeRig].label+" Hermit plays with it.";
  title.textContent=toy.name;detail.textContent=toy.description;say("Oh, a "+toy.name.toLowerCase()+"! Let's see what we can do with it.","Exploring · "+HERMIT_RIGS[activeRig].label);
}
function playWithToy(toyId,object){
  if(!HERMIT_RIGS[activeRig].toys.includes(toyId))return;
  const toy=getRigToys(activeRig).find(item=>item.id===toyId);if(!toy)return;
  object.classList.remove("is-played");void object.offsetWidth;object.classList.add("is-played");
  const response="Hermit "+rigPlayCopy[activeRig]+" the "+toy.name.toLowerCase()+".";
  toyFeedback.textContent=response;title.textContent="Play · "+toy.name;detail.textContent=response;
  say(response,"Playing · "+HERMIT_RIGS[activeRig].label);
  session.lastIntent={kind:"toy-play",rigId:activeRig,toyId,revision:session.revision};
}
rigPicker.addEventListener("change",()=>{
  activeRig=rigPicker.value;renderToyShelf();
  toyFeedback.textContent="Changed Hermit's form to "+HERMIT_RIGS[activeRig].label+". Previous form's toys were cleared from the room.";
  say("A new form! Let's see what toys suit this body.","Form changed · "+HERMIT_RIGS[activeRig].label);
});
renderRigOptions();renderToyShelf();
