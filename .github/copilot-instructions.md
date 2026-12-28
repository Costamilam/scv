# Instruções do projeto

## Tecnologias e organização

Este monorepo usa pnpm workspaces, Node.js e TypeScript 5 em modo estrito. As bibliotecas são distribuídas em ESM e CommonJS com declarações `.d.ts`. Vite 5 gera os bundles e serve as demos web. Vitest 2 executa os testes. As demos de terminal usam Node.js e `tsx`; as de navegador usam HTML, CSS e a API nativa do DOM.

| Pacote | Responsabilidade |
| --- | --- |
| [@packages/utils](../packages/utils/README.md) | Caminhos, cópia, igualdade, mesclagem e congelamento de dados. Não depende das demais bibliotecas. |
| [@packages/validator](../packages/validator/README.md) | Schemas de campos, grupos e listas; transformações, validação assíncrona e erros por caminho. |
| [@packages/control](../packages/control/README.md) | Estado do formulário, interação com campos, assinaturas, validação, envio e integração com o DOM. |
| [@packages/utils-tests](../packages/utils-tests/README.md) | Verifica a API pública dos utilitários, incluindo caminhos, ciclos e tipos nativos. |
| [@packages/validator-tests](../packages/validator-tests/README.md) | Verifica regras, contexto, ordem das fases, transformações e validação por caminho. |
| [@packages/control-tests](../packages/control-tests/README.md) | Verifica o estado, as notificações, os eventos e a concorrência nas validações e envios. |
| [@packages/validator-demos](../packages/validator-demos/README.md) | Exemplos executáveis de validação no terminal com indicação dos resultados esperados. |
| [@packages/control-demos](../packages/control-demos/README.md) | Formulários interativos de perfil, endereço, permissões e preferências. |

## Padrões de escrita

- Use dois espaços por nível, sem tabulações. Em TypeScript, use aspas simples, ponto e vírgula e vírgula final em listas multilinha quando a sintaxe permitir.
- Separe por **uma linha em branco** as etapas lógicas: preparação, condições de saída, processamento, efeitos e retorno. Mantenha juntas as linhas que fazem parte da mesma etapa. Nos testes, separe preparação, ação e verificações.
- Em `if`, `else`, `for`, `for...of` e `for...in`, coloque o corpo sempre na linha seguinte, um nível adentro. Nunca coloque uma instrução após a condição na mesma linha.
- Quando o corpo ocupar apenas uma linha, omita as chaves. Conte as linhas do **corpo**, não as da condição ou do cabeçalho. Para corpos com várias linhas, use chaves.
- Em uma cadeia `if`/`else if`/`else`, se algum ramo precisar de chaves, use-as **em todos os ramos**, inclusive nos de uma linha. Caso contrário, não use chaves em nenhum. Não separe `else` do ramo anterior por uma linha vazia.
- Uma definição curta pode ficar inteira em uma linha. Ao quebrá-la, escreva **um item por linha**, desde o primeiro. Isso vale para imports e exports nomeados, parâmetros, argumentos, tipos genéricos, objetos, desestruturações, arrays, tuplas e expressões. Aplique a regra a cada nível de aninhamento.
- Em uma expressão lógica multilinha, coloque cada condição em sua linha, com o operador no início das linhas seguintes. Em ternários multilinha, separe a condição, o ramo `?` e o ramo `:`.
- Em HTML, se os atributos de um elemento forem quebrados, use um atributo por linha. Em CSS, coloque uma declaração por linha e separe regras por uma linha em branco.

```ts
import {
  canonicalPath,
  containsPath,
  getPath,
} from '@packages/utils';

function readNames(
  values: Record<string, unknown>,
  paths: string[],
) {
  const names: string[] = [];

  for (const path of paths) {
    if (!containsPath('users', path))
      continue;

    const name = getPath(values, canonicalPath(path));

    if (typeof name === 'string')
      names.push(name);
  }

  return names;
}
```

```ts
if (result.status === 'submitted') {
  save(result.values);
  closeForm();
} else if (result.status === 'invalid') {
  showErrors(result.errors);
} else {
  showCancellation(result.reason);
}
```

## Manutenção

- Prefira módulos pequenos por responsabilidade. Importe APIs de outros pacotes pela raiz pública (`@packages/...`).
- Separe `context.external` (dados da aplicação), `context.metadata` (metadados do nó) e `context.schema` (metadados da raiz). Preserve a entrada bruta do formulário separada da saída transformada.
- Ao alterar um contrato público, atualize os testes, exemplos e READMEs dos consumidores. Documente em português; mantenha os nomes de APIs e os testes em inglês.
- Execute `pnpm install` na raiz para preparar o workspace. Para compilar um alvo e suas dependências, use `npm run build:<pacote>`, por exemplo `npm run build:control`.
- Rode `npm run test:utils`, `npm run test:validator` ou `npm run test:control` conforme o escopo. Para mudanças compartilhadas, use `npm run test` na raiz. O pnpm compila as dependências uma vez por comando, depois verifica os tipos e executa Vitest. Pacotes de testes expõem apenas o script `test`.
