# NexumFlow - aplicativo de finanças feito para meu uso pessoal

NexumFlow é um aplicativo local para Windows que eu uso para organizar salário, gastos fixos, faturas de cartão, empréstimos, despesas avulsas e a sobra livre de cada mês financeiro.

## O Que Ele Faz

- Registra salário mensal e rendas extras por mês.
- Controla gastos fixos, como aluguel, internet, luz e outros compromissos recorrentes.
- Registra cartões, faturas mensais e compras parceladas.
- Acompanha empréstimos por parcelas.
- Permite lançar despesas avulsas.
- Mostra dashboard com entradas, saídas, alertas e sobra livre.
- Exibe projeção dos próximos 12 meses.
- Permite excluir lançamentos e resetar os dados mantendo a senha.
- Faz backup/importação manual do SQLite e exporta o mês em CSV.

## Stack

- Go como backend principal.
- Wails para gerar o aplicativo desktop Windows.
- React + TypeScript no frontend.
- SQLite local para armazenar os dados.

## Como Rodar Em Desenvolvimento

Instale os requisitos:

- Go
- Node.js e npm
- Wails CLI

Depois rode:

```powershell
npm.cmd install --prefix frontend
wails dev
```

Se o comando `go` não estiver no `PATH`, use o caminho completo instalado no Windows:

```powershell
$env:PATH="C:\Program Files\Go\bin;$env:USERPROFILE\go\bin;$env:PATH"
wails dev
```

## Gerar O Executável

```powershell
wails build
```

O executável é gerado em:

```text
build\bin\NexumFlow.exe
```

## Dados Locais

O app não tem login online e não sincroniza com nuvem. Os dados ficam em um banco SQLite local na pasta de configuração do usuário:

```text
%APPDATA%\NexumFlow\nexumflow.sqlite
```

## Segurança

O app usa uma senha local para bloquear a abertura da interface. Nesta versão, o banco SQLite não é criptografado; a proteção real do arquivo depende do usuário do Windows e das permissões do sistema.

## Tarefas Futuras

Ideias de evolução estão em [TODO.md](./TODO.md).
