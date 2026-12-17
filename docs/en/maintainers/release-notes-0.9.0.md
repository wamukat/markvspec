# MarkVSpec 0.9.0 release notes

## Added

- Compare regions that change across states for each viewport. Follow a comparison to its State View and use markers to find definitions.
- Trace each action outcome in a Mermaid flowchart alongside the transition table. Dashed arrows distinguish failure paths.

## Changed

- VS Code and the CLI now share PDF rendering. Continued tables repeat state and viewport context. Printed rules retain their messages and codes.
- Updated the icon, preview controls, wireframe colors and documentation screenshots.

## Upgrade from 0.8.0 to 0.9.0

Update the CLI and VS Code extension together. Export a screen such as Login again and review the state comparison, transition diagram and PDF page breaks.

Revalidate [nested request keys](../reference/actions.md#nested-request-keys) such as `questions[].options[].id` in `request.params`. Validation distinguishes parent and child rows and checks the full source path. `evaluate` expands only one level. Active nested parameters report `blocked` and the request has `ready: false`.

```sh
markvspec validate "**/*.vspec.md" --fail-on-warnings
```
