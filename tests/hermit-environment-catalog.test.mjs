import test from "node:test";
import assert from "node:assert/strict";
import { HERMIT_ENVIRONMENTS, createEnvironmentDemonstration, getEnvironment, getEnvironmentRigs } from "../src/hermit-environment-catalog.js";

test("environment selection constrains available Hermit forms",()=>{
  assert.equal(getEnvironment("woodland-coop").defaultRig,"fox");
  assert.deepEqual(getEnvironmentRigs("woodland-coop").map(r=>r.id),["fox","dog"]);
  assert.deepEqual(getEnvironmentRigs("snake-terrarium").map(r=>r.id),["snake"]);
  assert.equal(getEnvironmentRigs("workshop-room").length,11);
  assert.equal(getEnvironment("missing"),null);
});

test("woodland coop defines the fox, chicken, and sleeping-dog demonstration",()=>{
  const coop=getEnvironment("woodland-coop");
  assert.deepEqual(coop.demonstration.map(step=>step.id),["approach-grass","observe-coop","take-chicken","jump-sleeping-dog","leave"]);
  for(const id of ["tall-grass","chicken-coop","chicken-one","sleeping-dog","woodland-exit"])assert.ok(coop.objects.some(object=>object.id===id));
});

test("environment demonstration is bounded, ordered, and resettable",()=>{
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

test("every environment has stable IDs and a form allowed by the rig catalog",()=>{
  for(const environment of Object.values(HERMIT_ENVIRONMENTS)){
    assert.ok(environment.allowedRigs.includes(environment.defaultRig));
    assert.equal(new Set(environment.objects.map(o=>o.id)).size,environment.objects.length);
    assert.ok(environment.demonstration.length>0);
  }
});
