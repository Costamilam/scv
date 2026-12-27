# @packages/control

Framework-independent state management for validator schemas.

## Tecnologia e dependências

- TypeScript, compilado em ESM/CJS com Vite e declarações via `tsc`.
- `@packages/validator` como dependência workspace para schemas, metadados e validação.
- Sem dependência de framework ou DOM obrigatória no núcleo; apenas os helpers `register`/handlers usam interfaces genéricas de eventos e elementos.

## Scripts (`npm run ...`)

Executados dentro de `packages/control`:

- `npm run build` — cria os bundles ESM/CJS e os tipos `.d.ts`.
- `npm run start` — inicia a geração dos bundles e tipos em modo watch.

Também disponíveis pela raiz: `npm run build:control` e `npm run start:control`.

```ts
import { form } from '@packages/control';
import { field, group, required, string } from '@packages/validator';

const schema = group({
  user: group({
    name: field(required(), string()),
  }),
});

const checkout = form({
  schema,
  initialValues: { user: { name: '' } },
  meta: { form: 'checkout' },
  validateOnChange: true,
  validateOnBlur: true,
});

checkout.subscribe('errors', (snapshot) => {
  console.log(snapshot.errors);
});

checkout.subscribe({
  context: (snapshot) => console.log(snapshot.context),
  touched: (snapshot) => console.log(snapshot.touched),
});

await checkout.setValue('user.name', 'Ada');
console.log(await checkout.submit());
```

## API disponível

### Factory

- `form(options)` — cria um `Control<T>` a partir de um `Validator`, valores iniciais e opções de comportamento.

`ControlOptions` aceita `schema`, `initialValues`, `context`, `meta`, `validateOnChange`, `validateOnBlur`, `validateOnMount`, `stopOnFirstError` e `onSubmit`.

### Tipos exportados

- `Control`, `ControlSnapshot`, `ControlOptions`, `ControlSubmitResult`
- `FieldControl`, `FieldSnapshot`, `RegisterOptions`, `ControlHandlers`
- `ControlFilter`, `ControlListener`, `ControlSubscriptions`, `BooleanTree`, `ControlPath`
- tipos reexportados do validator: `FieldMetadata`, `ValidateOptions`, `ValidationContext`, `ValidationError`, `ValidationResult`

### State

- `values`: current data copy
- `initialValues`: baseline used for dirty state
- `context`: external validation context
- `meta`: schema metadata merged with control metadata
- `schemaMeta`: immutable schema metadata
- `errors`: all current validation errors
- `touched`, `dirty`, `changed`: boolean trees with the same field structure as `values`
- `submitted` and `submitCount`: submission state
- `validating` / `submitting`: async operation state
- `isDirty`, `isValid`, `isValidating`, `isSubmitting`: derived flags

## Subscriptions

```ts
checkout.subscribe((snapshot) => {
  // Any state change
});

checkout.subscribe('errors', (snapshot) => {
  // Only when errors change
});

checkout.subscribe({
  context: (snapshot) => {},
  touched: (snapshot) => {},
  dirty: (snapshot) => {},
  submitted: (snapshot) => {},
});
```

## Methods

- `setValue(path, value)` updates one path and optionally validates continuously
- `setValues(values)` updates several values
- `setContext(context)` updates external validation context
- `getValue(path)` reads one value
- `getError(path)` returns the first error for a field or its nested scope
- `getErrors(path?)` returns errors globally or below a field path
- `getField(path)` returns field value, initial value, touched/dirty/error/meta state and field operations
- `getMeta()`, `setMeta(meta)`, `resetMeta()` manage control metadata
- `touch(path)`, `blur(path)` and `validateField(path)` manage field interaction
- `validate()` validates the complete data copy
- `submit(handler?)` marks the form submitted and invokes a handler when valid
- `reset(values?)` restores a baseline and clears state
- `destroy()` clears subscriptions

## DOM handlers

```ts
input.addEventListener('change', checkout.handlers.change);
input.addEventListener('focus', checkout.handlers.focus);
input.addEventListener('blur', checkout.handlers.blur);

const unregister = checkout.register(input);
const unregisterNested = checkout.register(input, { path: 'user.name' });
```

`register()` infers the path from the element `name` attribute unless `path` or `name` is passed explicitly.

## Fluxo dos dados

Os diagramas mostram o comportamento atual, inclusive as diferenças entre validação completa e validação por campo. **Notificar** significa executar o fluxo de snapshot/subscriptions da seção 7; não significa validar. O pipeline interno de regras e transformações está no [README do validator](../validator/README.md#fluxo-dos-dados).

### 1. Criação e estado inicial

```mermaid
flowchart TD
    A["form(options)"] --> B["Clonar initialValues ou objeto vazio<br/>Clonar novamente para values"]
    B --> C["Clonar context e overrides de meta<br/>Iniciar errors e touched vazios<br/>Flags false, submitCount e revision iguais a zero"]
    C --> D["Guardar schema e clonar schema.meta<br/>Criar coleção de subscriptions vazia"]
    D --> E["Construir snapshot inicial<br/>Guardar como previousSnapshot"]
    E --> F["Criar métodos, handlers e register"]
    F --> G{"validateOnMount é true?"}
    G -->|Sim| H["Iniciar validação completa<br/>sem aguardar sua Promise"]
    G -->|Não| I["Retornar Control"]
    H --> I
```

`validateOnMount` é desabilitado por padrão. `validateOnChange` e `validateOnBlur` ficam habilitados quando não são explicitamente `false`. Antes de validar, `isValid` significa apenas que `errors` está vazio, não que o schema já aprovou os valores.

### 2. Alteração de valores/contexto e interação com campos

```mermaid
flowchart TD
    A{"Operação"} -->|setValue| B["Clonar novo valor<br/>Escrever no caminho com pontos<br/>Criar objetos intermediários se necessário"]
    A -->|setValues| C["Mesclar valores no primeiro nível<br/>Clonar o objeto resultante"]
    A -->|setContext| D["Substituir contexto por uma cópia<br/>Não mesclar com contexto anterior"]
    B --> E["Notificar estado após a alteração"]
    C --> E
    D --> E
    E --> F{"validateOnChange é diferente de false?"}
    F -->|Sim| G["Executar validação completa<br/>Retornar sua Promise"]
    F -->|Não| H["Retornar void<br/>Manter erros anteriores"]
    A -->|touch ou blur| I["Adicionar path ao conjunto touched"]
    I --> J["Notificar"]
    J --> K{"Operação é blur e<br/>validateOnBlur é diferente de false?"}
    K -->|Sim| L["Executar validateField(path)<br/>Retornar sua Promise"]
    K -->|Não| M["Retornar void"]
```

`setValues` não faz merge profundo: uma propriedade de objeto informada substitui aquela propriedade inteira. `getField(path).setValue/touch/blur/validate` delega às mesmas operações para o caminho capturado. `touch` não muda valores nem valida. As validações automáticas de mudança são completas; as de blur usam o fluxo por campo da seção 4.

### 3. Validação completa e aplicação de transformações

```mermaid
flowchart TD
    A["validate() ou validação completa automática"] --> B["Incrementar revision<br/>Capturar currentRevision"]
    B --> C["validating = true<br/>Notificar"]
    C --> D["Clonar values e chamar schema.validate<br/>com context e stopOnFirstError"]
    D --> E["Aguardar pipeline do validator<br/>Transformar a cópia e acumular erros"]
    E --> F{"Resolveu normalmente?"}
    F -->|Sim| G{"Revisão ainda é atual<br/>e Control não foi destruído?"}
    G -->|Sim| H["Clonar result.value para values<br/>Clonar result.errors para errors<br/>validating = false"]
    H --> I["Notificar<br/>Retornar ValidationResult"]
    G -->|Não| J["Não aplicar resultado ao estado<br/>Não alterar validating nem notificar<br/>Retornar ValidationResult obtido"]
    F -->|Exceção ou rejeição| K{"Revisão ainda é atual?"}
    K -->|Sim| L["validating = false<br/>Notificar"]
    K -->|Não| M["Não alterar estado"]
    L --> N["Relançar erro<br/>Rejeitar Promise"]
    M --> N
```

- Mesmo com `isValid = false`, o resultado normal aplica os **valores transformados** e os erros ao estado.
- A revisão descarta a aplicação de resultados antigos após outra validação completa, `reset` ou `destroy`; não cancela callbacks do validator nem impede que a Promise antiga resolva.
- Em caso de erro lançado pelo validator, valores e erros de validação anteriores permanecem; o erro é propagado, não convertido em um `ValidationError`.
- A marcação inicial e sua notificação acontecem antes do `try` da validação. Uma exceção de listener nessa notificação rejeita a operação sem passar pela recuperação de `validating` mostrada para erros do validator.

### 4. Validação por campo

```mermaid
flowchart TD
    A["validateField(path)<br/>ou blur com validação habilitada"] --> B["Separar caminho do pai e nome local<br/>Ler pai e valor em values"]
    B --> C["Usar objeto vazio se o pai não for objeto<br/>Chamar schema.validate(nomeLocal, valor, pai, options)"]
    C --> D["Validator clona pai e valor<br/>Executa pipeline do schema receptor"]
    D --> E{"Resolveu normalmente?"}
    E -->|Sim| F["Se resultado válido: novos erros vazios<br/>Senão: filtrar erros pelo nome local,<br/>descendentes do nome local ou path exato"]
    F --> G["Remover erros anteriores do path/nome local<br/>e seus descendentes; preservar os demais<br/>Adicionar novos erros filtrados"]
    G --> H["Notificar<br/>Retornar ValidationResult sem aplicar result.value a values"]
    E -->|Exceção ou rejeição| I["Rejeitar Promise<br/>Não substituir erros nem notificar ao concluir"]
```

Este fluxo não chama `schema.validateAt(path, values)`: a sobrecarga utilizada executa o **schema receptor**, sem selecionar automaticamente o Validator do campo. Não há controle de revisão nem alteração de `validating`. Transformações ficam no resultado retornado, não são reaplicadas a `values`. O `value` desse resultado é a cópia do objeto pai, não necessariamente o objeto raiz, apesar do tipo público do retorno. Esses detalhes distinguem `validateField` de `validate()` e descrevem a implementação, não uma garantia de validação isolada correta do schema daquele caminho.

### 5. Submissão e handler

```mermaid
flowchart TD
    A["submit(handler?)"] --> B["submitted = true<br/>Incrementar submitCount"]
    B --> C["Marcar touched nos caminhos coletados<br/>de initialValues e values"]
    C --> D["submitting = true<br/>Notificar"]
    D --> E["Aguardar validação completa da seção 3"]
    E --> F{"Validação resolveu?"}
    F -->|Não| G["Rejeitar submit<br/>Não executar handler<br/>Não limpar submitting neste caminho"]
    F -->|Sim| H["submitting = false<br/>Notificar"]
    H --> I{"result.isValid é true?"}
    I -->|Não| J["Não executar handler"]
    I -->|Sim| K["Escolher handler do argumento<br/>ou options.onSubmit"]
    K --> L{"Há handler?"}
    L -->|Não| J
    L -->|Sim| M["Aguardar handler com values atuais e Control<br/>Sem clonar values antes da chamada"]
    M --> N{"Handler resolveu?"}
    N -->|Não| O["Rejeitar submit<br/>Estado já está com submitting = false"]
    N -->|Sim| P["Retornar submitted = true e valid = result.isValid<br/>Clonar values atuais e result.errors"]
    J --> P
```

O handler só recebe valores após uma validação normalmente válida; `submitting` cobre a validação, **não** a execução do handler. Não há `finally` em `submit`: uma rejeição de validação deixa `submitting` como estava naquele momento. O descarte por revisão da seção 3 protege a aplicação do resultado, mas não cancela a continuação de `submit`; o handler e o retorno usam os valores atuais do Control. Os caminhos coletados para touched tratam arrays como um único caminho, sem enumerar seus itens nessa coleta.

### 6. Reset, metadados e leituras

```mermaid
flowchart TD
    A["reset(nextValues?)"] --> B["Clonar nextValues ou baseline atual<br/>Se nextValues foi informado, substituir initialValues"]
    B --> C["Substituir values por uma cópia<br/>Restaurar context das opções originais"]
    C --> D["Limpar errors e touched<br/>submitted, submitting e validating = false<br/>submitCount = 0; incrementar revision"]
    D --> E["Notificar"]
    E --> F{"validateOnMount é true?"}
    F -->|Sim| G["Executar validação completa<br/>Retornar sua Promise"]
    F -->|Não| H["Retornar resultado válido com errors vazio<br/>e cópia dos valores restaurados"]
    I{"Operação de metadados"} -->|setMeta| J["Mesclar profundamente overrides do Control"]
    I -->|resetMeta| K["Limpar todos os overrides do Control"]
    I -->|getField.setMeta| L["Mesclar overrides no caminho de metadados"]
    I -->|getField.resetMeta| M["Remover overrides no caminho de metadados"]
    J --> N["Notificar sem validar<br/>Snapshots mesclam schemaMeta e overrides"]
    K --> N
    L --> N
    M --> N
```

`reset` não remove subscriptions, overrides de metadados ou a marca de `destroyed`. `schemaMeta` permanece a cópia capturada na criação. Overrides de metadados não modificam o schema nem suas regras de validação.

As leituras não validam nem notificam:

| Operação | Fluxo de leitura |
| --- | --- |
| `getSnapshot()` | Recalcular diferenças e flags, montar árvores e clonar os dados do estado. |
| `getValue(path)` | Navegar `values` por pontos e retornar o valor; objetos não são clonados nesta leitura. |
| `getErrors(path?)` | Filtrar erros pelo caminho, seus descendentes ou ancestrais e clonar o resultado; sem caminho, clonar todos. |
| `getError(path)` | Usar `getErrors` e retornar o primeiro erro ou `null`. |
| `getMeta()` | Mesclar profundamente a cópia do schema com os overrides do Control. |
| `getField(path)` | Montar snapshot do campo, erros e metadados e anexar operações para aquele path; `value`/`initialValue` são leituras diretas. |

Os dados de `getField` são uma fotografia, não getters reativos; consulte novamente para obter o estado atualizado. Os setters de metadados por campo removem segmentos numéricos do caminho de overrides; não criam um override independente por índice de array.

### 7. Snapshot, subscriptions e destruição

```mermaid
flowchart TD
    A["notify()"] --> B{"destroyed é true?"}
    B -->|Sim| C["Retornar sem snapshot nem callbacks"]
    B -->|Não| D["Comparar initialValues e values<br/>Calcular caminhos alterados"]
    D --> E["Construir árvores touched, dirty e changed<br/>Mesclar metadados e clonar dados<br/>Derivar isDirty, isValid, isValidating e isSubmitting"]
    E --> F{"Há próxima subscription?"}
    F -->|Sim| G{"Sem filtro ou chave filtrada mudou<br/>por comparação profunda com previousSnapshot?"}
    G -->|Sim| H["Invocar listener síncrono com snapshot atual"]
    G -->|Não| F
    H --> F
    F -->|Não| I["Guardar snapshot atual como previousSnapshot"]
    J["subscribe(listener, filtro ou mapa)"] --> K["Normalizar registros<br/>Adicionar cada registro à coleção"]
    K --> L["Invocar cada listener imediatamente<br/>com um novo snapshot, mesmo com filtro"]
    L --> M["Retornar função que remove esses registros"]
    N["destroy()"] --> O["destroyed = true<br/>Limpar subscriptions<br/>Incrementar revision; não notificar"]
```

- `dirty` e `changed` usam os mesmos caminhos de diferença contra o baseline, não um histórico de eventos. A coleta de diferenças trata arrays como um caminho único; a montagem das árvores percorre sua estrutura.
- `isValid` é `errors.length === 0`; `isDirty` é a existência de algum caminho diferente. `isValidating`/`isSubmitting` refletem as flags respectivas.
- Listeners sem filtro são chamados a cada `notify`, mesmo sem mudança de valores. Listeners filtrados só são chamados se a chave mudou; o registro inicial é a exceção e chama imediatamente.
- Os listeners de uma mesma notificação recebem o mesmo snapshot. Suas chamadas são síncronas, Promises retornadas não são aguardadas, e exceções não são capturadas: podem interromper os listeners restantes e impedir a atualização de `previousSnapshot`.
- `destroy` não remove listeners DOM criados por `register`, não cancela trabalho assíncrono já iniciado e não bloqueia todos os métodos de mutação. Ele desliga notificações futuras e invalida a aplicação de resultados de validação completa. Remova registros DOM com suas funções de cleanup.

### 8. Registro DOM e conversão de eventos em dados

```mermaid
flowchart TD
    A["register(element, options?)"] --> B["Resolver path: options.path<br/>senão options.name, senão element.name"]
    B --> C{"Path existe e elemento suporta<br/>addEventListener e removeEventListener?"}
    C -->|Não| D["Retornar cleanup sem efeito"]
    C -->|Sim| E["Adicionar listeners de focus,<br/>change, input e blur"]
    E --> F{"Evento recebido"}
    F -->|change ou input| G{"Registro possui path ou name explícito?"}
    G -->|Sim| H["Ler valor diretamente do elemento<br/>Usar path capturado no registro"]
    G -->|Não| I["handlers.change lê event.target.name<br/>e extrai valor do target"]
    H --> J["setValue: alterar, notificar<br/>e opcionalmente validar por completo"]
    I --> J
    F -->|focus| K["handlers.focus usa event.target.name<br/>Marcar touched se houver path<br/>Notificar mesmo sem path"]
    F -->|blur| L["Usar path capturado no registro<br/>Marcar touched e notificar"]
    L --> M{"validateOnBlur é diferente de false?"}
    M -->|Sim| N["Iniciar validateField sem aguardar"]
    M -->|Não| O["Concluir evento"]
    P["Invocar cleanup retornado"] --> Q["Remover os quatro listeners do elemento<br/>Não alterar valores, touched ou erros"]
```

A extração de valor acontece antes de `setValue`: checkbox → `checked` (ou `false`); radio → `value` quando marcado, senão `undefined`; file → `files`; select múltiplo → valores das opções selecionadas; demais → `value`. Não há conversão automática de input numérico para `number`: use uma transformação do validator.

Nos handlers chamados diretamente, `change` e `blur` sem `target.name` retornam sem ação; `focus` ainda notifica. O `focus` de um registro com caminho explícito também usa `target.name`, não o caminho capturado. Já o `blur` registrado usa esse caminho capturado. As Promises de validação iniciadas pelos listeners DOM não são aguardadas nem tratadas por `register`; o consumo e tratamento de erros assíncronos não fazem parte desse adaptador.
