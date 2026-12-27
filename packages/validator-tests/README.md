# @packages/validator-tests

Suite de testes automatizados da API pública de `@packages/validator`. Os testes verificam composição de schemas, regras, transformações, contextos, metadados, tipos de erro e contratos assíncronos.

## Tecnologia e dependências

- Vitest como runner e biblioteca de assertions.
- TypeScript com checagem via `tsc --noEmit`.
- `@packages/validator` construído antes dos testes.

## Scripts (`npm run ...`)

Executados dentro de `packages/validator-tests`:

- `npm run build` — compila o pacote `validator` e faz a checagem TypeScript da suite sem emitir arquivos.
- `npm run start` — compila `validator` e inicia Vitest em modo watch/interativo.
- `npm run test` — compila `validator` e executa todos os testes uma vez.

A raiz oferece `npm run build:validator-tests`, `npm run test:watch` e `npm run test` para ambas as suites.

## O que é testado

- `api.test.ts` — exports públicos, namespaces disponíveis, ausência de aliases removidos e construção via `Validator`, `field` e `group`.
- `general.test.ts` — `required`, `meta`, `oneOf`, `test`, `rules`, branches `merge/replace`, callbacks assíncronos e campo standalone.
- `group.test.ts` — schemas planos e aninhados, prefixos de erro, metadados, `group.omit/truncate`, `validateAt`, primeira falha e Promise de todas as APIs.
- `list.test.ts` — arrays, validação por item, caminhos indexados como `campo[0]`, limites mínimo/máximo e `list.truncate`.
- `string.test.ts` — tipo, comprimento, regex, e-mail, mensagens customizadas, trim/maiúsculas/minúsculas e regex global/pegajosa.
- `number.test.ts` — números válidos, `NaN`, parse de string, inteiros, limites inclusivos/exclusivos e positivos/negativos.
- `boolean.test.ts` — booleano estrito e parsing de valores boolean-compatible sem deixar entradas não reconhecidas inválidas silenciosamente.
- `transform.test.ts` — transformações before/after, transformações assíncronas, deep copy, tipos embutidos, referência circular e propagação de rejeições.
- `context.test.ts` — contexto em `when`, `test`, `oneOf`, transforms e `validateAt`, precedência de contexto e branches condicionais assíncronas.
