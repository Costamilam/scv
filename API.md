Vou definir a API pública da biblioteca `@my-lib/form` como um contrato TypeScript, sem entrar na implementação interna e sem incluir as interfaces das bibliotecas de validação ou React.

A proposta consolida nossas decisões:

- Uma única estrutura de dados, sem separar `fields` e `data`.
- Gerenciamento de dados simples e complexos, incluindo arrays e objetos aninhados.
- Valores computados, com dependências entre si e integração com validação.
- Metadados extensíveis e modificáveis em runtime.
- Listeners para alterações, como `onChange`.
- Efeitos para automatizar alterações dependentes.
- Validação configurável e independente das operações de atualização.
- Transações para agrupar alterações.
- Subscriptions para integração com diferentes frameworks.

Vou utilizar interfaces genéricas e tipos auxiliares para preservar a inferência de caminhos e valores.

# 1. Organização da biblioteca

Sugiro organizar os contratos públicos em módulos, mas exportá-los por um único `index.ts`.

```text
@my-lib/form
│
├── createForm
│
├── types
│   ├── form.types.ts
│   ├── data.types.ts
│   ├── computed.types.ts
│   ├── metadata.types.ts
│   ├── validation.types.ts
│   ├── effects.types.ts
│   └── state.types.ts
│
└── index.ts
```

A API pública será organizada em torno da interface `Form`.

# 2. Tipos fundamentais

Estes tipos permitem trabalhar com caminhos como `address.country`, `items.0.order` e `user.profile.name`, preservando a inferência de TypeScript.

```ts
export type Primitive =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date
  | RegExp
  | Function;

export type MaybePromise<T> = T | Promise<T>;

export type Unsubscribe = () => void;

export type Path<T> =
  T extends Primitive
    ? never
    : T extends readonly (infer U)[]
      ? `${number}` | `${number}.${Path<U>}`
      : T extends object
        ? {
            [K in keyof T & string]:
              T[K] extends Primitive
                ? K
                : K | `${K}.${Path<T[K]>}`
          }[keyof T & string]
        : never;

export type PathValue<
  T,
  P extends string
> =
  P extends `${infer Head}.${infer Tail}`
    ? T extends readonly (infer U)[]
      ? Head extends `${number}`
        ? PathValue<U, Tail>
        : never
      : Head extends keyof T
        ? PathValue<T[Head], Tail>
        : never
    : T extends readonly (infer U)[]
      ? P extends `${number}` ? U : never
      : P extends keyof T
        ? T[P]
        : never;

export type ArrayPath<T> = {
  [P in Path<T>]:
    PathValue<T, P> extends readonly unknown[]
      ? P
      : never;
}[Path<T>];

export type ArrayItem<
  T,
  P extends ArrayPath<T>
> = PathValue<T, P> extends readonly (infer U)[]
  ? U
  : never;
```

# 3. Contrato principal: createForm

A função de criação será o ponto de entrada da biblioteca.

```ts
export declare function createForm<
  TValues extends Record<string, unknown>,
  TComputed extends ComputedDefinitions<TValues> = {},
  TMetadata = Record<string, unknown>,
  TFieldMetadata = Record<string, unknown>,
  TOutput = TValues
>(
  config: CreateFormConfig<
    TValues,
    TComputed,
    TMetadata,
    TFieldMetadata,
    TOutput
  >
): Form<
  TValues,
  ComputedValues<TComputed>,
  TMetadata,
  TFieldMetadata,
  TOutput
>;
```

## Configuração inicial

```ts
export interface CreateFormConfig<
  TValues,
  TComputed,
  TMetadata,
  TFieldMetadata,
  TOutput
> {
  initialValues: TValues;

  computed?: TComputed;

  metadata?: TMetadata;

  fieldMetadata?: Partial<
    Record<Path<TValues>, TFieldMetadata>
  >;

  validation?: FormValidationConfig;

  schema?: FormValidator<
    TValues,
    TOutput,
    FormValidationContext<
      TValues,
      ComputedValues<TComputed>,
      TMetadata
    >
  >;
}
```

O `initialValues` determina a estrutura inicial dos dados. Isso não significa que essa estrutura será imutável: o formulário poderá adicionar, remover e modificar propriedades e coleções posteriormente.

# 4. Interface Form

Esta é a interface que reúne os módulos.

```ts
export interface Form<
  TValues,
  TComputed,
  TMetadata,
  TFieldMetadata,
  TOutput
> {
  readonly data: FormData<TValues>;

  readonly computed: FormComputed<
    TValues,
    TComputed
  >;

  readonly metadata: FormMetadata<
    TMetadata,
    TFieldMetadata,
    TValues
  >;

  readonly state: FormState<TValues>;

  readonly validation: FormValidation<
    TValues,
    TComputed,
    TMetadata,
    TOutput
  >;

  onChange: FormChange<TValues>;

  effect: FormEffect<TValues, TComputed>;

  transaction(
    callback: () => void
  ): void;

  reset(options?: ResetOptions<TValues>): void;

  setInitialValues(values: TValues): void;

  submit(
    handler: SubmitHandler<TOutput>,
    options?: SubmitOptions<TOutput>
  ): Promise<SubmitResult<TOutput>>;

  destroy(): void;
}
```

Uma observação: `Form` não expõe um objeto `fields`. Tudo é gerenciado pela estrutura `data`. A integração com inputs poderá utilizar caminhos tipados dessa estrutura.

# 5. Data Management

Este é o núcleo do gerenciamento de dados.

```ts
export interface FormData<TValues> {
  get(): Readonly<TValues>;

  get<P extends Path<TValues>>(
    path: P
  ): PathValue<TValues, P>;

  set<P extends Path<TValues>>(
    path: P,
    value: PathValue<TValues, P>,
    options?: DataUpdateOptions
  ): void;

  set(
    values: Partial<TValues>,
    options?: DataUpdateOptions
  ): void;

  update(
    updater: (values: Readonly<TValues>) => TValues,
    options?: DataUpdateOptions
  ): void;

  reset(options?: DataResetOptions): void;

  array<P extends ArrayPath<TValues>>(
    path: P
  ): FormArray<
    ArrayItem<TValues, P>
  >;
}

export interface DataUpdateOptions {
  validate?: boolean;
  markDirty?: boolean;
}

export interface DataResetOptions {
  keepMetadata?: boolean;
  keepErrors?: boolean;
  keepTouched?: boolean;
}

export interface FormArray<TItem> {
  get(): readonly TItem[];

  insert(index: number, item: TItem): void;

  remove(index: number): TItem | undefined;

  move(from: number, to: number): void;

  replace(index: number, item: TItem): void;

  update(
    index: number,
    updater: (item: TItem) => TItem
  ): void;

  updateAll(
    updater: (item: TItem, index: number) => TItem
  ): void;

  clear(): void;
}
```

### Exemplo de utilização

```ts
form.data.set("address.country", "US");

form.data.update(values => ({
  ...values,
  name: "João",
}));

form.data.array("items").move(2, 0);

form.data.array("items").updateAll(
  (item, index) => ({
    ...item,
    order: index,
  })
);
```

Contrato importante: todas as operações passam pelo mesmo mecanismo de atualização. Nenhuma operação de `data` precisa executar validação automaticamente.

# 6. Computed Values

Os valores computados são derivados dos dados e de outros valores computados.

```ts
export interface ComputedContext<
  TValues,
  TComputed
> {
  values: Readonly<TValues>;
  computed: Readonly<TComputed>;
}

export type ComputedDefinition<TValues> = (
  context: ComputedContext<
    TValues,
    Record<string, unknown>
  >
) => unknown;

export type ComputedDefinitions<TValues> =
  Record<string, ComputedDefinition<TValues>>;

export type ComputedValues<TDefinitions> = {
  readonly [K in keyof TDefinitions]:
    TDefinitions[K] extends (
      context: any
    ) => infer TResult
      ? TResult
      : never;
};

export interface FormComputed<
  TValues,
  TComputed
> {
  get(): Readonly<TComputed>;

  get<K extends keyof TComputed>(
    key: K
  ): TComputed[K];

  define<K extends string, TResult>(
    key: K,
    callback: (
      context: ComputedContext<TValues, TComputed>
    ) => TResult
  ): void;

  remove(key: keyof TComputed | string): void;

  has(key: string): boolean;
}
```

Exemplo:

```ts
const form = createForm({
  initialValues: {
    price: 100,
    quantity: 2,
    discount: 10,
  },

  computed: {
    subtotal: ({ values }) =>
      values.price * values.quantity,

    total: ({ values, computed }) =>
      computed.subtotal - values.discount,
  },
});

form.computed.get("total"); // number

form.computed.define(
  "tax",
  ({ computed }) => computed.subtotal * 0.1
);
```

Os contratos pressupõem que os computed values sejam somente leitura e recalculados quando suas dependências mudarem.

Também estabelecem que dependências circulares devem ser rejeitadas.

# 7. Metadata Management

Os metadados não são valores do formulário. São informações auxiliares associadas ao formulário ou a caminhos da estrutura de dados.

```typescript

export interface FormMetadata<
  TMetadata,
  TFieldMetadata,
  TValues
> {
  get(): Readonly<TMetadata>;

  set(metadata: Partial<TMetadata>): void;

  update(
    updater: (metadata: Readonly<TMetadata>) => TMetadata
  ): void;

  getField<P extends Path<TValues>>(
    path: P
  ): Readonly<TFieldMetadata> | undefined;

  setField<P extends Path<TValues>>(
    path: P,
    metadata: TFieldMetadata
  ): void;

  updateField<P extends Path<TValues>>(
    path: P,
    metadata: Partial<TFieldMetadata>
  ): void;

  removeField<P extends Path<TValues>>(
    path: P
  ): void;
}
```

Exemplo:

```ts
const form = createForm({
  initialValues: {
    name: "",
    email: "",
  },

  metadata: {
    title: "Cadastro",
    description: "Dados pessoais",
  },

  fieldMetadata: {
    name: {
      label: "Nome completo",
      placeholder: "Digite seu nome",
    },
  },
});

form.metadata.set({
  title: "Editar cadastro",
});

form.metadata.updateField("name", {
  placeholder: "Novo placeholder",
});
```

Repare que os metadados de campo são associados a caminhos, sem criar uma segunda estrutura de dados.

# 8. Change Listeners — onChange

Essa é uma das APIs centrais do projeto.

O mecanismo permite observar alterações em caminhos específicos ou na estrutura inteira.

```typescript

export interface FormChangeEvent<TValues, TValue = unknown> {
  path: string;
  value: TValue;
  previousValue: unknown;
  values: Readonly<TValues>;
}

export interface ChangeOptions {
  deep?: boolean;
}

export interface FormChange<TValues> {
  <P extends Path<TValues>>(
    path: P,
    callback: (
      value: PathValue<TValues, P>,
      form: Form<TValues, any, any, any, any>,
      event: FormChangeEvent<
        TValues,
        PathValue<TValues, P>
      >
    ) => void,
    options?: ChangeOptions
  ): Unsubscribe;

  (
    path: "*",
    callback: (
      values: Readonly<TValues>,
      form: Form<TValues, any, any, any, any>,
      event: FormChangeEvent<TValues, TValues>
    ) => void
  ): Unsubscribe;
}
```

Exemplo:

```ts
form.onChange("address.country", (value, form) => {
  if (value !== "BR") {
    form.data.set("paymentMethod", "card");
  }
});

form.onChange("items", items => {
  console.log("Lista modificada", items);
});

form.onChange("*", values => {
  console.log("Formulário alterado", values);
});
```

O `deep` permite escolher se alterações nos descendentes de um caminho também devem disparar o listener.

Por exemplo:

```ts
form.onChange("address", callback, {
  deep: true,
});
```

Nesse caso, alterações em `address.country` também notificam o listener de `address`.

# 9. Effects

Eu manteria `effect` separado de `onChange`.

A diferença é conceitual:

- `onChange` é um evento de notificação.
- `effect` é uma reação declarada a dependências.

```typescript

export interface EffectContext<
  TValues,
  TComputed
> {
  values: Readonly<TValues>;
  computed: Readonly<TComputed>;

  set<P extends Path<TValues>>(
    path: P,
    value: PathValue<TValues, P>
  ): void;
}

export interface EffectOptions {
  immediate?: boolean;
}

export interface FormEffect<
  TValues,
  TComputed
> {
  (
    dependencies: readonly Path<TValues>[],
    callback: (
      context: EffectContext<TValues, TComputed>
    ) => void,
    options?: EffectOptions
  ): Unsubscribe;
}
```

Exemplo:

```ts
form.effect(
  ["address.country"],
  ({ values, set }) => {
    if (values.address.country !== "BR") {
      set("paymentMethod", "card");
    }
  }
);
```

Diferentemente de `onChange`, o `effect` não precisa receber o valor alterado como argumento, pois pode consultar todo o contexto atual.

Também recomendo que efeitos sejam síncronos inicialmente. Operações assíncronas poderão ser introduzidas posteriormente com um contrato específico.

# 10. Validation

A biblioteca de formulário não deve implementar validação. Ela deve integrar-se com a biblioteca `@my-lib/validation`.

Para isso, estabeleceria um contrato de adaptação.

```typescript

export interface FormValidationError {
  path: string;
  code: string;
  message: string;
}

export type FormValidationResult<TOutput> =
  | {
      success: true;
      data: TOutput;
      errors: [];
    }
  | {
      success: false;
      errors: FormValidationError[];
    };

export interface FormValidationContext<
  TValues,
  TComputed,
  TMetadata
> {
  values: Readonly<TValues>;
  computed: Readonly<TComputed>;
  metadata: Readonly<TMetadata>;
}

export interface FormValidator<
  TValues,
  TOutput,
  TContext
> {
  validate(
    values: TValues,
    options: {
      context: TContext;
    }
  ): MaybePromise<FormValidationResult<TOutput>>;
}

export type ValidationTrigger =
  | "change"
  | "blur"
  | "submit"
  | "manual";

export interface FormValidationConfig {
  mode?: "automatic" | "manual";

  onChange?: boolean;
  onBlur?: boolean;
  onSubmit?: boolean;

  triggers?: Partial<
    Record<string, readonly ValidationTrigger[]>
  >;
}

export interface FormValidation<
  TValues,
  TComputed,
  TMetadata,
  TOutput
> {
  validate(): Promise<
    FormValidationResult<TOutput>
  >;

  validateField<P extends Path<TValues>>(
    path: P
  ): Promise<FormValidationResult<TOutput>>;

  setError(
    path: Path<TValues> | string,
    error: FormValidationError
  ): void;

  setErrors(
    errors: readonly FormValidationError[]
  ): void;

  clearError(path?: Path<TValues> | string): void;

  getErrors(): readonly FormValidationError[];

  getFieldErrors(
    path: Path<TValues> | string
  ): readonly FormValidationError[];
}
```

A validação recebe os valores editáveis e o contexto completo, incluindo `computed`.

Isso permite validar regras cruzadas sem misturar os valores derivados aos dados editáveis.

Por exemplo, o schema pode validar o país e o método de pagamento juntos, utilizando `computed.availablePaymentMethods`.

Um detalhe de contrato: `validateField` precisa validar o campo e as regras cruzadas das quais ele participa, sem necessariamente validar todo o formulário.

# 11. State Management

O estado operacional é separado dos dados e dos metadados.

```typescript

export interface FormState<TValues> {
  get(): Readonly<FormStateSnapshot<TValues>>;

  isDirty(): boolean;

  isValid(): boolean;

  isSubmitting(): boolean;

  isValidating(): boolean;

  isTouched(path: Path<TValues>): boolean;

  setTouched(
    path: Path<TValues>,
    touched?: boolean
  ): void;

  setSubmitting(value: boolean): void;

  reset(): void;

  subscribe(
    callback: (
      state: Readonly<FormStateSnapshot<TValues>>
    ) => void
  ): Unsubscribe;
}

export interface FormStateSnapshot<TValues> {
  readonly isDirty: boolean;
  readonly isValid: boolean;
  readonly isSubmitting: boolean;
  readonly isValidating: boolean;

  readonly touched: Readonly<
    Partial<Record<Path<TValues>, boolean>>
  >;

  readonly errors: readonly FormValidationError[];
}
```

Aqui, `dirty` representa a diferença entre os dados atuais e os valores iniciais.

Não recomendo armazenar `dirty` como uma informação independente que precisa ser manualmente atualizada. Ele deve ser derivado da comparação entre os estados.

# 12. Submit e Reset

```typescript

export type SubmitHandler<TOutput> = (
  values: TOutput
) => MaybePromise<void>;

export interface SubmitOptions<TOutput> {
  onInvalid?: (
    result: FormValidationResult<TOutput>
  ) => void;
}

export type SubmitResult<TOutput> =
  | {
      success: true;
      data: TOutput;
    }
  | {
      success: false;
      errors: readonly FormValidationError[];
    };

export interface ResetOptions<TValues> {
  values?: TValues;
  keepMetadata?: boolean;
  keepErrors?: boolean;
  keepTouched?: boolean;
}
```

A submissão deve seguir este fluxo:

1. Executar a validação.
2. Aguardar os computed values necessários.
3. Retornar os erros se a validação falhar.
4. Executar o handler com os dados de saída validados.
5. Gerenciar `isSubmitting` durante a operação.

O `submit` nunca deve entregar diretamente os valores editáveis sem passar pela validação configurada.

# 13. Transações

As transações permitem agrupar operações relacionadas.

```typescript

export interface TransactionOptions {
  validate?: boolean;
}

export interface FormTransaction {
  run(
    callback: () => void,
    options?: TransactionOptions
  ): void;
}
```

Na interface `Form`, podemos futuramente trocar o método simples `transaction` por esse contrato se precisarmos expor mais opções.

Exemplo:

```ts
form.transaction(() => {
  form.data.array("items").move(2, 0);

  form.data.array("items").updateAll(
    (item, index) => ({
      ...item,
      order: index,
    })
  );
});
```

O contrato da transação deve garantir que os subscribers não recebam estados intermediários inconsistentes.

# 14. Dynamic Structure Management

Como você definiu que a estrutura pode mudar em runtime, precisamos permitir adicionar e remover dados, inclusive propriedades que não existiam no `initialValues`.

Eu acrescentaria dois métodos:

```typescript

export interface DynamicDataOperations {
  add(
    path: string,
    value: unknown
  ): void;

  remove(
    path: string
  ): void;
}
```

Esses métodos devem ser incorporados à interface `FormData<TValues>`.

Exemplo:

```ts
form.data.add("items.0.description", "");

form.data.add("settings", {
  enabled: true,
});

form.data.remove("settings");
```

Como essas operações podem modificar a estrutura em runtime, o TypeScript não consegue garantir antecipadamente o tipo de caminhos criados dinamicamente. Por isso, elas terão contratos menos restritivos que `set`.

# 15. Subscriptions

Além dos listeners de alterações, considero importante expor subscriptions para que React e futuras integrações possam observar mudanças sem depender de eventos específicos.

```ts
export interface FormChangeNotification<TValues> {
  type:
    | "data"
    | "computed"
    | "metadata"
    | "validation"
    | "state"
    | "structure";

  path?: string;

  values: Readonly<TValues>;
}

export interface FormSubscription<TValues> {
  subscribe(
    callback: (
      notification: FormChangeNotification<TValues>
    ) => void
  ): Unsubscribe;
}
```

Eu adicionaria esse contrato à interface `Form`.

Assim, teremos duas abstrações diferentes:

- `onChange`: API de alto nível para reagir a mudanças específicas.
- `subscribe`: API de baixo nível para observar o funcionamento do gerenciador.

# 16. Exportações públicas

O `index.ts` da biblioteca poderia exportar:

```ts
export { createForm } from "./createForm";

export type {
  Form,
  CreateFormConfig,
  FormData,
  FormArray,
  FormComputed,
  ComputedContext,
  ComputedDefinitions,
  ComputedValues,
  FormMetadata,
  FormChange,
  FormChangeEvent,
  FormEffect,
  EffectContext,
  FormValidation,
  FormValidator,
  FormValidationResult,
  FormValidationError,
  FormValidationConfig,
  FormState,
  FormStateSnapshot,
  FormSubscription,
  FormChangeNotification,
  DataUpdateOptions,
  DataResetOptions,
  ResetOptions,
  SubmitHandler,
  SubmitOptions,
  SubmitResult,
  TransactionOptions,
  Path,
  PathValue,
  ArrayPath,
  ArrayItem,
  Unsubscribe,
} from "./types";
```

# 17. Exemplo completo de utilização da API

Juntando os conceitos, a experiência de utilização seria aproximadamente esta:

```ts
import { createForm } from "@my-lib/form";
import { v } from "@my-lib/validation";

const form = createForm({
  initialValues: {
    address: {
      country: "BR",
    },

    paymentMethod: "pix",

    items: [
      { id: "a", name: "Item A", order: 0 },
      { id: "b", name: "Item B", order: 1 },
    ],

    price: 100,
    quantity: 2,
  },

  metadata: {
    title: "Checkout",
  },

  computed: {
    subtotal: ({ values }) =>
      values.price * values.quantity,

    availablePaymentMethods: ({ values }) =>
      values.address.country === "BR"
        ? ["pix", "boleto", "card"]
        : ["card"],
  },

  schema: checkoutSchema,

  validation: {
    mode: "manual",
    onChange: false,
    onBlur: true,
    onSubmit: true,
  },
});

// Reação à alteração de país
form.onChange("address.country", (country, form) => {
  if (country !== "BR") {
    form.data.set("paymentMethod", "card");
  }
});

// Valor calculado
console.log(form.computed.get("subtotal"));

// Manipulação de coleção
form.transaction(() => {
  form.data.array("items").move(1, 0);

  form.data.array("items").updateAll(
    (item, index) => ({
      ...item,
      order: index,
    })
  );
});

// Metadados
form.metadata.set({
  title: "Finalizar compra",
});

// Validação
const result = await form.validation.validate();

// Submissão
const submission = await form.submit(async values => {
  await checkoutApi.create(values);
});
```

# 18. Decisões técnicas que ainda precisam ser fechadas

A API acima é uma primeira versão dos contratos, mas há alguns pontos que eu não consideraria definitivos antes de começar a implementação.

| Assunto | Minha recomendação |
| --- | --- |
| Computed síncrono | Primeira versão |
| Computed assíncrono | API futura |
| Dependências circulares | Detectar e lançar erro |
| Efeitos | Síncronos inicialmente |
| Transações | Agrupar notificações |
| Atualização de arrays | Preservar identidade dos itens |
| Validação | Explícita ou configurável |
| Alterações estruturais | Não validar automaticamente |
| Estado dirty | Derivado dos valores iniciais |
| Submit | Sempre validar antes de executar |

Três ajustes importantes para a implementação:

1. O tipo `ComputedContext` precisa ser tratado com cuidado na inferência recursiva. O TypeScript tem limitações para inferir simultaneamente os retornos de computed interdependentes. Podemos usar `any` apenas no contexto de definição inicial e preservar os tipos inferidos nos resultados.
2. Os valores calculados precisam ser disponibilizados ao validador sem serem incorporados automaticamente aos dados editáveis.
3. A biblioteca precisa definir claramente como atualizar o schema efetivo quando a estrutura de dados mudar.

## Minha avaliação da arquitetura

Arquitetura proposta consolidada. Acredito que temos uma boa fundação para o `@my-lib/form`.

O principal diferencial será que ele não é um formulário tradicional com alguns recursos adicionais. É um gerenciador de dados estruturados, reativo e extensível, com recursos específicos para formulários.

Eu manteria essa filosofia em toda a implementação.

Uma recomendação final: antes de implementar os módulos, faria uma revisão de tipagem e fecharia especialmente os contratos de `computed`, `validation` e `data`, pois eles são os três pontos com maior impacto na compatibilidade entre as bibliotecas.
