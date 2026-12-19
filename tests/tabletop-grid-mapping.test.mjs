import test from "node:test";
import assert from "node:assert/strict";
import {
  createTabletopGridMapping,
  mapTabletopCell,
  resolveTabletopCellAtPoint
} from "../src/tabletop-grid-mapping.js";

test("maps stable cell identities to centers on the table XZ plane", () => {
  const mapping = createTabletopGridMapping({ rows: 8, columns: 8, width: 1.6, depth: 1.6 });
  const first = mapTabletopCell(mapping, { cellId: "c-0-0", row: 0, column: 0 });
  const last = mapTabletopCell(mapping, { cellId: "c-7-7", row: 7, column: 7 });
  assert.equal(first.cellId, "c-0-0");
  assert.equal(first.localPosition.y, 0);
  assert.ok(first.localPosition.x < 0 && first.localPosition.z < 0);
  assert.ok(last.localPosition.x > 0 && last.localPosition.z > 0);
  assert.equal(first.localSize.width, 0.2);
});

test("maps rectangular grids without assuming square cells", () => {
  const mapping = createTabletopGridMapping({ rows: 5, columns: 10, width: 2, depth: 1 });
  const cell = mapTabletopCell(mapping, { cellId: "tile-4-9", row: 4, column: 9 });
  assert.equal(cell.localSize.width, 0.2);
  assert.equal(cell.localSize.depth, 0.2);
  assert.ok(cell.localPosition.x > 0 && cell.localPosition.z > 0);
});

test("resolves points to cells and includes the outer edge", () => {
  const mapping = createTabletopGridMapping({ rows: 8, columns: 8, width: 1.6, depth: 1.6 });
  assert.deepEqual(resolveTabletopCellAtPoint(mapping, { x: 0, z: 0 }), { row: 4, column: 4 });
  assert.deepEqual(resolveTabletopCellAtPoint(mapping, { x: -0.8, z: -0.8 }), { row: 0, column: 0 });
  assert.deepEqual(resolveTabletopCellAtPoint(mapping, { x: 0.8, z: 0.8 }), { row: 7, column: 7 });
  assert.equal(resolveTabletopCellAtPoint(mapping, { x: 0.8001, z: 0 }), null);
});

test("mapping remains deterministic across host world-transform changes", () => {
  const mapping = createTabletopGridMapping({ rows: 8, columns: 8, width: 1.6, depth: 1.6 });
  const a = mapTabletopCell(mapping, { cellId: "same-cell", row: 3, column: 5 });
  const b = mapTabletopCell(mapping, { cellId: "same-cell", row: 3, column: 5 });
  assert.deepEqual(a, b);
  assert.equal(a.cellId, "same-cell");
});

test("rejects invalid extents, dimensions, cell identities, and coordinates", () => {
  assert.throws(() => createTabletopGridMapping({ rows: 0, columns: 8, width: 1, depth: 1 }), /Rows/);
  assert.throws(() => createTabletopGridMapping({ rows: 8, columns: 8, width: Infinity, depth: 1 }), /width/);
  const mapping = createTabletopGridMapping({ rows: 8, columns: 8, width: 1, depth: 1 });
  assert.throws(() => mapTabletopCell(mapping, { cellId: "", row: 0, column: 0 }), /Cell id/);
  assert.throws(() => mapTabletopCell(mapping, { cellId: "x", row: 8, column: 0 }), /Cell row/);
  assert.throws(() => resolveTabletopCellAtPoint(mapping, { x: NaN, z: 0 }), /finite/);
});

test("rejects forged derived dimensions and unsupported coordinate frames", () => {
  const valid = createTabletopGridMapping({ rows: 4, columns: 2, width: 2, depth: 1 });
  const forgedWidth = { ...valid, cellWidth: 99 };
  const forgedDepth = { ...valid, cellDepth: 99 };
  const wrongPlane = { ...valid, plane: "xy" };
  assert.throws(() => mapTabletopCell(forgedWidth, { cellId: "x", row: 0, column: 0 }), /derived cell dimensions/);
  assert.throws(() => resolveTabletopCellAtPoint(forgedDepth, { x: 0, z: 0 }), /derived cell dimensions/);
  assert.throws(() => mapTabletopCell(wrongPlane, { cellId: "x", row: 0, column: 0 }), /coordinate frame/);
});

test("rejects accessor-backed and non-plain inputs without invoking getters", () => {
  let getterCalled = false;
  const accessorInput = Object.defineProperty({}, "rows", {
    enumerable: true,
    get() { getterCalled = true; return 1; }
  });
  assert.throws(() => createTabletopGridMapping(accessorInput), /accessors/);
  assert.equal(getterCalled, false);
  assert.throws(() => createTabletopGridMapping(Object.create({ rows: 1 })), /plain data object/);
  assert.throws(() => mapTabletopCell(null, { cellId: "x", row: 0, column: 0 }), /plain data object/);
});
