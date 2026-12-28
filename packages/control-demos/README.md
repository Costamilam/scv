# @packages/control-demos

Coleção de demonstrações web do pacote `@packages/control`, com formulários interativos construídos em HTML/TypeScript. Os exemplos mostram como conectar o estado do control a inputs nativos, executar validação contínua e visualizar o snapshot resultante.

## Tecnologia e dependências

- Vite para servir e empacotar as páginas.
- TypeScript.
- `@packages/control` e `@packages/validator` via dependências workspace.
- HTML/CSS sem framework de UI.

## Scripts (`npm run ...`)

Executados dentro de `packages/control-demos`:

- `npm run build` — gera o bundle Vite das páginas usando as bibliotecas já compiladas. Para compilar também as dependências, use `npm run build:control-demos` na raiz.
- `npm run start` — compila as bibliotecas e inicia o servidor Vite em `0.0.0.0`.
- `npm run preview` — serve o último bundle já compilado pelo Vite.

A raiz também oferece `npm run build:control-demos` e `npm run start:control-demos`.

## O que cada demo faz

- **Profile form** (`index.html`, `src/demos/profile.ts`) — preserva a digitação, valida no blur e no envio, exibe o nome transformado por `trim` e `uppercase` na saída e restaura o formulário com reset.
- **Field lifecycle** (`demos/validation.html`, `src/demos/validation.ts`) — trabalha com um schema agrupado/indicado por caminhos, registra inputs nativos e mostra em tempo real touched, dirty, erros e snapshot completo.
- **Role-aware form** (`demos/context.html`, `src/demos/context.ts`) — muda o perfil com `setContext` sem recriar o controle. As regras usam `context.external.userRole`; o painel lê `snapshot.context.userRole`.
- **Registered controls** (`demos/register.html`, `src/demos/register.ts`) — demonstra registro por atributo `name`, path explícito para checkbox, metadados, regras `oneOf/boolean`, reset e snapshots de valores/erros.

Os assets compartilhados ficam em `src/shared.ts` e `src/styles.css`.

Na v2, perfil e endereço usam os padrões; contexto e preferências ativam `validateOnChange`. Os painéis exibem o estado completo para inspeção. As mensagens junto aos campos usam `visibleErrors`; o envio diferencia `submitted`, `invalid`, `cancelled` e exceções.
