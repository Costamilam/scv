# Core Demos

Runnable, documented examples for the public `@packages/core` API. Source files are grouped by the same areas as the core package; each log is followed by a comment with its expected output.

## Commands

- `pnpm --filter @packages/core-demos build` compiles all demo files.
- `pnpm --filter @packages/core-demos run run` builds and executes every demo.
- `pnpm --filter @packages/core-demos dev` watches and executes the full demo entry point.
- `pnpm --filter @packages/core-demos run:one -- types/string` executes only the string examples.

Available individual demos are `general`, `group`, `list`, `types/string`, `types/number`, `types/boolean`, `context`, and `transform`.
