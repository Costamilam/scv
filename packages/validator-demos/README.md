# @packages/validator-demos

Conjunto de exemplos executáveis da API pública de `@packages/validator`. Cada arquivo demonstra uma área do pacote e registra o resultado esperado junto ao código.

## Tecnologia e dependências

- TypeScript.
- `tsx` para executar os arquivos TypeScript e observar mudanças.
- `@packages/validator` via dependência workspace.

## Scripts (`npm run ...`)

Executados dentro de `packages/validator-demos`:

- `npm run build` — compila `@packages/validator` e faz a checagem/compilação TypeScript das demos.
- `npm run start` — compila o validator e executa TypeScript em modo watch.
- `npm run dev` — compila o validator e inicia `tsx watch src/index.ts`.
- `npm run all` — compila tudo e executa `dist/index.js`, rodando todas as demos.
- `npm run one` — compila tudo e usa `scripts/run-one.ts` para selecionar uma demo.

A raiz também oferece `npm run build:validator-demos` e `npm run run:validator-demos`.

## O que cada demo faz

- `general` — composição de `field`, `required`, metadados, `oneOf`, `test`, `when`, `merge`, `replace` e `rules`.
- `group` — schemas de objetos planos/aninhados, metadados de campos, `group.omit`, `group.truncate` e `validateAt`.
- `list` — validação de cada item, limites mínimo/máximo, erros indexados e truncamento de arrays.
- `types/string` — validação de string, comprimento, regex, e-mail e normalização por trim/case.
- `types/number` — tipo numérico, NaN, parsing, inteiros, limites e sinal positivo/negativo.
- `types/boolean` — booleano estrito e parsing de formatos boolean-compatible.
- `context` — contexto externo em regras condicionais, testes, allowed values e transformações.
- `transform` — stages before/after, transformações assíncronas e uso do contexto de validação.

Exemplo de execução individual: `npm run one -- types/string`.
