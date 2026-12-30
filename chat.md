Proposta de arquitetura da biblioteca

A ideia é criar um ecossistema de bibliotecas independentes para gerenciamento de dados, validação e integração com frameworks, sem dependência de Yup ou Formik.

O projeto terá três pacotes principais:

1. @my-lib/validator

Responsável exclusivamente pela definição de schemas, transformação, parsing e validação de dados.

Funcionalidades:

- Definição de schemas (object, field.string(), field.number() etc.).
- Validação síncrona e assíncrona.
- Validação condicional (when).
- Transformações (trim, uppercase, lowercase etc.).
- Conversão de tipos (cast).
- Parsing de dados (parse).
- Inferência de tipos TypeScript.
- Mensagens e tratamento de erros.

Operações principais:

Operação | Responsabilidade
cast() | Conversão explícita de tipos
transform() | Transformação personalizada
parse() | Conversão, transformação e validação
validate() | Verificação de validade sem alterar os dados originais
safeParse() | Parsing com retorno de sucesso ou erro

Também haverá controle de coerção (coerce) e modo estrito (strict).

O validator poderá ser utilizado independentemente, inclusive no backend, sem precisar de controller.

2. @my-lib/controller

Responsável pelo gerenciamento de estado e comportamento dos dados.

Funcionalidades:

- Gerenciamento de valores (values).
- Atualização de campos (setValue, setValues).
- Observação de alterações (subscribe).
- Efeitos reativos (effects).
- Transformações automáticas de valores (transformers).
- Controle de campos alterados (dirty).
- Controle de campos visitados (touched).
- Gerenciamento de erros.
- Integração opcional com o validator.

Effects

Permite definir comportamentos baseados em alterações de outros campos.

Exemplo: quando o país mudar para EUA, alterar automaticamente o meio de pagamento para cartão.

O mecanismo utilizará um grafo de dependências para executar somente os efeitos necessários.

Transformers

Permite definir como os valores devem ser armazenados, independentemente de sua origem.

Exemplo: manter sempre o campo name em maiúsculas.

O estado interno armazenará os valores já transformados.

3. @my-lib/react

Camada de integração com React.

Funcionalidades:

- Hook useController.
- Integração com componentes.
- Context API.
- Atualização reativa da interface.

O React será apenas um adapter. O controller não dependerá de nenhum framework.

Exemplo completo de utilização

O exemplo abaixo reúne validação, parsing, transformação e efeitos reativos em um checkout.

```typescript
import { object, field } from '@my-lib/validator';
import { createController } from '@my-lib/controller';
import { useController } from '@my-lib/react';

// 1. Schema de validação e parsing
const schema = object({
  country: field.string().required(),

  name: field.string()
    .trim()
    .uppercase()
    .required(),

  method: field.string()
    .oneOf(['pix', 'boleto', 'card'])
    .required(),

  birthDate: field.date().required()
});

// 2. Controller
const controller = createController({
  initialValues: {
    country: 'Brazil',
    name: '',
    method: 'pix',
    birthDate: ''
  },

  schema,

  // Transformações do estado
  transformers: {
    name: value => value.toUpperCase()
  },

  // Comportamentos reativos
  effects: {
    method: {
      dependsOn: 'country',

      handler: ({ values, setValue }) => {
        if (values.country !== 'Brazil') {
          setValue('method', 'card');
        }
      }
    }
  }
});

// 3. Integração com React
function Checkout() {
  const form = useController(controller);

  return (
    <form onSubmit={form.handleSubmit}>
      <input
        value={form.values.name}
        onChange={e =>
          form.setValue('name', e.target.value)
        }
      />

      <select
        value={form.values.country}
        onChange={e =>
          form.setValue('country', e.target.value)
        }
      >
        <option value="Brazil">Brasil</option>
        <option value="USA">Estados Unidos</option>
      </select>

      <select
        value={form.values.method}
        onChange={e =>
          form.setValue('method', e.target.value)
        }
      >
        {form.values.country === 'Brazil' && (
          <>
            <option value="pix">Pix</option>
            <option value="boleto">Boleto</option>
          </>
        )}

        <option value="card">Cartão</option>
      </select>

      <button type="submit">
        Finalizar compra
      </button>
    </form>
  );
}
```

Exemplo conceitual da API proposta; alguns detalhes de integração, como handleSubmit, ainda precisam ser definidos na implementação.

Princípios arquiteturais

1. Independência: cada pacote deve funcionar sem depender dos demais.
2. Separação de responsabilidades: validator valida e transforma dados; controller controla e reage aos dados.
3. Imutabilidade: parsing e casting não devem modificar os objetos originais.
4. Reatividade independente de framework: effects devem funcionar sem React.
5. TypeScript first: inferência dos tipos de entrada e saída (InferInput e InferOutput).
6. Previsibilidade: ordem de execução dos transformers e effects bem definida.
7. Extensibilidade: possibilidade de criar adapters para Vue, Angular e outros ambientes.

Visão do projeto: em vez de criar apenas uma alternativa ao Formik e ao Yup, a proposta é construir um ecossistema modular de gerenciamento, transformação e validação de dados, com um motor reativo independente de framework.
