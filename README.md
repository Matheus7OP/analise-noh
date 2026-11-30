# Noh Analytics — Análise de Gastos e Caixinhas

Dashboard web local para importar extratos CSV do **Noh** por caixinha, acompanhar médias mensais, comparar gastos com metas editáveis e visualizar itens discriminados por período.

## Pré-requisitos

- **Node.js** (v18+ recomendado; testado com v24)
- **npm**

## Como rodar o projeto

> **Importante:** Não utilize a extensão *Live Server* do VS Code diretamente no `index.html`. Como o projeto usa **Vite + React + TypeScript**, o código precisa ser compilado e servido pelo Vite.

1. Abra o terminal na pasta do projeto:
   ```bash
   cd c:\Users\mathe\Documents\analise-noh
   ```
2. Instale as dependências (necessário apenas na primeira vez ou ao clonar o projeto):
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Abra no navegador o endereço exibido no terminal (por padrão: **http://localhost:5173/**).

### Outros comandos úteis

- **Build de produção:**
  ```bash
  npm run build
  ```
- **Pré-visualizar o build de produção localmente:**
  ```bash
  npm run preview
  ```

## Funcionalidades principais

- **Importação de CSVs em lote:** arraste um ou mais arquivos CSV do Noh e associe cada um à sua caixinha (com detecção automática pelo nome do arquivo e deduplicação automática de lançamentos repetidos).
- **Tratamento de movimentações internas (`Noh`):** linhas com método `Noh` (*Saldo movido* / *Saldo adicionado*) são ignoradas no cálculo de gastos por padrão, com opção na barra de filtros para incluí-las quando desejar.
- **Filtros de período:** visualize **Todo o histórico**, **Por Ano**, **Por Mês** ou **Personalizado** (escolhendo o ano e quais meses incluir).
- **Metas editáveis:** ajuste os limites de cada caixinha diretamente nos cards ou pelo botão **Metas**, além de poder adicionar novas caixinhas.
- **Privacidade local:** todos os lançamentos ficam salvos apenas no navegador (`IndexedDB` e `localStorage`), com opção de exportar backup em JSON.
