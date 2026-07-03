# NexumFlow

Sistema pessoal de finanças para Windows, feito com Go, Wails, React/TypeScript e SQLite local.

## Funcionalidades

- Senha local para abrir o aplicativo.
- Salário mensal, rendas extras e resumo do mês financeiro.
- Gastos fixos com valor previsto e valor real por mês.
- Cartões, faturas mensais e compras parceladas projetadas.
- Empréstimos por parcelas mensais.
- Despesas avulsas simples.
- Dashboard, alertas, projeção de 12 meses e backlog editável.
- Backup/importação manual do SQLite e exportação CSV mensal.

## Desenvolvimento

Requisitos:

- Go instalado e disponível no `PATH`.
- Node.js e npm.
- Wails CLI.

Comandos esperados:

```powershell
npm.cmd install --prefix frontend
wails dev
wails build
```

O banco local fica na pasta de configuração do usuário em `NexumFlow/nexumflow.sqlite`.
