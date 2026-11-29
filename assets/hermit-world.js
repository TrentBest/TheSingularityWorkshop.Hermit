import { HERMIT_RIGS, getRigToys } from "../src/hermit-rig-catalog.js";
import { HERMIT_ENVIRONMENTS, getEnvironmentRigs, createEnvironmentDemonstration } from "../src/hermit-environment-catalog.js";
import { createToyInteractionRequest } from "../src/hermit-toy-interaction.js";
const $=id=>document.getElementById(id);
const room=$("room"), speech=$("hermit-speech"), title=$("context-title"), detail=$("context-detail"), state=$("presence-state");
const session={revision:1,focusedEntity:null,lastIntent:null,turns:0,toySequence:0,toySessionId:"workshop-browser-demo"};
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
  const request=createToyInteractionRequest({sessionId:session.toySessionId,sequence:++session.toySequence,rigId:activeRig,toyId,sceneRevision:session.revision});
  session.lastIntent={kind:"toy-interaction-request",request};
  object.setAttribute("aria-pressed","true");
  window.dispatchEvent(new CustomEvent("hermit:toy-interaction-requested",{detail:request}));
  const response="Interaction requested for "+toy.name+". The Workshop is waiting for its host to confirm Physics and Gestures capability before any movement is reported.";
  toyFeedback.textContent=response;title.textContent="Request · "+toy.name;detail.textContent=response;
  say("I would like to play with the "+toy.name.toLowerCase()+". I'm asking the host to check whether this rig can do that safely.","Request pending · "+HERMIT_RIGS[activeRig].label);
}
rigPicker.addEventListener("change",()=>{
  activeRig=rigPicker.value;updateRigArt();renderToyShelf();
  toyFeedback.textContent="Changed Hermit's form to "+HERMIT_RIGS[activeRig].label+". Previous form's toys were cleared from the room.";
  say("A new form! Let's see what toys suit this body.","Form changed · "+HERMIT_RIGS[activeRig].label);
});
rigPicker.replaceChildren();rigPicker.disabled=true;toyShelf.replaceChildren();


// Environment-first experience: the visitor's world choice constrains forms and affordances.
const environmentPicker=$("active-environment");
const activeRigArt=$("active-rig-art");
function updateRigArt(){if(activeRigArt)activeRigArt.setAttribute("href","./assets/hermit-rigs.svg#rig-"+activeRig);}
const environmentDescription=$("environment-description");
const environmentStage=$("environment-stage");
const demoStatus=$("environment-demo-status");
const demoStart=$("environment-demo-start"),demoNext=$("environment-demo-next"),demoReset=$("environment-demo-reset");
let activeEnvironment=null,environmentDemo=null;
function renderEnvironment(environmentId){
  const environment=HERMIT_ENVIRONMENTS[environmentId];if(!environment)return;
  activeEnvironment=environmentId;environmentDemo=createEnvironmentDemonstration(environmentId);
  room.dataset.environment=environmentId;delete room.dataset.demoStep;
  environmentDescription.textContent=environment.description;
  environmentStage.replaceChildren();environmentStage.hidden=false;
  for(const item of environment.objects){const element=document.createElement("div");element.className="environment-object";element.dataset.object=item.id;element.dataset.role=item.role;element.setAttribute("role","img");element.setAttribute("aria-label",item.label+" — "+item.role);const glyph=document.createElement("span");glyph.className="glyph";glyph.setAttribute("aria-hidden","true");glyph.textContent=item.glyph;const label=document.createElement("small");label.textContent=item.label;element.append(glyph,label);environmentStage.append(element);}
  rigPicker.replaceChildren();for(const rig of getEnvironmentRigs(environmentId)){const option=document.createElement("option");option.value=rig.id;option.textContent=rig.label;rigPicker.append(option);}
  rigPicker.disabled=false;rigPicker.value=environment.defaultRig;activeRig=environment.defaultRig;updateRigArt();renderToyShelf();
  for(const button of [demoStart,demoNext,demoReset])button.disabled=false;
  demoStatus.textContent="Environment ready. Choose Hermit's form, then start the authored scene demonstration.";
  title.textContent=environment.name;detail.textContent=environment.description;
  say("A new place! Let me look around and learn what belongs here.","Environment · "+environment.name);
  demoNext.disabled=true;demoReset.disabled=true;
}
function presentDemoState(result){
  if(result.status==="ready"){demoStatus.textContent="Ready to begin.";room.removeAttribute("data-demo-step");demoNext.disabled=true;demoReset.disabled=true;return;}
  if(result.status==="complete"){demoStatus.textContent="Demonstration complete. Reset to explore the sequence again.";room.removeAttribute("data-demo-step");demoNext.disabled=true;demoReset.disabled=false;return;}
  const step=result.step;room.dataset.demoStep=step.id;demoStatus.textContent=(result.index+1)+"/"+result.total+" · "+step.title+" — "+step.detail;
  title.textContent=step.title;detail.textContent="Gesture intent: "+step.gesture+" · authored preview";
  say(step.title+". "+step.detail,"Demonstration · "+(result.index+1)+"/"+result.total);
  demoNext.disabled=false;demoReset.disabled=false;
}
environmentPicker.addEventListener("change",()=>{if(!environmentPicker.value){activeEnvironment=null;rigPicker.disabled=true;toyShelf.replaceChildren();environmentStage.hidden=true;room.removeAttribute("data-environment");environmentDescription.textContent="Your choice determines the scene, available forms, and interactions.";return;}renderEnvironment(environmentPicker.value);});
demoStart.addEventListener("click",()=>{if(!environmentDemo)return;presentDemoState(environmentDemo.start());});
demoNext.addEventListener("click",()=>{if(!environmentDemo)return;presentDemoState(environmentDemo.advance());});
demoReset.addEventListener("click",()=>{if(!environmentDemo)return;presentDemoState(environmentDemo.reset());});
