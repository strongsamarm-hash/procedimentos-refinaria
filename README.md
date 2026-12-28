# Procedimentos da Refinaria

App de controle de validade e revisão de procedimentos. Funciona offline e grava tudo no próprio aparelho.

**Este repositório não contém dados.** Ao abrir o app pela primeira vez, escolha a planilha (Excel ou CSV) ou um backup. O arquivo é lido no aparelho e não é enviado a lugar nenhum. Nunca envie a planilha para este repositório.

## Instalar
- Android ou computador: botão "Instalar o app" no topo, ou o menu do navegador.
- iPhone: Compartilhar > Adicionar à Tela de Início.

## Atualizar o app
Depois de mudar qualquer arquivo, aumente `VERSAO` em `sw.js`. Quem tem o app instalado recebe o aviso "Atualizar".

## Pastas
- `js/nucleo.js`: regras (situação, nivelamento, importação)
- `js/saidas.js`: PDF, pôster, Excel, CSV, calendário e backup
- `js/app.js`: telas
- `css/app.css`: temas e layout
- `dados/base.js`: vazio de propósito
