const MAX_CELLS = 127;
const MAX_HEX_SIZE = 100;
const MAX_COORDINATE = 10_000;

function requireRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data object.");
  }
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " must not contain accessors.");
    }
  }
}

function requireId(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > 128 ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(value)) {
    throw new TypeError(label + " must be a stable non-empty identity.");
  }
  return value;
}

function requireCoordinate(value, label) {
  if (!Number.isSafeInteger(value) || Math.abs(value) > MAX_COORDINATE) {
    throw new RangeError(label + " must be a bounded integer axial coordinate.");
  }
  return value;
}

function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Creates a top-down pointy-top hex tabletop projection.
 *
 * Cell and location identities belong to the prepared world/domain. Axial
 * coordinates are presentation coordinates only. The host owns the table's
 * world transform, hit testing, visibility policy, and authoritative state.
 */
export function createHexTabletopMapping(input) {
  requireRecord(input, "Hex tabletop input");
  if (!Number.isFinite(input.hexSize) || input.hexSize <= 0 || input.hexSize > MAX_HEX_SIZE) {
    throw new RangeError("Hex size must be finite, positive, and bounded.");
  }
  if (!Array.isArray(input.cells) || input.cells.length === 0 || input.cells.length > MAX_CELLS) {
    throw new RangeError("Hex cells must contain between 1 and " + MAX_CELLS + " entries.");
  }

  const cellIds = new Set();
  const locationIds = new Set();
  const coordinates = new Set();
  const cells = input.cells.map((cell, index) => {
    requireRecord(cell, "Hex cell " + index);
    const cellId = requireId(cell.cellId, "Hex cell identity");
    const locationId = requireId(cell.locationId, "World location identity");
    const q = requireCoordinate(cell.q, "Hex q");
    const r = requireCoordinate(cell.r, "Hex r");
    const coordinateKey = q + "," + r;
    if (cellIds.has(cellId)) throw new TypeError("Duplicate hex cell identity: " + cellId + ".");
    if (locationIds.has(locationId)) throw new TypeError("Duplicate world location identity: " + locationId + ".");
    if (coordinates.has(coordinateKey)) throw new TypeError("Duplicate axial coordinate: " + coordinateKey + ".");
    cellIds.add(cellId);
    locationIds.add(locationId);
    coordinates.add(coordinateKey);
    return { cellId, locationId, q, r };
  });

  return freezeDeep({
    contractVersion: "hermit.hex-tabletop.v1",
    orientation: "pointy-top",
    plane: "xz",
    origin: "center",
    hexSize: input.hexSize,
    cells
  });
}

function validateMapping(mapping) {
  requireRecord(mapping, "Hex tabletop mapping");
  if (mapping.contractVersion !== "hermit.hex-tabletop.v1" ||
      mapping.orientation !== "pointy-top" || mapping.plane !== "xz" || mapping.origin !== "center") {
    throw new TypeError("Unsupported hex tabletop mapping contract.");
  }
  if (!Number.isFinite(mapping.hexSize) || mapping.hexSize <= 0 || mapping.hexSize > MAX_HEX_SIZE ||
      !Array.isArray(mapping.cells) || mapping.cells.length === 0 || mapping.cells.length > MAX_CELLS) {
    throw new TypeError("Invalid hex tabletop mapping.");
  }
  for (const cell of mapping.cells) {
    requireRecord(cell, "Hex cell");
    requireId(cell.cellId, "Hex cell identity");
    requireId(cell.locationId, "World location identity");
    requireCoordinate(cell.q, "Hex q");
    requireCoordinate(cell.r, "Hex r");
  }
}

/** Maps one stable world cell to its center and six table-local vertices. */
export function mapHexTabletopCell(mapping, cellId) {
  validateMapping(mapping);
  requireId(cellId, "Hex cell identity");
  const cell = mapping.cells.find(item => item.cellId === cellId);
  if (!cell) return null;
  const size = mapping.hexSize;
  const x = Math.sqrt(3) * size * (cell.q + cell.r / 2);
  const z = 1.5 * size * cell.r;
  const vertices = Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 180) * (60 * index - 30);
    return Object.freeze({
      x: x + size * Math.cos(angle),
      y: 0,
      z: z + size * Math.sin(angle)
    });
  });
  return freezeDeep({
    cellId: cell.cellId,
    locationId: cell.locationId,
    axial: { q: cell.q, r: cell.r },
    localPosition: { x, y: 0, z },
    vertices
  });
}

/** Resolves a table-local XZ point to a mapped hex cell, or null outside it. */
export function resolveHexTabletopCellAtPoint(mapping, point) {
  validateMapping(mapping);
  requireRecord(point, "Hex tabletop point");
  if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) {
    throw new TypeError("Hex tabletop point coordinates must be finite.");
  }
  const size = mapping.hexSize;
  const fractionalQ = (Math.sqrt(3) / 3 * point.x - point.z / 3) / size;
  const fractionalR = (2 / 3 * point.z) / size;
  let x = fractionalQ;
  let z = fractionalR;
  let y = -x - z;
  let rx = Math.round(x);
  let ry = Math.round(y);
  let rz = Math.round(z);
  const dx = Math.abs(rx - x);
  const dy = Math.abs(ry - y);
  const dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy > dz) ry = -rx - rz;
  else rz = -rx - ry;
  const q = rx;
  const r = rz;
  const cell = mapping.cells.find(item => item.q === q && item.r === r);
  if (!cell) return null;
  const mapped = mapHexTabletopCell(mapping, cell.cellId);
  const dxWorld = point.x - mapped.localPosition.x;
  const dzWorld = point.z - mapped.localPosition.z;
  const normalizedDistance = Math.max(
    Math.abs(dxWorld),
    Math.abs(0.5 * dxWorld + Math.sqrt(3) / 2 * dzWorld),
    Math.abs(0.5 * dxWorld - Math.sqrt(3) / 2 * dzWorld)
  );
  return normalizedDistance <= Math.sqrt(3) / 2 * size
    ? Object.freeze({ cellId: cell.cellId, locationId: cell.locationId })
    : null;
}
