# @packages/utils-tests

Suíte TypeScript e Vitest em Node para a API pública de [@packages/utils](../utils/README.md). Importa o pacote compilado do workspace, não seus arquivos internos.

Após `pnpm install` na raiz, execute `npm run test` neste diretório ou `npm run test:utils` na raiz. O comando compila `utils`, verifica os tipos com `tsc --noEmit` e executa Vitest. Na raiz, `npm run test` executa todas as suítes com builds compartilhados.

## Cobertura

- [api.test.ts](src/api.test.ts) compara o conjunto real de exportações com a lista de funções exercitadas.
- [path.test.ts](src/path.test.ts) verifica ida e volta de segmentos, equivalência de índices, rejeição de caminhos inválidos, leitura, escrita e coleta de caminhos com referências compartilhadas e circulares.
- [deep.test.ts](src/deep.test.ts) verifica objetos simples, congelamento, cópias com ciclos, símbolos e buffers, igualdade de coleções e mesclagem sem alterar as entradas.
