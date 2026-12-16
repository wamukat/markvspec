# CodeGraph adoption decision (#1419)

Defer installation and a pilot. Three of the four searches below returned fewer than 11 lines. Reviewing the specification, tests and rendered output still takes work. For broad results, narrow the search to definitions or relevant packages first. Revisit a pilot if tracing callers across packages regularly produces excessive output or missed references.

The candidate is [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) ([package manifest](https://github.com/colbymchenry/codegraph/blob/main/package.json) for `@colbymchenry/codegraph` 1.6.7, [MIT license](https://github.com/colbymchenry/codegraph/blob/main/LICENSE)). The upstream README describes extraction of definitions, calls and imports for TypeScript, JavaScript, Python, Go and other languages. It stores the graph and full-text index in a local SQLite database at `.codegraph/codegraph.db`. MCP uses local standard input and output. Usage telemetry has a separate setting.

## Search baseline

Each row runs `git grep -n -w SYMBOL 82e4cc6 -- 'packages/*/src/*.ts'`. Time is the median of three searches after a warm-up on one machine. File counts cover matches. Bytes measure stdout. These measurements exclude task completion time and token counts. We did not run CodeGraph or measure savings.

| SYMBOL | Lines | Files | Bytes | ms |
| --- | ---: | ---: | ---: | ---: |
| parseMarkVSpec | 256 | 8 | 34221 | 168.5 |
| validateMarkVSpec | 5 | 4 | 473 | 187.0 |
| stateScreenElementsForModel | 9 | 5 | 1013 | 140.2 |
| renderDesignDocumentHtml | 4 | 2 | 671 | 153.0 |

## Proposed pilot and usage rules

1. Use an isolated checkout of the same commit without client data. Pin the CLI in a temporary environment, set `CODEGRAPH_TELEMETRY=0` and run `codegraph init`. Register `codegraph serve --mcp --no-telemetry` via stdio only in the trial MCP client. Keep regular settings intact.
2. Locate the definition, callers and tests of each function above. Alternate baseline search and graph-assisted search in fresh sessions with the same model. Record versions, indexing and sync time, tool calls, files actually opened, input tokens, elapsed time, false hits and missed references per run in a comment on #1419.
3. Use the graph to find candidates and run `codegraph sync` after edits. Verify findings against source, tests, DSL documentation, output and ticket acceptance criteria. Stop the trial server and remove its index and temporary environment. Reconsider adoption only if both time and input tokens fall after accounting for indexing, with no increase in misses.
