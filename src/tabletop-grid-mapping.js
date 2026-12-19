const MAX_AXIS_CELLS = 256;
const MAX_TABLE_EXTENT = 100;

function requireInteger(value, label, minimum, maximum) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum)
    throw new RangeError(label + " must be an integer from " + minimum + " to " + maximum + ".");
}
function requireExtent(value, label) {
  if (!Number.isFinite(value) || value <= 0 || value > MAX_TABLE_EXTENT)
    throw new RangeError(label + " must be finite, positive, and no greater than " + MAX_TABLE_EXTENT + ".");
}
function requireCellId(value) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 128)
    throw new TypeError("Cell id must be a non-empty string of at most 128 characters.");
  return value;
}

/**
 * Defines a board in table-local coordinates. The host owns the table's world
 * transform, camera, hit testing, and rendering; this module only maps cells.
 */
export function createTabletopGridMapping(input) {
  if (!input || typeof input !== "object") throw new TypeError("A tabletop grid mapping is required.");
  requireInteger(input.rows, "Rows", 1, MAX_AXIS_CELLS);
  requireInteger(input.columns, "Columns", 1, MAX_AXIS_CELLS);
  requireExtent(input.width, "Tabletop width");
  requireExtent(input.depth, "Tabletop depth");
  return Object.freeze({
    contractVersion: "hermit.tabletop-grid.v1",
    rows: input.rows,
    columns: input.columns,
    width: input.width,
    depth: input.depth,
    origin: "center",
    plane: "xz",
    cellWidth: input.width / input.columns,
    cellDepth: input.depth / input.rows
  });
}

/** Maps a stable game cell identity to the center of its table-local tile. */
export function mapTabletopCell(mapping, cell) {
  validateMapping(mapping);
  if (!cell || typeof cell !== "object") throw new TypeError("A game cell is required.");
  requireInteger(cell.row, "Cell row", 0, mapping.rows - 1);
  requireInteger(cell.column, "Cell column", 0, mapping.columns - 1);
  const cellId = requireCellId(cell.cellId);
  return Object.freeze({
    cellId,
    row: cell.row,
    column: cell.column,
    localPosition: Object.freeze({
      x: ((cell.column + 0.5) / mapping.columns - 0.5) * mapping.width,
      y: 0,
      z: ((cell.row + 0.5) / mapping.rows - 0.5) * mapping.depth
    }),
    localSize: Object.freeze({ width: mapping.cellWidth, depth: mapping.cellDepth })
  });
}

/** Resolves a table-local XZ point to a cell; the outer edge is inclusive. */
export function resolveTabletopCellAtPoint(mapping, point) {
  validateMapping(mapping);
  if (!point || typeof point !== "object" || !Number.isFinite(point.x) || !Number.isFinite(point.z))
    throw new TypeError("A finite table-local XZ point is required.");
  const halfWidth = mapping.width / 2;
  const halfDepth = mapping.depth / 2;
  if (point.x < -halfWidth || point.x > halfWidth || point.z < -halfDepth || point.z > halfDepth)
    return null;
  const column = Math.min(mapping.columns - 1, Math.floor((point.x + halfWidth) / mapping.cellWidth));
  const row = Math.min(mapping.rows - 1, Math.floor((point.z + halfDepth) / mapping.cellDepth));
  return Object.freeze({ row, column });
}

function validateMapping(mapping) {
  if (!mapping || mapping.contractVersion !== "hermit.tabletop-grid.v1")
    throw new TypeError("Unsupported tabletop grid mapping contract.");
  requireInteger(mapping.rows, "Rows", 1, MAX_AXIS_CELLS);
  requireInteger(mapping.columns, "Columns", 1, MAX_AXIS_CELLS);
  requireExtent(mapping.width, "Tabletop width");
  requireExtent(mapping.depth, "Tabletop depth");
}
