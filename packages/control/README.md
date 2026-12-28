# @packages/control v2

Gerencia formulários em TypeScript sem framework. Usa [@packages/validator](../validator/README.md) para validação e [@packages/utils](../utils/README.md) para caminhos e operações sobre dados. Vite gera ESM/CJS e o TypeScript gera declarações. O núcleo não exige DOM.

Após `pnpm install` e `npm run build:validator` na raiz, execute em `packages/control`: `npm run build` para gerar `dist` ou `npm run start` para observar alterações. Na raiz: `npm run build:control`, `npm run start:control`, `npm run test:control`.

```ts
import { form } from '@packages/control';
import { field, group, required, string } from '@packages/validator';

const profile = form({
  schema: group({ name: field(string.trim(), required()) }),
  initialValues: { name: '' },
  onError: (error, source) => console.error(source, error),
});

const unsubscribe = profile.subscribe('visibleErrors', s => console.log(s.visibleErrors));

await profile.setValue('name', ' Foo    Bar ');
await profile.blur('name');

console.log(profile.getValue('name')); // ' Foo    Bar '

const result = await profile.submit(async output => {
  console.log(output);
});

if (result.status === 'submitted')
  console.log(result.values); // { name: 'Foo Bar' }
else if (result.status === 'invalid')
  console.log(result.errors);
else
  console.log(result.reason);

unsubscribe();
profile.destroy();
```

## Fluxo dos dados

### 1. Edição, validação e notificação

```mermaid
flowchart TD
    A["form: copiar baseline, entrada, contexto e meta"] --> B{"validateOnMount?"}
    C["Editar valores ou contexto"] --> D["Invalidar revisão e erros anteriores"]
    D --> E{"validateOnChange?"}
    F["blur: marcar campo tocado"] --> G{"validateOnBlur?"}
    B -->|não| H["Estado inicial sem validação"]
    E -->|não| I["Publicar snapshot sem validar"]
    G -->|não| I
    B -->|sim| J["Capturar entrada e contexto; publicar validating"]
    E -->|sim| J
    G -->|sim| J
    K["validate ou validateField explícito"] --> J
    J --> L["Aguardar Validator: árvore inteira ou alvo explícito"]
    L --> M{"Execução ainda atual?"}
    M -->|não| N["Não sobrescrever o estado"]
    M -->|sim| O["Atualizar erros e status, sem trocar a entrada bruta"]
    O --> P["Filtrar visibleErrors e notificar assinantes"]
    L -.->|exceção| Q["Finalizar flags atuais; rejeitar ou encaminhar a onError"]
```

`values` sempre representa a entrada bruta. A saída transformada é `result.value` da validação ou `result.values` do envio bem-sucedido. A cada mudança de dados ou contexto, os erros deixam de pertencer à revisão atual e são limpos. Um resultado obsoleto ainda pode resolver a Promise original, mas não atualiza o estado.

### 2. Envio e concorrência

```mermaid
flowchart TD
    A["submit: registrar tentativa, tocar campos e iniciar submitting"] --> B["Validar a captura integral"]
    B --> C{"Dados, contexto ou tentativa mudaram?<br/>Houve reset ou destroy?"}
    C -->|sim| D["cancelled com reason; não chamar handler"]
    C -->|não| E{"Saída válida?"}
    E -->|não| F["invalid com errors"]
    E -->|sim| G["Aguardar handler opcional com cópia da saída"]
    G --> H["submitted com saída da captura original"]
    B -.->|exceção| I["Propagar falha técnica"]
    G -.->|exceção| I
    D --> J["finally: encerrar tentativa e notificar se ativa"]
    F --> J
    H --> J
    I --> J
    J --> K["Resolver resultado ou rejeitar Promise"]
```

`submit(handler?)` prefere o argumento a `options.onSubmit`. O handler recebe `(output, control)` e pode ser assíncrono. `submitting` acompanha as tentativas ativas, inclusive durante o handler. Antes de iniciá-lo, alterações cancelam a tentativa (`changed`, `reset`, `destroyed` ou `superseded`). Não há interrupção forçada de callbacks pendentes nem reversão de efeitos externos já iniciados. Uma edição durante o handler não muda o retorno daquela captura.

## API

`form(options)` cria `Control<T, Output>`. `T` é a entrada; `Output` vem de `Schema<Output>` e por padrão é `unknown`. O pacote reexporta `ExternalContext`, `FieldMetadata`, `ValidateOptions`, `ValidationContext`, `ValidationError` e `ValidationResult`.

`form({ schema, context })`, `setContext` e `snapshot.context` usam apenas os dados externos (`ExternalContext`). Em callbacks de validação, esses dados ficam em `context.external`. Por exemplo, `snapshot.context.userRole` no controle corresponde a `context.external.userRole` na regra.

| `ControlOptions` | Padrão e efeito |
| --- | --- |
| `schema` | Obrigatório. Implementa `validate` e `validateAt`. |
| `initialValues`, `context`, `meta` | Objetos vazios por padrão; baseline, contexto externo e complementos de metadados. |
| `validateOnMount` | `false`. Quando ativo, valida na criação e no reset. |
| `validateOnChange` | `false`. Quando ativo, valida toda a árvore ao editar valores ou contexto. |
| `validateOnBlur` | `true`. Valida a árvore inteira para considerar regras cruzadas. |
| `stopOnFirstError` | `false`. Encaminhado ao motor; se ativo, alguns erros podem não ter sido calculados. |
| `onSubmit`, `onError` | Handler de envio e tratamento de falhas automáticas de montagem e eventos registrados. |

### Operações

| Método | O que acontece |
| --- | --- |
| `getSnapshot()` | Lê uma cópia do estado e indicadores derivados, sem validar. |
| `setValue(path, value)`, `setValues(partial)` | Atualizam um caminho ou mesclam no primeiro nível. Aceitam índices como `items.0.name` e `items[0].name`. |
| `setContext(context)` | Substitui o contexto, não faz merge. |
| `getValue(path)` | Devolve uma cópia do dado bruto. |
| `touch(path)`, `blur(path)` | Marcam interação. Só o blur pode disparar a validação automática. |
| `validate()` | Valida tudo e retorna `Promise<ValidationResult<Output>>`. |
| `validateField(path)` | Chama `validateAt`: normaliza a árvore, valida o alvo, atualiza seus erros e preserva os demais. Uma aprovação parcial não declara a raiz válida. |
| `getErrors(path?)`, `getError(path)` | Todos os erros ou os relacionados ao caminho, incluindo ancestrais e descendentes. `getError` devolve o primeiro ou `null`. Não filtram por visibilidade. |
| `getField(path)` | Fotografia `FieldSnapshot`: `path`, `value`, `initialValue`, `touched`, `dirty`, `changed`, `error`, `errors`, `isValid`, `meta`. `FieldControl` acrescenta `setValue`, `touch`, `blur`, `validate`, `getError`, `setMeta`, `resetMeta`. Consulte novamente após mudanças. |
| `getMeta()`, `setMeta(meta)`, `resetMeta()` | Leem a combinação com o schema, mesclam ou removem sobrescritas. Notificam nas escritas, sem validar. Em listas, os metadados do schema de item são compartilhados entre os índices. |
| `submit(handler?)` | Retorna `Promise<ControlSubmitResult<Output>>` conforme o diagrama de envio. |
| `reset(values?)` | Restaura ou redefine o baseline, restaura contexto, limpa erros, interações, tentativas e flags, preserva metadados e assinaturas. Resolve sem valor se não revalidar. |
| `destroy()` | Invalida pendências, desliga notificações e remove registros DOM. Não reutilize uma instância destruída. |

### Estado e assinaturas

`ControlSnapshot` inclui `values`, `initialValues`, `context`, `schemaMeta`, `meta`, `errors` e `visibleErrors`. Antes da primeira tentativa mostra apenas erros relacionados a campos tocados; depois, mostra todos até o reset. Oculte mensagens na interface com `visibleErrors`, não alterando `errors`.

- `validationStatus`: `unvalidated`, `validating`, `valid` ou `invalid`. Apenas `valid` define `isValid` global. No campo, `isValid` indica ausência de erros conhecidos.
- `touched`, `dirty` e `changed` são árvores `BooleanTree`. `changed` espelha `dirty`, que compara a entrada bruta com o baseline. `isDirty` resume as diferenças.
- `submitted` indica tentativa, não sucesso; `submitCount` conta tentativas. `validating`/`isValidating` e `submitting`/`isSubmitting` refletem operações ativas.
- `subscribe(listener)`, `subscribe('errors', listener)` ou `subscribe({ values: fn, visibleErrors: fn })` emitem o snapshot inicial imediatamente. Depois, o filtro usa comparação profunda da chave. A função devolvida cancela os registros. Listeners são síncronos: não modifique o snapshot nem dependa de Promises retornadas. Tipos: `ControlListener`, `ControlFilter`, `ControlSubscriptions`.

### DOM e falhas

`register(element, { path?, name? })` usa `path`, depois `name`, depois o nome do elemento. Retorna uma função de limpeza. Registra `focus`, `input`, `change` e `blur`; o par input/change de mesmo valor não duplica a edição. `handlers.focus/change/blur` também podem ser chamados diretamente usando `event.target.name`. Foco marca interação. Checkbox fornece `checked`, radio marcado fornece `value`, arquivo fornece `files`, select múltiplo fornece valores selecionados e outros inputs fornecem `value` (inclusive números como texto).

Operações públicas propagam falhas técnicas; capture rejeições em `try/catch`. Montagem e eventos registrados encaminham a falha a `onError(error, { source, path? })`, com `source` igual a `mount`, `change` ou `blur`; sem callback, usam `console.error`. Erro técnico não equivale a dado inválido.

## Migração da v1

| Antes | Agora |
| --- | --- |
| Ler valores normalizados em `values` | Ler a saída da validação ou do envio. |
| Validar na mudança por padrão | Optar por `validateOnChange: true`; o padrão valida no blur e no envio. |
| Renderizar `errors` e presumir validade inicial | Usar `visibleErrors` e `validationStatus`. |
| `if (result.valid)` | Discriminar `result.status`: `submitted`, `invalid`, `cancelled`. Tratar rejeições separadamente. |
| `reset()` sempre resolvia com sucesso sintético | Só há resultado quando o reset efetivamente valida. |

Veja os [fluxos do validator](../validator/README.md#fluxo-dos-dados), [demos](../control-demos/README.md) e [testes](../control-tests/README.md).
