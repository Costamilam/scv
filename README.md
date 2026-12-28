# Validator e Control v2

Consulte os guias de API, fluxogramas e migração de [validator](packages/validator/README.md) e [control](packages/control/README.md). O primeiro normaliza e valida a árvore de dados; o segundo mantém a entrada bruta e gerencia a interação e o envio.

## Builds e testes do workspace

Execute `pnpm install` na raiz. O pnpm usa as dependências declaradas nos pacotes para ordenar os builds e compilar cada pacote selecionado uma única vez **por comando**, sem cache entre execuções.

| Comando na raiz | Bibliotecas compiladas antes dos testes |
| --- | --- |
| `npm run test:utils` | `utils` |
| `npm run test:validator` | `utils` → `validator` |
| `npm run test:control` | `utils` → `validator` → `control` |
| `npm run test` | `utils` → `validator` → `control`, uma vez para as três suítes |

O comando agregado seleciona as dependências transitivas com `@packages/*-tests^...`, verifica os tipos dos testes e executa Vitest nos pacotes `*-tests`. Cada pacote de testes também aceita `npm run test` no próprio diretório.

`npm run build` compila os pacotes que têm script de build. Para um único alvo com suas dependências, use `npm run build:control`, por exemplo. O filtro `@packages/control...` inclui o alvo; `@packages/control^...` seleciona apenas suas dependências. O script `build` local de cada biblioteca ou demo compila somente aquele pacote.

## ✅ Resumo do pacote validator

O pacote em `index.ts` é uma biblioteca de validação estrutural para objetos e campos, com foco em esquemas declarativos. Ela permite definir regras para cada propriedade de um objeto, validar o conjunto completo e também validar um campo específico por caminho (como `address.street` ou `items.0.name`).

Em termos práticos, ele funciona como um validador de formulários/DTOs em TypeScript: você cria schemas com `group(...)`, define campos com `field(...)` e compõe regras namespaced como `string.min(...)`, `number.min(...)`, `list.max(...)` e `group.truncate()`.

---

## 🧩 Arquitetura principal

### 1) `Validator`
A classe central está em `validator.ts`. Ela representa:

- um schema de grupo ou de campo;
- uma coleção de regras;
- metadados opcionais;
- suporte a validação recursiva e navegação por caminho.

Ela expõe os métodos:

- `validate(data, options?)`: valida todos os campos e retorna uma `Promise`;
- `validateAt(path, data, options?)`: valida um campo por caminho e retorna uma `Promise`;
- `meta`: getter com os metadados agregados do schema.

Internamente, o `Validator` percorre as regras e retorna erros no formato:

- `field`
- `rule`
- `message`

O uso de `stopOnFirstError` também é suportado.

---

### 2) `group(...)`
Em `group.ts`, a função `group()` cria um schema para objetos. Ela recebe um mapa de campos e devolve um `Validator` de grupo.

Exemplo de ideia:

- `group({ name: field(required(), string(), string.min(2)), age: field(number(), number.min(0)) })`

Esse schema valida todo o objeto e também permite validação pontual via `validateAt`.

---

### 3) Tipos e contratos
Em `types.ts` estão os contratos compartilhados; as regras específicas ficam nos módulos `types/string.ts`, `types/number.ts` e `types/boolean.ts`:

- `ValidationError`
- `ValidationResult`
- `ValidateOptions`
- `FieldMetadata`
- `FieldValidator`
- `FieldValidatorGroup`

Esses tipos deixam claro que cada regra é um objeto com:

- `metadata`
- `validate(field, value, data, context)`, que retorna `Promise`

Ou seja, cada regra é uma função de validação com contexto do campo e do dado completo.

---

## 🔧 Regras prontas

### Validações gerais
Em `general.ts`, ficam as operações gerais:

- `field(...)`: cria um validador a partir de várias regras;
- `meta(...)`: adiciona dados auxiliares sem validar;
- `required()`: exige valor preenchido;
- `oneOf()`: exige que o valor esteja em uma lista;
- `test()`: valida com callback síncrono ou assíncrono;
- `transform()`: transforma valores antes ou depois da validação;
- `when()`: seleciona regras com base nos dados ou no contexto;
- `rules()`: agrupa várias regras em um array tipado.

Essa camada permite validações cruzadas: cada regra recebe o objeto pai como `data` e pode ler a raiz em `context.root`.

---

### Strings
O namespace chamável `string()` valida o tipo. As demais regras e transformações são propriedades do namespace:

- `string()`
- `string.min()`
- `string.max()`
- `string.pattern()`
- `string.email()`
- `string.trim()`

Essas regras verificam tipo e comprimento, regex e formato de e-mail.

---

### Números
O namespace `number()` valida o tipo numérico e também oferece:

- `number()`
- `number.integer()`
- `number.min()` / `number.max()`
- `number.more()` / `number.less()`
- `number.positive()` / `number.negative()`
- `number.parse()`

São validações numéricas com mensagens automáticas.

---

### Booleano
`boolean()` valida o tipo; `boolean.parse()` converte valores reconhecidos como `on/off` e `1/0`.

### Objetos e listas
`group(...)` define campos de objetos; `group.omit(...)` remove propriedades explicitamente e `group.truncate()` mantém somente as propriedades declaradas no schema. `list(...)` valida itens e oferece `list.min(...)`, `list.max(...)` e `list.truncate()`.

Essas regras são importantes porque o pacote lida com estruturas complexas:

- objetos dentro de objetos;
- arrays de strings e objetos;
- erros com prefixos de caminho:
  - `address.city`
  - `tags[0]`
  - `items[1].name`

---

## 🔁 Como o fluxo de validação funciona

O funcionamento geral é:

1. você define um schema com `group(...)`;
2. cada campo é criado com `field(...)`;
3. cada campo recebe uma ou mais regras;
4. `await schema.validate(data)` executa todos os `before`, verifica as regras e executa os `after`;
5. falhas de dados geram erros `{ field, rule, message }`; falhas técnicas rejeitam a Promise;
6. `validateAt()` normaliza a árvore e restringe as verificações e o pós-processamento ao alvo e seus descendentes.

---

## 🎯 O que o pacote faz, em uma frase

Ele é um validador de schemas em TypeScript para objetos, com suporte a campos simples, regras compostas, metadata, validação aninhada e arrays, retornando erros padronizados.

Se quiser, posso seguir com uma segunda parte e mostrar:
- um exemplo completo de uso do pacote;
- uma explicação de cada função com exemplos de código;
- ou um mapa mental do fluxo de validação passo a passo.