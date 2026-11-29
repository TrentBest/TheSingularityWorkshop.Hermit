/** Visitor-selected environments constrain available forms and scene affordances. */
import { HERMIT_RIGS } from "./hermit-rig-catalog.js";

export const HERMIT_ENVIRONMENTS = Object.freeze({
  "woodland-coop": Object.freeze({
    id:"woodland-coop", name:"Woodland chicken coop", description:"A fox's edge-of-woodland world: tall grass, a chicken coop, curious chickens, and a dog asleep across the path.",
    defaultRig:"fox", allowedRigs:Object.freeze(["fox","dog"]),
    objects:Object.freeze([
      {id:"tall-grass",label:"Tall grass",glyph:"🌾",role:"cover"},
      {id:"chicken-coop",label:"Chicken coop",glyph:"🐓",role:"habitat"},
      {id:"chicken-one",label:"Chicken",glyph:"🐔",role:"animal"},
      {id:"sleeping-dog",label:"Sleeping dog",glyph:"🐕💤",role:"obstacle"},
      {id:"woodland-exit",label:"Woodland path",glyph:"🌳",role:"destination"}
    ]),
    demonstration:Object.freeze([
      {id:"approach-grass",actionId:"approach-cover",targetId:"tall-grass",title:"Approach through the tall grass",detail:"The fox keeps low and uses the grass as cover while approaching the coop.",gesture:"low-prowl"},
      {id:"observe-coop",actionId:"attend-to-prey",targetId:"chicken-one",title:"Observe the chickens",detail:"The fox pauses, attends to the coop, and selects a chicken as its target.",gesture:"orient-and-attend"},
      {id:"take-chicken",actionId:"grasp-and-carry",targetId:"chicken-one",title:"Take a chicken",detail:"The fox performs a careful grab-and-carry proposal. The demo illustrates the intended interaction; it is not a simulated animal capture.",gesture:"reach-and-grasp"},
      {id:"jump-sleeping-dog",actionId:"clear-obstacle",targetId:"sleeping-dog",title:"Hop over the sleeping dog",detail:"The fox clears the sleeping dog in an authored motion preview. A real result requires Gestures motion and Physics collision evidence.",gesture:"jump-clearance"},
      {id:"leave",actionId:"carry-to-exit",targetId:"woodland-exit",title:"Leave along the woodland path",detail:"The fox exits with the chicken. This is the end of the authored storyboard, not a verified physical outcome.",gesture:"carry-and-trot"}
    ])
  }),
  "snake-terrarium": Object.freeze({
    id:"snake-terrarium", name:"Snake terrarium", description:"A contained habitat with warm stone, shelter, substrate, and a narrow tunnel suited to a snake.",
    defaultRig:"snake", allowedRigs:Object.freeze(["snake"]),
    objects:Object.freeze([
      {id:"warm-stone",label:"Warm stone",glyph:"🪨",role:"warmth"},
      {id:"shelter",label:"Shelter",glyph:"🪵",role:"cover"},
      {id:"substrate",label:"Soft substrate",glyph:"🍂",role:"terrain"},
      {id:"terrarium-tunnel",label:"Tunnel",glyph:"🕳️",role:"passage"}
    ]),
    demonstration:Object.freeze([
      {id:"sense",actionId:"investigate-habitat",targetId:"shelter",title:"Investigate the habitat",detail:"The snake attends to nearby environmental cues.",gesture:"orient"},
      {id:"slither",actionId:"traverse-passage",targetId:"terrarium-tunnel",title:"Slither through the tunnel",detail:"A low, undulating movement preview follows the tunnel route.",gesture:"lateral-undulation"},
      {id:"rest",actionId:"settle-at-rest",targetId:"warm-stone",title:"Settle on the warm stone",detail:"The snake reaches a resting place and becomes still.",gesture:"coil-and-rest"}
    ])
  }),
  "workshop-room": Object.freeze({
    id:"workshop-room", name:"Workshop room", description:"The familiar shared room for open-ended exploration and form-specific toys.",
    defaultRig:"dog", allowedRigs:Object.freeze(Object.keys(HERMIT_RIGS)),
    objects:Object.freeze([
      {id:"workbench",label:"Workbench",glyph:"🛠️",role:"tool"},
      {id:"lantern",label:"Lantern",glyph:"🏮",role:"light"},
      {id:"field-notes",label:"Field notes",glyph:"📚",role:"knowledge"}
    ]),
    demonstration:Object.freeze([
      {id:"look-around",actionId:"orient-in-scene",targetId:"workbench",title:"Look around",detail:"Hermit attends to the room and its available objects.",gesture:"orient"},
      {id:"approach-workbench",actionId:"approach-object",targetId:"workbench",title:"Approach the workbench",detail:"Hermit moves toward a selected object in the authored preview.",gesture:"approach"},
      {id:"inspect",actionId:"inspect-object",targetId:"workbench",title:"Inspect the workbench",detail:"Hermit requests an inspection from the environment host.",gesture:"inspect"}
    ])
  })
});

export function getEnvironment(id){return HERMIT_ENVIRONMENTS[id]??null;}
export function getEnvironmentRigs(id){const environment=getEnvironment(id);return environment?environment.allowedRigs.filter(rigId=>Object.hasOwn(HERMIT_RIGS,rigId)).map(rigId=>({id:rigId,...HERMIT_RIGS[rigId]})):[];}
export function createEnvironmentDemonstration(environmentId){
  const environment=getEnvironment(environmentId);
  if(!environment)throw new TypeError("Unknown Hermit environment.");
  let index=-1;
  return Object.freeze({
    start(){index=0;return this.current();},
    advance(){if(index<0)index=0;else if(index<environment.demonstration.length)index++;return this.current();},
    reset(){index=-1;return this.current();},
    current(){return Object.freeze({status:index<0?"ready":index>=environment.demonstration.length?"complete":"step",index, total:environment.demonstration.length, step:index>=0&&index<environment.demonstration.length?environment.demonstration[index]:null});}
  });
}
