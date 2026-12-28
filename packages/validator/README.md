# @packages/validator v2

Valida valores, objetos e listas em TypeScript. O motor normaliza toda a entrada antes de verificar regras, sem modificar os dados originais. Usa [@packages/utils](../utils/README.md) para caminhos e operações sobre dados. Vite gera bundles ESM e CJS; TypeScript gera as declarações em `dist`.

Instale o workspace com `pnpm install` na raiz. Use `npm run build:validator` ou `npm run start:validator` na raiz para compilar `utils` primeiro. Dentro de `packages/validator`, `npm run build` e `npm run start` geram ou observam apenas os bundles e tipos locais. Execute `npm run test:validator` na raiz para testar.

```ts
import { field, group, list, required, string, when } from '@packages/validator';

const schema = group({
  code: field(when({ role: 'admin' }, [required(), string.min(5)])),
  role: field(string.trim(), string.lowercase()),
  users: list(group({ name: field(string.trim(), required()) })),
});

const data = { code: '', role: ' ADMIN ', users: [{ name: ' Ada ' }] };
const all = await schema.validate(data); // code falha: role já é 'admin'
const one = await schema.validateAt('users.0.name', data); // válido

console.log(one.value); // { code: '', role: 'admin', users: [{ name: 'Ada' }] }
```

## Fluxo dos dados

### 1. Execução global

```mermaid
flowchart TD
    A["validate ou validateAt"] --> B["Resolver escopo e copiar entrada e contexto"]
    B --> C["before na árvore inteira: pai antes dos filhos"]
    C --> D["Preparar leitura dos dados normalizados"]
    D --> E["Validar somente o escopo escolhido"]
    E --> F["after no escopo: filhos antes do pai, mesmo com erros"]
    F --> G["Resolver com isValid, errors e value da raiz"]
    B -.->|exceção| X["Rejeitar a Promise e interromper"]
    C -.->|exceção| X
    E -.->|exceção| X
    F -.->|exceção| X
```

Cada fase aguarda os callbacks em sequência. `before` do pai define quais filhos restam após `group.omit`, `group.truncate` ou `list.truncate`. Não presuma que irmãos posteriores já estejam normalizados dentro de `before`. Essa garantia começa nas regras. `after` não dispara revalidação: `isValid` se refere ao valor **antes** desse pós-processamento.

### 2. Escopo, caminhos e erros

```mermaid
flowchart TD
    A{"Escopo"} -->|validate| B["Selecionar a raiz"]
    A -->|validateAt| C["Resolver chaves e índices no schema e na árvore normalizada"]
    C -->|alvo inexistente| X["Rejeitar com erro de caminho"]
    C -->|alvo declarado| D["Selecionar o alvo e seus descendentes"]
    B --> E["Visitar o próximo nó em profundidade"]
    D --> E
    E --> F["Verificar estrutura e avaliar regras na ordem declarada"]
    F --> G["when seleciona regras; registrar erros com caminho completo"]
    G --> H{"Erro com stopOnFirstError?"}
    H -->|sim| J["Encerrar validação e seguir para after"]
    H -->|não| I{"Restam nós no escopo?"}
    I -->|sim| E
    I -->|não| J
```

`validateAt` também executa `before` nos irmãos: não é uma otimização para evitar normalização. Não executa as regras nem `after` dos ancestrais ou irmãos. Uma propriedade declarada, mas ausente em um objeto existente, recebe `undefined` para permitir `required`. Caminho malformado, chave desconhecida, pai inacessível ou índice fora da lista normalizada rejeitam a Promise. Grupos esperam objetos simples; um subgrupo ausente pode ser exigido com `field(required(), group(...))`.

## API

| Entrada | Finalidade |
| --- | --- |
| `new Validator(rules?, fields?, options?)` | Construção direta; `options.listItemValidator` declara o schema de item. Prefira as fábricas. |
| `field(...entries)` | Combina regras, transformações e no máximo uma estrutura de grupo ou lista no mesmo ciclo. |
| `group(fields)` / `group(validator)` | Associa propriedades a validadores ou reutiliza o validador recebido. |
| `list(itemValidator, ...rules)` | Exige array, aplica regras da lista e visita cada item em ordem. |
| `schema.meta` / `meta(metadata)` | Consulta os metadados agregados (`fields`, `items`, regras) ou acrescenta dados sem impor validação. |
| `schema.validate(data, options?)` | Valida toda a entrada e devolve `Promise<ValidationResult>`. |
| `schema.validateAt(path, data, options?)` | Valida um recorte e devolve a raiz copiada, não só o recorte. |

### Regras e transformações

Regras de validação aceitam uma mensagem opcional como último argumento quando indicado abaixo por `msg?`.

| API | Comportamento |
| --- | --- |
| `required(msg?)` | Rejeita `null`, `undefined` e `''`. |
| `oneOf(valuesOrFactory, msg?)` | Exige uma das opções fixas ou calculadas pelo callback. |
| `test(fn, msg?)` | `true`, `null` e `undefined` aprovam; `false` usa a mensagem configurada; uma string é a mensagem de erro. |
| `rules(...validators)` | Devolve um array de regras reutilizáveis. Use `field(...shared)` ou `when(condition, shared)`. |
| `when(condition, ifTrue, ifFalse?)` | Compara todas as propriedades da condição com o pai ou aguarda um predicado. Cada ramo é uma regra ou array de regras; um ramo ausente não faz nada. |
| `transform(fn, metadataOrMode?, mode?)` | Aguarda `fn(value, context)` e substitui o valor local. Precedência: modo explícito, modo textual, primeiro modo nos metadados ou `before`. |
| `string(msg?)`, `string.min(n, msg?)`, `string.max(n, msg?)` | Exigem texto e limites inclusivos de comprimento. |
| `string.email(msg?)`, `string.pattern(regex, msg?)` | Conferem formato básico de e-mail ou expressão regular. |
| `string.trim()`, `string.lowercase()`, `string.uppercase()` | Removem espaços das pontas ou convertem para minúsculas/maiúsculas. |
| `number(msg?)`, `number.integer(msg?)`, `number.parse()` | Exigem número não `NaN`, exigem inteiro ou convertem texto numérico finito não vazio. |
| `number.min(n, msg?)`, `number.max(n, msg?)`, `number.more(n, msg?)`, `number.less(n, msg?)` | Limites `>=`, `<=`, `>` e `<`, respectivamente. |
| `number.positive(msg?)`, `number.negative(msg?)` | Exigem valor acima ou abaixo de zero. |
| `boolean(msg?)`, `boolean.parse()` | Exige booleano ou converte `0/1`, textos `false/true`, `off/on`, `0/1`. |
| `group.omit(...keys)`, `group.truncate()` | Removem as chaves indicadas ou preservam apenas as declaradas no grupo. |
| `list.min(n, msg?)`, `list.max(n, msg?)`, `list.truncate(n?)` | Limites inclusivos de tamanho; o corte usa `n` ou `maxSize`. Limite explícito inválido lança `RangeError` na construção. |

### Contratos

- `ValidateOptions` recebe `context` e `stopOnFirstError` (padrão `false`). Cada `ValidationError` contém `field` (caminho completo ou `null` na raiz), `rule` e `message`. Falhas técnicas rejeitam a Promise; não aparecem em `errors`.
- `ValidationContext` é o contexto de execução. `field`, `data` (pai), `root` e `stopOnFirstError` pertencem ao motor. `schema` contém os metadados da raiz; `metadata`, os do nó atual. `external` contém apenas os dados da aplicação (`ExternalContext`), copiados de `options.context`. Objetos simples e arrays externos são congelados na cópia. As chaves de uma fonte não substituem as de outra.
- `test`, opções dinâmicas e condições funcionais recebem `(value, data, context)`. `transform` recebe `(value, context)`. Por exemplo, `schema.validate(data, { context: { userRole: 'admin' } })` disponibiliza `context.external.userRole` nos callbacks. O limite de uma lista vem de `context.metadata.maxSize`, mesmo que a aplicação envie `maxSize`.
- `Schema<Output>` descreve o contrato e `InferSchemaType<S>` extrai sua saída. As fábricas usam `unknown`: transformações arbitrárias não garantem o tipo da entrada. `GroupFields`, `FieldMetadata`, `FieldValidator`, `FieldValidatorGroup`, `TransformMode`, `TransformRule` e `Rule` tipam a composição.

## Migração da v1

| Antes | Agora |
| --- | --- |
| Ler dados da aplicação diretamente em `context.userRole` | Use `context.external.userRole`. Para metadados, escolha `context.metadata` ou `context.schema`. |
| `validator.validate('name', value, parent)` | `schema.validateAt('name', { ...parent, name: value })`, ou `validator.validate(value)` para um valor isolado. |
| `when(cond, merge(a, b), replace(c))` | `when(cond, [a, b], c)`. Mova transformações para fora dos ramos. |
| Validar e transformar um campo inteiro antes do seguinte | Todos os `before`, depois regras, depois `after`. `stopOnFirstError` para no primeiro erro, inclusive em ramos e listas. |
| Comparar o erro local `name` de `validateAt` | Compare o caminho completo, por exemplo `users[0].name`. |

Veja [Control v2](../control/README.md), [demos](../validator-demos/README.md) e [testes](../validator-tests/README.md).
