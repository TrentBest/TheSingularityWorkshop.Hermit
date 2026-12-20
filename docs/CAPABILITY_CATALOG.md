# Host capability catalog

Hermit needs to discover what the current shell can actually present and do. A browser, desktop app, server and VR shell may expose different capabilities. The catalog is a declarative description supplied by the host; it is not an executable plugin and it is not a permission grant.

## Contract

```js
{
  version: 1,
  capabilities: [
    {
      id: "scene.inspect",
      shell: "browser",
      title: "Inspect an object",
      description: "Read the selected object's observed properties.",
      risk: "read-only",
      approvalRequired: false,
      examples: ["Inspect the glass vessel"],
      inputSchema: {
        type: "object",
        properties: { objectId: { type: "string", maxLength: 80 } },
        required: ["objectId"],
        additionalProperties: false
      },
      presentation: { surface: "inspector", icon: "search" }
    }
  ]
}
```

`src/capability-catalog.js` provides:

- `validateCapabilityCatalog(catalog)` — validates version 1, stable IDs unique within each shell (the same ID may be reused by another shell for the same shared meaning), bounded descriptions/examples, risk and approval metadata, optional scalar-only input schemas, and presentation hints. The returned snapshot is frozen.
- `discoverCapabilities(catalog, shell)` — returns only entries declared for the active shell.
- `findCapability(catalog, shell, id)` — resolves an ID only within that shell.
- `validateCapabilityInput(catalog, shell, id, input)` — validates untrusted arguments against the selected capability's declared schema, rejects unknown/missing properties, accessors, symbols, wrong scalar types, bounds and enum violations, then returns a detached frozen snapshot.
- `describeCapabilities(catalog, shell)` — produces a presentation-safe description for discovery UI.

The next boundary is [`CAPABILITY_DISPATCH.md`](CAPABILITY_DISPATCH.md): the host-owned dispatcher validates inputs, requires host authorization on every invocation, requires approval when either host policy or catalog metadata says so, and invokes only host-injected handlers. Catalog metadata never grants permission or supplies executable code.

The schema is intentionally a small supported subset, not a general JSON Schema engine. Capability identity is scoped by the pair `(shell, id)`: two hosts may advertise the same stable ID to represent the same portable semantic capability, while duplicate IDs inside one shell are rejected. `validateCapabilityInput` is the argument gate before a trusted host adapter is called; it is not an authorization decision. Unknown fields and schema keywords fail closed. Catalogs are bounded to 64 entries; examples to 8 per entry; input properties to 32. Argument validation accepts only own data properties and returns a frozen copy so host adapters do not receive the caller's mutable object. Capability descriptions contain no handler, callback, URL, script, or executable payload.

## Authority boundary

`available` means the shell advertises the capability, not that the current user or task is authorized to invoke it. The host must independently authenticate the principal, resolve current context, enforce grants and policy, obtain approval when required, validate action arguments, execute through a trusted adapter, and verify the resulting environment state. A catalog's `approvalRequired` and `risk` fields are useful disclosure metadata, not a substitute for host policy. Never execute a handler or trust a permission from catalog data.

Research references are a separate read-only data boundary, not capabilities in this action catalog. The host-injected research adapter is documented in [Hermit bounded research adapter](HERMIT_RESEARCH_ADAPTER.md); it cannot register tools or invoke environment handlers.

The catalog module is a tested provider-neutral contract and is now wired to the Pages browser playground through its host-owned fixture catalog in `src/playground-capabilities.js`. Voice discovery reads that shell-provided catalog rather than maintaining a second hard-coded capability list. Voice action parsing also checks the active shell catalog before it returns an actionable intent; an unadvertised capability is rejected, and catalog-declared approval/high-risk metadata prevents automatic execution. This is not yet a production shell registry or live Hermit planner integration. The provider-neutral host dispatcher now supplies a tested authorization/approval gate and trusted-handler registry. It is not yet wired to the browser playground or a production host. The planned Hermit semantic-GUI authoring integration ([Hermit #16](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/16), [GUI #52](https://github.com/TrentBest/TheSingularityWorkshop.GUI/issues/52)) must keep this catalog descriptive: a GUI package/adapter capability can be discovered here, but catalog metadata cannot load code, authorize actions, or substitute for GUI's own semantic validation. Next work should provide equivalent host-owned catalogs to AnyApp and VR shells, render descriptions through GUI, and integrate dispatch with live host policy, environment verification and audit.

## Tests

Run `npm test`. Tests cover shell isolation, stable IDs, unsupported versions, duplicate IDs, bounds, executable/unknown fields, accessors, the restricted input-schema vocabulary, and host dispatch authorization/approval ordering.