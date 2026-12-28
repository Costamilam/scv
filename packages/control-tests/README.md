# @packages/control-tests

Suite Vitest que verifica o state manager `@packages/control` integrado ao schema `@packages/validator`.

## Tecnologia e dependências

- Vitest como runner e assertions.
- TypeScript com checagem `tsc --noEmit`.
- Workspace packages `@packages/control` e `@packages/validator`, compilados antes dos testes.

## Scripts (`npm run ...`)

Execute `npm run test` neste diretório ou `npm run test:control` na raiz. O comando compila `utils`, `validator` e `control`, verifica os tipos com `tsc --noEmit` e executa Vitest. Na raiz, `npm run test` executa todas as suítes com builds compartilhados.

## O que é testado

`revision.test.ts` usa Promises liberadas manualmente para simular edição, mudança de contexto, reset, destruição e envios concorrentes. Verifica entrada bruta e saída transformada, erros visíveis no blur, caminhos de listas, flags e exceções. Um `EventTarget` real exercita a deduplicação de eventos, `onError` e a remoção de listeners.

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
