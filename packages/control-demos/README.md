# @packages/control-demos

Coleção de demonstrações web do pacote `@packages/control`, com formulários interativos construídos em HTML/TypeScript. Os exemplos mostram como conectar o estado do control a inputs nativos, executar validação contínua e visualizar o snapshot resultante.

## Tecnologia e dependências

- Vite para servir e empacotar as páginas.
- TypeScript.
- `@packages/control` e `@packages/validator` via dependências workspace.
- HTML/CSS sem framework de UI.

## Scripts (`npm run ...`)

Executados dentro de `packages/control-demos`:

- `npm run build` — compila primeiro `validator` e `control`, depois gera o bundle Vite de todas as páginas.
- `npm run start` — compila as bibliotecas e inicia o servidor Vite em `0.0.0.0`.
- `npm run preview` — serve o último bundle já compilado pelo Vite.

A raiz também oferece `npm run build:control-demos` e `npm run start:control-demos`.

## O que cada demo faz

- **Profile form** (`index.html`, `src/demos/profile.ts`) — demonstra metadados de campos, transformação `trim`, validação em mudança/foco/blur, submissão com handler, reset e subscriptions por chave.
- **Field lifecycle** (`demos/validation.html`, `src/demos/validation.ts`) — trabalha com um schema agrupado/indicado por caminhos, registra inputs nativos e mostra em tempo real touched, dirty, erros e snapshot completo.
- **Role-aware form** (`demos/context.html`, `src/demos/context.ts`) — usa `ValidationContext` para mudar allowed values e regras conforme o role selecionado, além de atualizar o contexto sem recriar o control.
- **Registered controls** (`demos/register.html`, `src/demos/register.ts`) — demonstra registro por atributo `name`, path explícito para checkbox, metadados, regras `oneOf/boolean`, reset e snapshots de valores/erros.

Os assets compartilhados ficam em `src/shared.ts` e `src/styles.css`.
