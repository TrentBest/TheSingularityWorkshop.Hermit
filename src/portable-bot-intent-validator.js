const ROOT_FIELDS = new Set(["schema", "version", "intentId", "goals", "constraints", "branches", "fallback", "rationale"]);
const GOAL_FIELDS = new Set(["id", "capability", "capabilityVersion", "parameters", "priority"]);
const BRANCH_FIELDS = new Set(["id", "when", "goals"]);
const PREDICATE_FIELDS = new Set(["field", "operator", "value"]);
const FALLBACK_FIELDS = new Set(["behavior", "reason"]);
const OPERATORS = new Set([
  "equals", "notEquals", "greaterThan", "greaterThanOrEqual",
  "lessThan", "lessThanOrEqual", "in", "notIn"
]);
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const CAPABILITY = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;
const FIELD = /^[A-Za-z][A-Za-z0-9_.-]*$/;
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const primitive = value => value === null || ["string", "number", "boolean"].includes(typeof value);

export function validatePortableBotIntent(value) {
  const diagnostics = [];
  const add = (code, path, message) => diagnostics.push(Object.freeze({ code, path, message }));
  const checkFields = (object, allowed, path) => {
    for (const key of Object.keys(object)) {
      if (!allowed.has(key)) add("unknown-field", path ? `${path}.${key}` : key, "Field is not allowed by this contract version.");
    }
  };
  const required = (object, keys, path) => {
    for (const key of keys) {
      if (!own(object, key)) add("required", path ? `${path}.${key}` : key, "Required field is missing.");
    }
  };
  const boundedString = (item, path, min, max, pattern, code = "invalid-string") => {
    if (typeof item !== "string" || item.length < min || item.length > max || (pattern && !pattern.test(item))) {
      add(code, path, `Expected a string of length ${min}..${max} matching the declared identifier format.`);
      return false;
    }
    return true;
  };

  if (!record(value)) {
    add("invalid-object", "$", "Intent must be a JSON object.");
    return Object.freeze({ valid: false, diagnostics: Object.freeze(diagnostics) });
  }

  checkFields(value, ROOT_FIELDS, "");
  required(value, ["schema", "version", "intentId", "goals"], "");
  if (value.schema !== "hermit.portable-bot-intent") add("unsupported-schema", "schema", "Expected hermit.portable-bot-intent.");
  if (value.version !== "0.1.0") add("unsupported-version", "version", "Only intent version 0.1.0 is supported.");
  if (own(value, "intentId")) boundedString(value.intentId, "intentId", 1, 256, /^[A-Za-z][A-Za-z0-9+.-]*:/);

  const goalIds = new Set();
  if (own(value, "goals")) {
    if (!Array.isArray(value.goals) || value.goals.length < 1 || value.goals.length > 128) {
      add("invalid-goals", "goals", "Expected an array containing 1..128 goals.");
    } else {
      value.goals.forEach((goal, index) => {
        const path = `goals[${index}]`;
        if (!record(goal)) {
          add("invalid-goal", path, "Goal must be an object.");
          return;
        }
        checkFields(goal, GOAL_FIELDS, path);
        required(goal, ["id", "capability", "capabilityVersion", "parameters", "priority"], path);
        if (own(goal, "id") && boundedString(goal.id, `${path}.id`, 1, 128, IDENTIFIER)) {
          if (goalIds.has(goal.id)) add("duplicate-goal-id", `${path}.id`, "Goal IDs must be unique within an intent.");
          goalIds.add(goal.id);
        }
        if (own(goal, "capability")) boundedString(goal.capability, `${path}.capability`, 3, 160, CAPABILITY);
        if (own(goal, "capabilityVersion")) boundedString(goal.capabilityVersion, `${path}.capabilityVersion`, 1, 64, null);
        if (own(goal, "parameters") && !record(goal.parameters)) add("invalid-parameters", `${path}.parameters`, "Parameters must be an object.");
        if (own(goal, "priority") && (!Number.isInteger(goal.priority) || goal.priority < 0 || goal.priority > 1000)) {
          add("invalid-priority", `${path}.priority`, "Priority must be an integer from 0 through 1000.");
        }
      });
    }
  }

  if (own(value, "constraints")) {
    if (!Array.isArray(value.constraints) || value.constraints.length > 128) {
      add("invalid-constraints", "constraints", "Expected an array containing at most 128 constraints.");
    } else {
      value.constraints.forEach((constraint, index) => {
        const path = `constraints[${index}]`;
        if (!record(constraint)) {
          add("invalid-constraint", path, "Constraint must be an object.");
          return;
        }
        const allowedConstraintFields = constraint.kind === "budget"
          ? new Set(["kind", "name", "maximum"])
          : constraint.kind === "prohibit"
            ? new Set(["kind", "capability"])
            : new Set(["kind"]);
        checkFields(constraint, allowedConstraintFields, path);
        if (constraint.kind === "budget") {
          required(constraint, ["kind", "name", "maximum"], path);
          if (own(constraint, "name")) boundedString(constraint.name, `${path}.name`, 1, 128, IDENTIFIER);
          if (own(constraint, "maximum") && (typeof constraint.maximum !== "number" || !Number.isFinite(constraint.maximum) || constraint.maximum < 0)) {
            add("invalid-budget", `${path}.maximum`, "Budget maximum must be a finite non-negative number.");
          }
        } else if (constraint.kind === "prohibit") {
          required(constraint, ["kind", "capability"], path);
          if (own(constraint, "capability")) boundedString(constraint.capability, `${path}.capability`, 3, 160, CAPABILITY);
        } else {
          add("invalid-constraint-kind", `${path}.kind`, "Constraint kind must be budget or prohibit.");
        }
      });
    }
  }

  const branchIds = new Set();
  if (own(value, "branches")) {
    if (!Array.isArray(value.branches) || value.branches.length > 32) {
      add("invalid-branches", "branches", "Expected an array containing at most 32 branches.");
    } else {
      value.branches.forEach((branch, index) => {
        const path = `branches[${index}]`;
        if (!record(branch)) {
          add("invalid-branch", path, "Branch must be an object.");
          return;
        }
        checkFields(branch, BRANCH_FIELDS, path);
        required(branch, ["id", "when", "goals"], path);
        if (own(branch, "id") && boundedString(branch.id, `${path}.id`, 1, 128, IDENTIFIER)) {
          if (branchIds.has(branch.id)) add("duplicate-branch-id", `${path}.id`, "Branch IDs must be unique within an intent.");
          branchIds.add(branch.id);
        }
        if (own(branch, "when")) {
          const predicate = branch.when;
          const predicatePath = `${path}.when`;
          if (!record(predicate)) {
            add("invalid-predicate", predicatePath, "Predicate must be an object.");
          } else {
            checkFields(predicate, PREDICATE_FIELDS, predicatePath);
            required(predicate, ["field", "operator", "value"], predicatePath);
            if (own(predicate, "field")) boundedString(predicate.field, `${predicatePath}.field`, 1, 128, FIELD);
            if (own(predicate, "operator") && !OPERATORS.has(predicate.operator)) {
              add("unsupported-operator", `${predicatePath}.operator`, "Predicate operator is not supported.");
            }
            if (own(predicate, "value")) {
              const operator = predicate.operator;
              const item = predicate.value;
              if (operator === "in" || operator === "notIn") {
                if (!Array.isArray(item) || item.length < 1 || item.length > 32 || !item.every(primitive)) {
                  add("invalid-membership-value", `${predicatePath}.value`, "Membership operators require an array of 1..32 primitive values.");
                }
              } else if (["greaterThan", "greaterThanOrEqual", "lessThan", "lessThanOrEqual"].includes(operator)) {
                if (typeof item !== "number" || !Number.isFinite(item)) {
                  add("invalid-comparison-value", `${predicatePath}.value`, "Ordered comparisons require a finite numeric value.");
                }
              } else if (operator === "equals" || operator === "notEquals") {
                if (!primitive(item)) add("invalid-equality-value", `${predicatePath}.value`, "Equality operators require a primitive scalar value.");
              }
            }
          }
        }
        if (own(branch, "goals")) {
          if (!Array.isArray(branch.goals) || branch.goals.length < 1 || branch.goals.length > 128) {
            add("invalid-branch-goals", `${path}.goals`, "Branch goals must contain 1..128 goal IDs.");
          } else {
            branch.goals.forEach((goalId, goalIndex) => {
              const goalPath = `${path}.goals[${goalIndex}]`;
              if (!boundedString(goalId, goalPath, 1, 128, IDENTIFIER)) return;
              if (!goalIds.has(goalId)) add("unknown-goal-reference", goalPath, "Branch references a goal ID that is not declared.");
            });
          }
        }
      });
    }
  }

  if (own(value, "fallback")) {
    const fallback = value.fallback;
    if (!record(fallback)) {
      add("invalid-fallback", "fallback", "Fallback must be an object.");
    } else {
      checkFields(fallback, FALLBACK_FIELDS, "fallback");
      required(fallback, ["behavior", "reason"], "fallback");
      if (fallback.behavior !== "reject") add("unsafe-fallback", "fallback.behavior", "Only explicit reject fallback behavior is supported.");
      if (own(fallback, "reason")) boundedString(fallback.reason, "fallback.reason", 1, 512, null);
    }
  }
  if (own(value, "rationale") && (typeof value.rationale !== "string" || value.rationale.length > 2048)) {
    add("invalid-rationale", "rationale", "Rationale must be a string of at most 2048 characters.");
  }

  return Object.freeze({
    valid: diagnostics.length === 0,
    diagnostics: Object.freeze(diagnostics)
  });
}
