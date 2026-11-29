import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { HERMIT_ENVIRONMENTS, createEnvironmentDemonstration, getEnvironment, getEnvironmentRigs } from "../src/hermit-environment-catalog.js";

const page=await readFile(new URL("../experience.html",import.meta.url),"utf8");
const world=await readFile(new URL("../assets/hermit-world.js",import.meta.url),"utf8");

test("environment selection comes before and constrains the form selector",()=>{
  assert.ok(page.indexOf('id="active-environment"')<page.indexOf('id="active-rig"'));
  assert.match(page,/id="active-rig" disabled/);
  assert.match(world,/rigPicker\.disabled=true/);
  assert.match(world,/getEnvironmentRigs\(environmentId\)/);
  assert.match(world,/option\.value=rig\.id/);
});

test("woodland coop offers fox and dog and defines the requested five-beat storyboard",()=>{
  const coop=getEnvironment("woodland-coop");
  assert.equal(coop.defaultRig,"fox");
  assert.deepEqual(getEnvironmentRigs("woodland-coop").map(x=>x.id),["fox","dog"]);
  assert.deepEqual(coop.demonstration.map(x=>x.id),["approach-grass","observe-coop","take-chicken","jump-sleeping-dog","leave"]);
  for(const id of ["tall-grass","chicken-coop","chicken-one","sleeping-dog","woodland-exit"])assert.ok(coop.objects.some(x=>x.id===id));
  assert.match(page,/id="environment-demo-start"/);
  assert.match(page,/id="environment-demo-next"/);
  assert.match(page,/id="environment-demo-reset"/);
});

test("snake terrarium and Workshop constrain forms as declared",()=>{
  assert.deepEqual(getEnvironmentRigs("snake-terrarium").map(x=>x.id),["snake"]);
  assert.equal(getEnvironmentRigs("workshop-room").length,11);
  assert.equal(getEnvironment("unknown"),null);
  assert.equal(Object.keys(HERMIT_ENVIRONMENTS).length,3);
});

test("environment demonstration is ordered, bounded, and resettable",()=>{
  const demo=createEnvironmentDemonstration("woodland-coop");
  assert.equal(demo.current().status,"ready");
  assert.equal(demo.start().step.id,"approach-grass");
  assert.equal(demo.advance().step.id,"observe-coop");
  assert.equal(demo.advance().step.id,"take-chicken");
  assert.equal(demo.advance().step.id,"jump-sleeping-dog");
  assert.equal(demo.advance().step.id,"leave");
  assert.equal(demo.advance().status,"complete");
  assert.equal(demo.advance().status,"complete");
  assert.equal(demo.reset().status,"ready");
});

test("selected environment switches the visible rig illustration and exposes labeled scene objects",()=>{
  assert.match(page,/id="active-rig-art"/);
  assert.match(world,/function updateRigArt\(\)/);
  assert.match(world,/updateRigArt\(\);renderToyShelf\(\)/);
  assert.match(world,/setAttribute\("aria-label",item\.label\+" — "\+item\.role\)/);
});

test("preview remains honest about physical integration limits",()=>{
  assert.match(world,/authored preview/);
  assert.match(world,/The Workshop is waiting for its host to confirm Physics and Gestures capability/);
  assert.match(page,/not a verified physical outcome|authored preview/i);
});
