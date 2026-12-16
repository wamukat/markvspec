# MarkVSpec 0.8.0 release notes

Follow a value from a screen entry through a business decision to a displayed field. Reuse the same decision for visibility and validation, and see which inputs prevent an evaluation.

## Changes since 0.7.1

- Declare types and origins in Action Data or Screen Data and read them with `${model.*}`. Specify when to save, restore, consume or discard data shared between screens.
- Use Business Rule Inputs and Results to define local aliases and named decisions. Reference `${rule.*}` throughout a document. Natural language remains useful for explanations. Only structured expressions are evaluated.
- Entry Points distinguish absent keys from blank values, conversion and correction. Use `after initial display` for work following the initial response and `send when` for conditional request parameters.
- Bind a displayed value, text or label through the corresponding property. Omit source when the origin is unambiguous. Review data provenance, decisions and unresolved inputs in preview and exported documents.
- Improved template and partial references, validation details, transition diagram labels and trailing print pages. The standalone CLI includes the dependency for rendering diagrams.

## Migration

Keep a baseline of your documents and exports. Review mixed initial GET requests and server processing, nested validation lists in request parameters, repeated keys with multiple array levels and missing partial states. Check the purpose of each external src before editing it.

Match the extension and CLI versions and follow the [migration guide](../guide/migration.md). Validate related files together.

```sh
markvspec validate "**/*.vspec.md" --fail-on-warnings
```

Review unresolved inputs and verify request counts and retention in the application.
