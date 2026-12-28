# @packages/validator-tests

Suite de testes automatizados da API pública de `@packages/validator`. Os testes verificam composição de schemas, regras, transformações, contextos, metadados, tipos de erro e contratos assíncronos.

## Tecnologia e dependências

- Vitest como runner e biblioteca de assertions.
- TypeScript com checagem via `tsc --noEmit`.
- `@packages/validator` construído antes dos testes.

## Scripts (`npm run ...`)

Execute `npm run test` neste diretório ou `npm run test:validator` na raiz. O comando compila `utils` e `validator`, verifica os tipos com `tsc --noEmit` e executa Vitest. Na raiz, `npm run test` executa todas as suítes com builds compartilhados.

## O que é testado

- `api.test.ts` — exports públicos, namespaces disponíveis, ausência de aliases removidos e construção via `Validator`, `field` e `group`.
- `general.test.ts` — `required`, `meta`, `oneOf`, `test`, `rules`, ramos de `when`, callbacks assíncronos e valores isolados.
- `phases.test.ts` — registra a ordem de callbacks em `before`, regras e `after`, compara a saída integral com `validateAt`, verifica caminhos e a parada no primeiro erro.
- `group.test.ts` — schemas planos e aninhados, prefixos de erro, metadados, `group.omit/truncate`, `validateAt`, primeira falha e Promise de todas as APIs.
- `list.test.ts` — arrays, validação por item, caminhos indexados como `campo[0]`, limites mínimo/máximo e `list.truncate`.
- `string.test.ts` — tipo, comprimento, regex, e-mail, mensagens customizadas, trim/maiúsculas/minúsculas e regex global/pegajosa.
- `number.test.ts` — números válidos, `NaN`, parse de string, inteiros, limites inclusivos/exclusivos e positivos/negativos.
- `boolean.test.ts` — booleano estrito e parsing de valores boolean-compatible sem deixar entradas não reconhecidas inválidas silenciosamente.
- `transform.test.ts` — transformações before/after, transformações assíncronas, deep copy, tipos embutidos, referência circular e propagação de rejeições.
- `context.test.ts` — contexto em `when`, `test`, `oneOf`, transformações e `validateAt`, isolamento dos dados externos, colisões de nomes e condições assíncronas.
