import { HERMIT_RIGS, getRigToys } from "../src/hermit-rig-catalog.js";
import { createToyPlaySession, RIG_PLAY_STYLES } from "../src/hermit-toy-play.js";
const $=id=>document.getElementById(id);
const shells={
 snake:{detail:"Snake: flexible, close to the ground, and able to investigate narrow spaces.",move:"slither"},
 dog:{detail:"Dog: companionable, expressive, and ready to follow a scent or stay beside you.",move:"bound"},
 bird:{detail:"Bird: light, observant, and able to survey the Workshop from above.",move:"flutter"},
 humanoid:{detail:"Humanoid: hands free for tools, gestures, building, and conversation.",move:"gesture"},
 horse:{detail:"Horse: powerful, swift, and built for long strides across open spaces.",move:"gallop"},
 cat:{detail:"Cat: quiet-footed, balanced, curious, and comfortable exploring tight places.",move:"prowl"},
 fox:{detail:"Fox: nimble, alert, clever, and quick to investigate an unfamiliar corner.",move:"trot"},
 wolf:{detail:"Wolf: enduring, social, attentive to the group, and comfortable ranging farther.",move:"stride"},
 rabbit:{detail:"Rabbit: quick, alert, agile, and able to make sudden changes of direction.",move:"hop"},
 deer:{detail:"Deer: graceful, perceptive, sure-footed, and sensitive to movement around it.",move:"leap"},
 dragon:{detail:"Golden Dragon: a magnificent western fantasy dragon with four powerful legs, vast wings, horns, and a long expressive tail.",move:"soar"}
};
const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false;
const acts=[["Hello. I am Hermit. I came out to see who is here.","snake"],["I can change the shape of my body without changing who I am.","humanoid"],["I can stay close and explore with you.","dog"],["Or take a different view and notice what others miss.","bird"],["And sometimes… I can become something legendary.","dragon"],["There are more ways to move through this world. Choose one and let's try it.","horse"]];
let act=0,timer=0,activeRig="snake",activeToy=null;
const playSession=createToyPlaySession({onPlay:event=>{
  const avatar=$("chosen-hermit");
  avatar.classList.remove("toy-playing");
  void avatar.getBoundingClientRect();
  avatar.classList.add("toy-playing");
  $("toy-play-status").textContent=event.result;
  $("toy-play-trace").textContent="Play "+event.sequence+" · "+HERMIT_RIGS[event.rigId].label+" · "+event.toyName+" · "+event.action;
}});
function setRig(element,name){element.dataset.shell=name;element.replaceChildren();const use=document.createElementNS("http://www.w3.org/2000/svg","use");use.setAttribute("href","./assets/hermit-rigs.svg#rig-"+name);element.append(use);element.setAttribute("aria-label","Hermit in "+name+" rig")}
function selectToy(toy,list,button){const result=playSession.selectToy(toy.id);if(result.status!=="selected")return;activeToy=toy.id;$("toy-description").textContent=toy.description;$("toy-action").textContent="Play: "+RIG_PLAY_STYLES[activeRig].action;$("play-with-toy").disabled=false;list.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));$("toy-play-status").textContent="Ready when you are. This is a local interaction preview."}
function renderToys(name){const toys=getRigToys(name),list=$("rig-toys");list.replaceChildren();$("toy-intro").textContent="Toys available in the "+HERMIT_RIGS[name].label+" form. Select one, then play.";activeToy=null;playSession.selectRig(name);$("play-with-toy").disabled=true;$("toy-action").textContent="Select a toy to see how this form plays.";$("toy-play-status").textContent="Choose a toy to begin.";for(const toy of toys){const button=document.createElement("button");button.type="button";button.className="toy-choice";button.textContent=toy.name;button.setAttribute("aria-pressed","false");button.addEventListener("click",()=>selectToy(toy,list,button));list.append(button)}if(toys[0]){const first=list.firstElementChild;selectToy(toys[0],list,first)}}
function selectRig(name){activeRig=name;setRig($("chosen-hermit"),name);$("shell-description").textContent=shells[name].detail;document.querySelectorAll("[data-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.choice===name)));renderToys(name)}
function speak(){if(act===acts.length){$("workshop-reveal").classList.add("visible");$("replay").hidden=false;$("stage-hint").textContent="The stage is yours. Explore the Workshop introduction below.";$("workshop-reveal").scrollIntoView({behavior:reduced?"auto":"smooth"});return}const item=acts[act++];setRig($("stage-hermit"),item[1]);$("stage-line").textContent=item[0];timer=setTimeout(speak,reduced?250:1900)}
function open(){clearTimeout(timer);$("theatre-stage").classList.add("curtains-open");$("reveal-skip").hidden=true;$("stage-hint").textContent="The curtains are open.";timer=setTimeout(speak,reduced?0:700)}
$("reveal-skip").addEventListener("click",open);timer=setTimeout(open,reduced?0:1200);
$("replay").addEventListener("click",()=>{act=0;$("workshop-reveal").classList.remove("visible");$("theatre-stage").classList.remove("curtains-open");$("replay").hidden=true;$("reveal-skip").hidden=false;setTimeout(open,reduced?0:250)});
$("run-curiosity").addEventListener("click",()=>{const scene=$("mini-workshop");scene.classList.remove("changed");$("demo-status").textContent="Hermit notices an empty workbench and looks for something useful.";$("stage-log").textContent="Demo state: noticing → exploring";setTimeout(()=>{scene.classList.add("changed");$("demo-status").textContent="A tool appears. A small prototype takes shape. The scene has visibly changed.";$("stage-log").textContent="Demo state: authored tool placement + prototype reveal"},reduced?0:650)});
document.querySelectorAll("[data-choice]").forEach(button=>button.addEventListener("click",()=>selectRig(button.dataset.choice)));
$("play-with-toy").addEventListener("click",()=>{const result=playSession.play();if(result.status==="rejected")$("toy-play-status").textContent="Select a toy that belongs to this form first."});
$("look-around").addEventListener("click",()=>{const avatar=$("chosen-hermit");avatar.classList.remove("turning");void avatar.getBoundingClientRect();avatar.classList.add("turning");if(!reduced){avatar.classList.add("inspecting");setTimeout(()=>avatar.classList.remove("inspecting"),900)}});
selectRig(activeRig);
