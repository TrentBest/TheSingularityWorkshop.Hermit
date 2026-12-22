import test from "node:test";
import assert from "node:assert/strict";
import {
  createHexTabletopMapping,
  mapHexTabletopCell,
  resolveHexTabletopCellAtPoint
} from "../src/hex-tabletop-mapping.js";

const mapping = () => createHexTabletopMapping({
  hexSize: 1,
  cells: [
    { cellId: "hex-center", locationId: "loc-hub", q: 0, r: 0 },
    { cellId: "hex-east", locationId: "loc-east", q: 1, r: 0 },
    { cellId: "hex-south-east", locationId: "loc-south-east", q: 1, r: 1 },
    { cellId: "hex-west", locationId: "loc-west", q: -1, r: 0 }
  ]
});

test("maps stable world locations to pointy-top hex centers and vertices", () => {
  const center = mapHexTabletopCell(mapping(), "hex-center");
  const east = mapHexTabletopCell(mapping(), "hex-east");
  assert.equal(center.locationId, "loc-hub");
  assert.deepEqual(center.localPosition, { x: 0, y: 0, z: 0 });
  assert.ok(Math.abs(east.localPosition.x - Math.sqrt(3)) < 1e-12);
  assert.equal(center.vertices.length, 6);
  assert.ok(Object.isFrozen(center.vertices));
});

test("resolves table-local points to stable mapped location identities", () => {
  const grid = mapping();
  const east = mapHexTabletopCell(grid, "hex-east");
  assert.deepEqual(
    resolveHexTabletopCellAtPoint(grid, { x: east.localPosition.x, z: east.localPosition.z }),
    { cellId: "hex-east", locationId: "loc-east" }
  );
  assert.deepEqual(
    resolveHexTabletopCellAtPoint(grid, { x: 0, z: 0 }),
    { cellId: "hex-center", locationId: "loc-hub" }
  );
});

test("returns null for unmapped coordinates and points outside mapped hexes", () => {
  const grid = mapping();
  assert.equal(resolveHexTabletopCellAtPoint(grid, { x: 5, z: 5 }), null);
  assert.equal(mapHexTabletopCell(grid, "missing"), null);
});

test("rejects duplicate cell, location, and axial identities", () => {
  assert.throws(() => createHexTabletopMapping({ hexSize: 1, cells: [
    { cellId: "a", locationId: "loc-a", q: 0, r: 0 },
    { cellId: "a", locationId: "loc-b", q: 1, r: 0 }
  ] }), /Duplicate hex cell/);
  assert.throws(() => createHexTabletopMapping({ hexSize: 1, cells: [
    { cellId: "a", locationId: "loc-a", q: 0, r: 0 },
    { cellId: "b", locationId: "loc-a", q: 1, r: 0 }
  ] }), /Duplicate world location/);
  assert.throws(() => createHexTabletopMapping({ hexSize: 1, cells: [
    { cellId: "a", locationId: "loc-a", q: 0, r: 0 },
    { cellId: "b", locationId: "loc-b", q: 0, r: 0 }
  ] }), /Duplicate axial/);
});

test("rejects invalid sizes, unbounded coordinates, accessors, and non-finite points", () => {
  assert.throws(() => createHexTabletopMapping({ hexSize: Infinity, cells: [
    { cellId: "a", locationId: "loc-a", q: 0, r: 0 }
  ] }), /Hex size/);
  assert.throws(() => createHexTabletopMapping({ hexSize: 1, cells: [
    { cellId: "a", locationId: "loc-a", q: Infinity, r: 0 }
  ] }), /axial coordinate/);
  let invoked = false;
  const hostile = Object.defineProperty({}, "hexSize", {
    enumerable: true, get() { invoked = true; return 1; }
  });
  assert.throws(() => createHexTabletopMapping(hostile), /accessors/);
  assert.equal(invoked, false);
  assert.throws(() => resolveHexTabletopCellAtPoint(mapping(), { x: NaN, z: 0 }), /finite/);
});
