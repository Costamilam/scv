# @packages/validator

Biblioteca TypeScript **framework-independent** para definir, combinar e executar schemas de validação. Ela funciona com valores isolados e objetos aninhados, produz resultados assíncronos, transforma cópias dos dados e oferece metadados para consumidores de UI.

## Tecnologia e dependências

- TypeScript como linguagem e gerador de declarações (`tsc --emitDeclarationOnly`).
- Vite para empacotar os módulos ESM/CJS em `dist`.
- Não possui dependências de runtime; `vite` é usado apenas como ferramenta de desenvolvimento.

## Scripts (`npm run ...`)

Executados dentro de `packages/validator`:

- `npm run build` — cria os bundles ESM/CJS e os tipos `.d.ts`.
- `npm run start` — inicia a geração dos bundles e tipos em modo watch.

Também podem ser chamados pela raiz: `npm run build:validator` e `npm run start:validator`.

## Uso rápido

```ts
import { field, group, required, string } from '@packages/validator';

const schema = group({
  name: field(required(), string(), string.min(2)),
});

const result = await schema.validate({ name: 'Ada' });
// { isValid: true, errors: [], value: { name: 'Ada' } }
```

Todas as chamadas públicas de validação são assíncronas e retornam `Promise<ValidationResult>`.

## API pública

### Construção de schemas

- `group(fields)` — cria um `Validator` para um objeto, associando cada propriedade a um field validator.
- `group(fieldsValidator)` — aceita um `Validator` diretamente.
- `group.omit(...fieldNames)` — transformação que remove somente os campos indicados.
- `group.truncate()` — transforma o objeto mantendo apenas campos declarados no schema adjacente.
- `field(...validators)` — combina regras e/ou um grupo/lista aninhado em um field validator.
- `list(itemValidator, ...rules)` — cria um validator de arrays e valida cada item, com erros como `campo[0]`.
- `list.min(min, message?)` — exige pelo menos `min` itens.
- `list.max(max, message?)` — exige no máximo `max` itens.
- `list.truncate(maxItems?)` — corta o array antes da validação; sem limite explícito usa `list.max`.
- `rules(...validators)` — cria um array tipado reutilizável de regras para espalhar em `field(...)`.
- `merge(...validators)` e `replace(...validators)` — criam descritores de branch para `when`. Atualmente ambos são normalizados para `field(...validators)`; o modo não remove nem substitui regras externas ao branch.

### Validação geral

- `required(message?)` — rejeita `null`, `undefined` e string vazia.
- `meta(metadata)` — agrega metadados sem adicionar uma regra de validação.
- `oneOf(valuesOrFactory, message?)` — aceita apenas valores fixos ou produzidos por callback assíncrono/síncrono.
- `test(callback, message?)` — valida com callback customizado; recebe `(value, data, context)` e aceita `true`, `false`, `null`, `undefined` ou mensagem como `string`.
- `transform(fn, metadataOrMode?, mode?)` — normaliza valores antes ou depois das regras. Modos disponíveis: `before` e `after`.
- `when(condition, ifTrue, ifFalse?)` — seleciona branch por valor do campo, objeto pai ou função assíncrona/síncrona.

### Regras de string

- `string(message?)` — exige `string` primitiva.
- `string.min(min, message?)` — tamanho mínimo inclusivo.
- `string.max(max, message?)` — tamanho máximo inclusivo.
- `string.pattern(regex, message?)` — exige correspondência com expressão regular.
- `string.email(message?)` — valida formato básico de e-mail.
- `string.trim()` — remove espaços nas duas extremidades antes da validação.
- `string.lowercase()` — converte para minúsculas antes da validação.
- `string.uppercase()` — converte para maiúsculas antes da validação.

### Regras de número

- `number(message?)` — exige número válido (incluindo a rejeição de `NaN`).
- `number.integer(message?)` — exige inteiro.
- `number.min(minimum, message?)` — limite inclusivo mínimo.
- `number.max(maximum, message?)` — limite inclusivo máximo.
- `number.more(than, message?)` — exige valor estritamente maior.
- `number.less(than, message?)` — exige valor estritamente menor.
- `number.positive(message?)` — exige valor maior que zero.
- `number.negative(message?)` — exige valor menor que zero.
- `number.parse()` — transforma strings numéricas válidas em `number` e preserva entradas inválidas para validação.

### Regras de boolean

- `boolean(message?)` — exige booleano estrito.
- `boolean.parse()` — converte booleanos, `0`/`1` e strings `true/false/on/off/1/0` para booleano.

### Métodos do `Validator`

- `meta` — propriedade que agrega metadados do schema, campos e itens.
- `validate(data, options?)` — valida um objeto ou valor inteiro.
- `validate(fieldName, value, parentData, options?)` — valida um campo isolado com contexto dos dados pai.
- `validateAt(path, data, options?)` — valida somente um caminho com pontos, aceitando índices numéricos como `items.0.name`.

`ValidateOptions` aceita `stopOnFirstError` e `context`. `ValidationResult` contém `isValid`, `errors` e `value`; cada `ValidationError` contém `field`, `rule` e `message`.

## Fluxo dos dados

Os diagramas descrevem a implementação atual. Cada chamada ao **pipeline de regras** executa o fluxo da seção seguinte, inclusive nas chamadas recursivas. Não há subscriptions ou notificações neste pacote: o resultado chega ao consumidor pela Promise. As notificações do state manager são descritas no [README do control](../control/README.md#fluxo-dos-dados).

### 1. Entrada e seleção do fluxo de `validate`

```mermaid
flowchart TD
    A["validate(...)"] --> B{"Primeiro argumento é string<br/>e parentData foi informado?"}
    B -->|Sim| C["Clonar parentData e value separadamente<br/>Atribuir copiedParent[fieldName] = copiedValue"]
    C --> D["Executar pipeline deste Validator<br/>field = fieldName; pai = copiedParent<br/>writeToParent = true; contexto = options.context"]
    D --> E["Normalizar erros em array<br/>Retornar isValid, errors e value = copiedParent"]
    B -->|Não| F["Clonar a entrada<br/>Ler options do segundo argumento"]
    F --> G{"Sem campos próprios<br/>e com pelo menos uma regra?"}
    G -->|Sim| H["Executar pipeline deste Validator<br/>field = null; pai = cópia se for objeto, senão objeto vazio<br/>writeToParent = false"]
    G -->|Não| I{"Entrada falsy, não objeto,<br/>array ou objeto sem chaves?"}
    I -->|Sim| J["Executar pipeline deste Validator<br/>field = null; pai = objeto vazio<br/>writeToParent = false"]
    H --> K["Normalizar erros em array<br/>Retornar isValid, errors e o valor final do pipeline"]
    J --> K
    I -->|Não| L["Preparar errors vazio e metadados da raiz"]
    L --> M{"Existe próximo campo<br/>declarado no schema?"}
    M -->|Sim| N["Ler valor na cópia<br/>Executar pipeline do Validator do campo<br/>field = chave; pai = cópia; writeToParent = true"]
    N --> O{"Pipeline retornou erros?"}
    O -->|Não| M
    O -->|Sim| P["Acumular todos os erros desse campo"]
    P --> Q{"stopOnFirstError é true?"}
    Q -->|Não| M
    Q -->|Sim| R["Retornar isValid, errors e value = cópia"]
    M -->|Não| R
```

- A clonagem preserva ciclos e tipos como `Date`, `RegExp`, `Map`, `Set`, buffers e views; as transformações internas trabalham nas cópias, não na entrada original.
- Na sobrecarga com `fieldName`, é o **Validator receptor** que executa as regras. Ela não procura automaticamente o schema de um campo pelo nome.
- `stopOnFirstError` interrompe somente o laço de campos no último ramo do diagrama, depois de terminar o pipeline do primeiro campo com erros. Não interrompe regras, itens, subgrupos ou branches dentro desse pipeline.
- Um objeto não vazio no último ramo percorre apenas os campos declarados. Campos extras permanecem na cópia, salvo remoção explícita por transformação. Esse ramo não executa as regras próprias do Validator raiz.
- Qualquer exceção ou rejeição durante clonagem, regras, transformações ou navegação rejeita a Promise pública. Erros de validação retornados normalmente são dados em `errors`, não exceções.

### 2. Pipeline de regras, transformações e recursão

```mermaid
flowchart TD
    A["Receber field, value, pai, metadados da raiz<br/>e contexto externo"] --> B["currentValue = value<br/>Construir contexto compartilhado da chamada"]
    B --> C["Percorrer regras na ordem declarada<br/>Aguardar cada transformação before"]
    C --> D["Após cada transformação: atualizar currentValue<br/>Escrever no pai quando habilitado e aplicável"]
    D --> E["Criar acumulador de erros<br/>Percorrer TODAS as regras na ordem declarada"]
    E --> F["Aguardar rule.validate com currentValue,<br/>pai e contexto; acumular erro ou array de erros"]
    F --> G["Percorrer regras novamente na ordem declarada<br/>Aguardar cada transformação after"]
    G --> H["Após cada transformação: atualizar currentValue<br/>Escrever no pai quando habilitado e aplicável"]
    H --> I{"Há subgrupo e currentValue<br/>é objeto não nulo e não array?"}
    I -->|Sim| J["Executar recursivamente pipeline do subgrupo<br/>Mesmo field e pai; writeToParent = false"]
    J --> K["Adotar valor final do subgrupo<br/>Escrever no pai quando aplicável<br/>Acumular erros e prefixar campos ainda não prefixados"]
    I -->|Não| L{"Há Validator de itens<br/>e currentValue é array?"}
    K --> L
    L -->|Sim| M["Percorrer índices de 0 até length - 1<br/>Aguardar pipeline de cada item<br/>field = campo[i] ou [i]; pai = array"]
    M --> N["Acumular erros de todos os itens<br/>Transformações aplicáveis escrevem no array"]
    L -->|Não| O{"Há campos próprios e currentValue<br/>é objeto não nulo e não array?"}
    N --> O
    O -->|Sim| P["Percorrer campos declarados<br/>Aguardar pipeline de cada filho<br/>field = campo.chave ou chave; pai = currentValue"]
    P --> Q["Acumular erros de todos os filhos"]
    O -->|Não| R["Se fornecido, atualizar valueResult.value<br/>com currentValue"]
    Q --> R
    R --> S["Retornar null, um erro ou array de erros<br/>conforme o número de erros acumulados"]
    C -.->|Exceção ou rejeição| X["Interromper pipeline<br/>Propagar erro até rejeitar a Promise pública"]
    F -.->|Exceção ou rejeição| X
    G -.->|Exceção ou rejeição| X
    J -.->|Exceção ou rejeição| X
    M -.->|Exceção ou rejeição| X
    P -.->|Exceção ou rejeição| X
```

- A ordem é **todas as transformações `before` → todas as validações → todas as transformações `after` → subgrupo → itens → campos próprios** em cada nível. Não é uma alternância entre transformar e validar cada regra.
- As etapas são sequenciais e aguardadas. Erros retornados por regras não impedem transformações `after` nem recursão; uma exceção/rejeição interrompe a execução naquele ponto e se propaga.
- O modo de `transform` é escolhido nesta precedência: terceiro argumento explícito → segundo argumento textual → primeiro valor `before`/`after` dos metadados → `before`.
- O contexto combina metadados da raiz, metadados locais e contexto externo, nessa ordem. Depois define `field`, `data` (objeto pai), `context` (contexto externo), `metadata` (metadados locais) e `schema` (metadados da raiz). Essas propriedades reservadas prevalecem.
- Os metadados são agregados de subgrupo, `fields`, `items` e regras, nessa ordem; regras posteriores podem sobrescrever chaves anteriores. Por isso uma transformação pode consultar metadados de uma regra declarada depois dela.
- A escrita de transformações no pai depende de `writeToParent`, de `field` não ser `null` e de existir a chave exata no pai, ou de o pai ser array e o campo terminar em `[índice]`. Um caminho com pontos não é navegado por essa escrita.
- `data` é o pai da chamada, não necessariamente a raiz. Escritas feitas numa cópia do pai podem ser observadas por regras/campos executados depois; não há uma nova clonagem em cada recursão.

### 3. Composição, regras condicionais e normalização

```mermaid
flowchart TD
    A["field(...validators)"] --> B["Separar o primeiro Validator com campos próprios<br/>como subgrupo"]
    B --> C["Manter as demais entradas como regras<br/>Encapsular outros Validators em rule.validate"]
    C --> D["Ao validar, executar o pipeline externo"]
    D --> E{"Regra atual encapsula<br/>outro Validator?"}
    E -->|Sim| F["Executar pipeline do Validator encapsulado<br/>durante a fase de validação externa"]
    F --> G["Se o pai contém a chave exata field,<br/>atribuir o valor final àquela chave<br/>Retornar erros ao pipeline externo"]
    E -->|Não| H{"Regra atual é when?"}
    H -->|Sim| I["Aguardar condição com value, pai e contexto<br/>Objeto de condições exige todas as correspondências"]
    I --> J["Selecionar branch true ou false"]
    J --> K{"Branch existe?"}
    K -->|Sim| L["Executar pipeline do branch<br/>com escrita no pai habilitada<br/>Retornar erros ao pipeline externo"]
    K -->|Não| M["Retornar null"]
    H -->|Não| N["Executar regra comum<br/>test e oneOf aguardam seus callbacks"]
    G --> O["Continuar as próximas regras externas<br/>Depois after externo e recursão"]
    L --> O
    M --> O
    N --> O
```

Um Validator encapsulado e um branch de `when` têm seu próprio ciclo `before/validate/after`, executado **dentro** da fase de validação externa. A transformação do branch pode escrever no pai, mas seu valor final não substitui automaticamente o `currentValue` local do pipeline externo. `merge` e `replace` não têm execução distinta atualmente; ambos viram um `field` com as regras do descritor.

As transformações prontas entram na etapa `before` do nível onde foram declaradas: `string.trim/lowercase/uppercase`, `number.parse`, `boolean.parse`, `group.omit/truncate` e `list.truncate`. `group.truncate` consulta `fields`; `list.truncate` usa o limite explícito ou `maxSize` dos metadados. Um limite explícito inválido de `list.truncate` lança `RangeError` já na construção da regra, antes da validação.

### 4. Validação de um caminho com `validateAt`

```mermaid
flowchart TD
    A["validateAt(path, data, options)"] --> B["Clonar data inteiro<br/>Separar path por pontos em pai e último segmento"]
    B --> C["Navegar schema e cópia pelos segmentos do pai<br/>Índice: Validator de item; chave: Validator do campo<br/>Descer pelo subgrupo quando presente"]
    C --> D{"Último segmento é numérico?"}
    D -->|Sim| E["Selecionar Validator de item ou Validator pai<br/>Ler array[índice]; field = [índice]"]
    D -->|Não| F["Selecionar Validator do campo ou Validator pai<br/>Ler pai[chave]; field = chave"]
    E --> G["Executar pipeline do alvo<br/>Pai = recorte da cópia; escrita habilitada<br/>Metadados = raiz; contexto = options.context"]
    F --> G
    G --> H["Atribuir valueResult.value ao índice ou chave<br/>Acumular erros retornados"]
    H --> I["Retornar isValid, errors e value = cópia da raiz"]
```

Não se validam irmãos nem se executa o pipeline dos ancestrais durante a navegação. Um alvo composto ainda percorre seus próprios filhos/itens. Os erros usam o nome local da chamada (`chave` ou `[índice]`), sem prefixar automaticamente todo o `path` solicitado. `stopOnFirstError` não é consultado nesse método. Na navegação, uma chave ausente no schema mantém o Validator e o recorte atuais; acesso a dados incompatíveis pode lançar uma exceção, rejeitando a Promise.
