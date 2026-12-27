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

Essa camada permite tanto validações simples quanto cruzadas entre campos, porque a função `validate` recebe o objeto inteiro como `data`.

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
4. `await validate()` percorre os campos e aguarda as regras;
5. se alguma falhar, gera um erro `{ field, rule, message }`;
6. `validateAt()` navega por um caminho e valida somente aquele ponto.

A parte mais interessante é o suporte de navegação por caminho em estruturas aninhadas e arrays, feito pela lógica interna de `#navigate` em `validator.ts`. Isso permite validar `users.0.email` ou `profile.address.city` sem revalidar tudo.

---

## 🎯 O que o pacote faz, em uma frase

Ele é um validador de schemas em TypeScript para objetos, com suporte a campos simples, regras compostas, metadata, validação aninhada e arrays, retornando erros padronizados.

Se quiser, posso seguir com uma segunda parte e mostrar:
- um exemplo completo de uso do pacote;
- uma explicação de cada função com exemplos de código;
- ou um mapa mental do fluxo de validação passo a passo.