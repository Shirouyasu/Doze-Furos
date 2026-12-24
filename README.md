# Encyclerina

Curso de ocarina de 12 furos em português: 36 aulas em três níveis, músicas em domínio público com partitura e digitação, afinador, treinos e revisão ilustrada. Funciona no iPhone como app da Tela de Início, sem internet.

## Arquivos

- `index.html`, `app.js`, `som.js`, `partitura.js`, `treino.js`: o app.
- `dados.js` (músicas), `curso.js` (aulas, fontes e links), `revisao.js` (revisão ilustrada): o conteúdo.
- `iphone/`: a versão instalável. `python3 iphone/construir.py` monta `iphone/site` e o pacote `doze-furos-iphone.zip`, que não ficam no repositório.
- `.github/workflows/site.yml`: monta e atualiza o site a cada envio para a `main`.
- `testes/`: `offline.js` usa Playwright com Chromium. `telas.js` e `comportamento.js` usam o WebKitWebDriver com uma tela virtual (`Xvfb :77`).

## Instalar no iPhone

Abra o endereço do site no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Só a instalação precisa de internet.

## Windows

`windows/` embrulha o mesmo app num programa com instalador (Electron). O fluxo `.github/workflows/windows.yml` monta, instala e testa numa máquina Windows a cada envio para o ramo `windows`.

## Créditos

Músicas em domínio público no Brasil. Trilhas de jogos, animes e filmes aparecem só como links para sites de fora. Fontes Atkinson Hyperlegible Next e Lexend, sob a SIL Open Font License (textos em `iphone/base/fontes`).
