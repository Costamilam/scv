# @packages/utils

Funções TypeScript compartilhadas por `control` e `validator`, sem dependências de execução. Vite gera ESM e CommonJS; TypeScript gera as declarações em `dist`.

Após `pnpm install` na raiz, use `npm run build` para compilar ou `npm run start` para recompilar ao editar, dentro deste pacote. Na raiz, use `npm run build:utils`, `npm run start:utils` e `npm run test:utils`.

| Módulo | API e comportamento |
| --- | --- |
| [Segmentos](src/path/segments.ts) | `parsePath('users.0.name')` retorna `['users', 0, 'name']`. `formatPath(parts)` monta `users[0].name`. `canonicalPath(path)` combina as duas operações. `containsPath(parent, child)` compara caminhos iguais ou descendentes sem confundir `[1]` e `[10]`. |
| [Acesso](src/path/access.ts) | `getPath(source, path)` lê propriedades próprias; caminho vazio devolve a raiz. `setPath(source, path, value)` modifica o destino e cria objetos ou arrays intermediários. |
| [Coleta](src/path/collect.ts) | `collectPaths(value)` enumera folhas e contêineres de lista, evitando recursão infinita em ciclos. |
| [Cópia](src/deep/clone.ts) | `cloneValue(value)` copia objetos, descritores, referências compartilhadas, ciclos, datas, expressões regulares, mapas, conjuntos, buffers e views. |
| [Comparação](src/deep/equal.ts) | `deepEqual(a, b)` compara valores aninhados, incluindo coleções e dados binários. |
| [Mesclagem](src/deep/merge.ts) | `mergeDeep(base, override)` combina objetos simples em uma cópia, substituindo arrays e outros valores. |
| [Objetos](src/objects.ts) | `isPlainObject(value)` reconhece registros simples, inclusive com protótipo nulo. `freezeTree(value)` congela os próprios registros e arrays recursivamente, sem cloná-los. |

Veja também [os testes](../utils-tests/README.md).
