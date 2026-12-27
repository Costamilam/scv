# @packages/control-tests

Suite Vitest que verifica o state manager `@packages/control` integrado ao schema `@packages/validator`.

## Tecnologia e dependências

- Vitest como runner e assertions.
- TypeScript com checagem `tsc --noEmit`.
- Workspace packages `@packages/control` e `@packages/validator`, compilados antes dos testes.

## Scripts (`npm run ...`)

Executados dentro de `packages/control-tests`:

- `npm run build` — compila `validator` e `control`, depois checa os testes sem emitir arquivos.
- `npm run start` — compila as dependências e inicia Vitest em modo watch/interativo.
- `npm run test` — compila as dependências e executa a suite uma vez.

A raiz oferece `npm run build:control-tests` e `npm run test:control`.

## O que é testado

O arquivo `control.test.ts` cobre:

- tracking de `values`, `initialValues`, touched, dirty, changed e estado de submissão;
- `submit`, contagem de submissões e comportamento de valid/submitting;
- `getError`, `getErrors` e `getField`, incluindo estados derivados por caminho;
- subscriptions sem filtro, por chave e por mapa de filtros;
- metadados do control combinados com metadados do schema e overrides por campo;
- handlers genéricos de change/focus/blur e o ciclo de registro/cleanup de DOM;
- `register` com path explícito e leitura de checkbox;
- reset do baseline e limpeza de touched, submitted, erros e contador;
- `destroy`, remoção de subscriptions e prevenção de novas notificações.
