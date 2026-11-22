# Validator Demos

Runnable, documented examples for the public `@packages/validator` API. Source files are grouped by the same areas as the validator package; each log is followed by a comment with its expected output.

## Commands

- `pnpm --filter @packages/validator-demos build` compiles all demo files.
- `pnpm --filter @packages/validator-demos run run` builds and executes every demo.
- `pnpm --filter @packages/validator-demos dev` watches and executes the full demo entry point.
- `pnpm --filter @packages/validator-demos one types/string` executes only the string examples.

Available individual demos are `general`, `group`, `list`, `types/string`, `types/number`, `types/boolean`, `context`, and `transform`.
