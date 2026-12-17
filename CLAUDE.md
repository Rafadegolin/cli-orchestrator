# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que e

App Electron que mostra varias sessoes do Claude Code simultaneas numa grade, cada uma identificada
por feature, misturando projetos diferentes. Resolve tres coisas que nenhuma ferramenta entrega
juntas: ver todos os terminais ao mesmo tempo, saber na hora qual sessao parou pedindo permissao (e
ha quanto tempo), e ordenar por urgencia em vez de por repositorio.

`docs/orquestrador-clis-documentacao.md` e a especificacao de construcao (portugues, Fases 0 a 9) e
segue sendo a fonte do raciocinio por tras de cada regra. Este arquivo registra o que foi construido
e o que foi **medido** — onde os dois divergem, vale o que esta aqui.

**Estado:** **todas as fases da spec (0 a 8) implementadas**, mais o cadastro de projetos, o
**redesenho de `docs/nova-ui/` completo (fatias 1 a 5)**, o **suporte a macOS (Apple Silicon)** e os
extras da Fase 9 (`docs/fase-9-extras.md`), incluindo o que nao estava na spec original: a **visao de
mapa com ligacoes entre sessoes**, para uma feature que atravessa repositorios.

O ultimo passo dessa historia e a **implementacao dupla**: em vez de ligar duas sessoes, uma so nasce
enxergando os dois repos, com as duas worktrees criadas pelo app. E a primeira vez que o app cria
worktree — ate entao isso era sempre do `claude -w`.

Ali ja esta levantado o que o CLI oferece para isso: `--add-dir` como flag **e** `/add-dir` como
comando de barra, o que permite ligar duas sessoes **sem reiniciar** nenhuma delas.

**A Fase 10** (`docs/fase-10-proximos-passos.md`) **esta completa**: o 10.7 (metricas), o 10.1
(comentar o diff), o 10.2 (scripts), o 10.3 (branch, PR e CI), o 10.5 (saida que sobrevive ao
reinicio), o 10.4 (inbox do Flow) e o 10.6 (workers criados por uma sessao). Ficam duas medicoes
numa sessao real, marcadas "a medir" no 10.2 e no 10.5. Ver a secao "Proximos passos" logo abaixo.

**O redesign premium (17/11/2026) esta implementado**, em onze fatias (R0-R10) -- ver a secao "O
redesign premium" logo abaixo. O canvas aprovado e https://claude.ai/artifact/DMBwu4wePnZYioZyHtCLQv.

**A onda anterior (pedida em 29/10/2026, depois da v0.1.46): aproximar o app do Orca**, em duas
frentes -- que o redesign entregou:

1. **Como as sessoes aparecem nos projetos** -- mais intuitivo e mais bonito. Hoje a lateral separa
   a lista de sessoes (cards por status) da arvore de projetos e worktrees.
2. **Todo o gerenciamento do GitHub sem sair do app**, como o Orca. Hoje ha so o chip de branch, PR e
   CI da Fase 10.3 (`branches.js`, `github.js`), o push, e "abrir/criar PR" no navegador.

Comecar por um estudo do Orca ([github.com/stablyai/orca](https://github.com/stablyai/orca),
[onorca.dev](https://onorca.dev/)) contra o que o app ja tem, e planejar por partes, como a Fase 10.
A credencial do GitHub continua sendo a do `git credential fill` (decisao do 10.3), sem token novo
para colar, e a regra da Fase 10 vale: montar em cima do que o CLI e o git oferecem.

## O redesign premium (R0-R10)

Pedido em 17/11/2026: "torna-lo um produto mais premium", com a estrutura do Orca e as cores do
sistema de temas do app. Desenhado num canvas (12 telas) e aprovado antes de qualquer codigo; cada
fatia saiu num commit proprio, em branches empilhadas `redesign-r0-fundacao` ... `redesign-r10-docs`.

**Decisoes do usuario que mudam regra antiga -- nao reabrir:**

- **Sairam da barra** "Nova sessao", "Painel avulso", o campo de nome e a ordenacao Urgencia|Projeto
  ("literalmente nao sao usados"). A grade e a lateral sao **sempre por urgencia**; a chave `ordem`
  continua no `ui.json` e nos layouts so por compatibilidade, ignorada (`OrqCasca.ordem()` devolve
  `'urgencia'`). O nome da sessao mora no dialogo de abrir sessao, e `abrirProjeto` recebe
  `{ feature }`. "Abrir pasta qualquer…" (o antigo avulso) ficou na paleta.
- **Saiu o bloco "Esperando voce"** (e o "Pronto para revisar"): a propria linha da sessao acende em
  ambar (`.sessao-esperando`) e o tempo vai num selo. `filaAtencao()` e o Ctrl+Enter nao mudaram.
- **O commit e feito pelo app** (painel Git). Isto REVE a decisao do 10.3 ("commit fica com o
  agente") e a regra do `worktrees.js` de nao mexer no indice: o indice so muda por clique, e so nos
  arquivos marcados (`commitar`, com `--only`; nunca `--amend`/`--no-verify`/`-a`; add de nao
  rastreado desfeito se o commit for recusado).
- **Merge pelo app**, com dialogo nativo, recusando checks falhando e conferindo o `sha` do head que
  estava na tela (o GitHub responde 409 se andou).
- **"Gerar"** (mensagem de commit e descricao de PR) roda `claude -p` em segundo plano
  (`gerar-texto.js`): prompt pela ENTRADA PADRAO (o diff no argumento encostaria no limite de linha do
  Windows), um por pasta, 90s, env limpo da sessao-pai (`terminais.envLimpo`, agora exportado). O
  teste troca o binario por `ORQ_CLAUDE_SCRIPT` -- o Node recusa executar `.cmd` sem shell (EINVAL).
- **O painel Git nasce fechado** ("nunca sempre ativo"); pref `inspetor`.
- **Revisao e Resumo continuam** como botoes do cabecalho (mesma classe `.painel-revisao`, Revisao
  primeiro). O texto da Revisao virou preferencia (`textoRevisao`, com o marcador `{branch}`).
- **Icone C** (terminais empilhados). O `.ico` agora carrega SETE tamanhos, e abaixo de 64px entra a
  variante simplificada -- o Windows escolhe a entrada do tamanho que desenha em vez de reduzir o 256.
  O gerador ganhou anti-aliasing (SDF com 4x4 amostras por pixel).

**Os modulos novos, e o que cada um garante:**

- `icones.js` (`OrqIcones.svg`), `menu.js` (`OrqMenu`, o "⋯" da lateral e do painel, com os MESMOS
  itens via `OrqLateral.itensDoMenuDaSessao`).
- `vistas.js` (`OrqVistas`): a grade e as paginas (Issues, Historico, Configuracoes) dividem o
  `#conteudo`. **Trocar de vista so esconde a grade**: o `ajustar()` do painel ja pulava tamanho 0, e
  e isso que impede o PTY de ir para 1 coluna (`teste:vistas` prova cols/rows intactos e a saida
  preservada). Focar um painel volta para a grade. Fora da grade a `#barra` some.
- `inbox.js` virou a pagina de Issues (mesmos ids, o `teste:inbox-ui` passou sem mudar).
- `pag-config.js`: Configuracoes em tela cheia. **Nenhuma regra nova**: cada controle chama a funcao
  que ja existia. `externo` e `origens` ganharam UI pela primeira vez.
- `inspetor.js` + `git:*`/`branch:*` novos no main + `github.js` com escrita (`criarPr`,
  `detalhesPr` com checks POR NOME, `mesclar`, `logDoCheck`). Escrita sem token vira
  `acesso:false` e a tela cai para o navegador; o token nunca aparece em retorno nem erro.
- `transcritos.js`: o Historico de sessoes le os `*.jsonl` do CLI **so pela cabeca (64 KB) e cauda
  (256 KB)** -- sao ~2,7 GB nesta maquina, o maior com ~71 MB. Cache por caminho + mtime + tamanho.
  O **nome do arquivo e o id da sessao**; retomar e `claude --resume <id>` na `cwd` da conversa, e
  "em sessao nova" acrescenta `--fork-session` (os dois conferidos no `--help`).
- A lateral (`lateral.js` + `projetos.js`): `projetos.js` cria um `ol.projeto-sessoes[data-proj]` por
  projeto (mais "Outras pastas"), e o `lateral.js` distribui as linhas neles. `projetoDe()` passou a
  devolver `id`. Ctrl+B recolhe para um **trilho de 56px** (nao mais `display: none`); `lateral`
  aceita `'compacta'`.

**O que a revisao de 17/11/2026 achou, e a regra que cada um deixou:**

- **Caminho do git e PADRAO, nao nome**: `commit --only -- '[id].tsx'` levava junto o `i.tsx` que
  ninguem marcou. Todo `add`/`commit`/`reset` do `commitar` vai com `--literal-pathspecs`. E o
  rename indexado leva o nome ANTIGO no mesmo commit (`statusArquivos` devolve `antigo`), senao
  vira copia.
- **`arquivo.lerJson`/`gravarJson` recebem o NOME**, nao o caminho: o `transcritos.js` passava
  `arquivo.caminho(...)`, a pasta dobrava, a gravacao falhava calada e o cache nunca existiu. O
  cache tem `VERSAO_CACHE` (suba ao mudar o `resumir()`) e guarda tambem o arquivo ilegivel.
  A pagina pergunta `haMais`, e nao `itens >= total` (o total conta arquivo que nao vira sessao).
- **"Gerar" roda com `--no-session-persistence --tools ''`**: sem a primeira, o `-p` gravava uma
  conversa na worktree e o `claude -c` seguinte continuava a do "Gerar"; `--allowedTools ''` nao
  desliga ferramenta nenhuma.
- **Merge recusa sem checks lidos** (`checksLidos`): lista vazia por limite de taxa nao e "nada
  falhando". Os status de commit (API antiga) entram junto dos check-runs. Sem token, "Mesclar"
  abre o GitHub em vez de confirmar um merge que nao ia acontecer.
- **"Retomar em sessao nova" (`--fork-session`) e evento**: o `comandoInicial` salvo vira
  `claude -c` depois da partida, senao cada `despertar()` fazia um fork novo da conversa original.
- **Acao assincrona do painel Git passa pelo `ocupar()`** do `inspetor.js`: id capturado antes do
  `await` (o texto do "Gerar" nao cai na caixa da sessao que voce focou depois) e `finally`.
- **`data-lateral` leva o valor inteiro** (`compacta` nunca chegava ao CSS), fechar a paleta numa
  pagina nao volta para a grade, e o menu "⋯" nao fecha com a rolagem de um terminal imprimindo.
- **`pastaDoProjeto` troca todo nao alfanumerico por `-`**, como o CLI (a regra antiga so trocava
  `:` `\` `/` `.`, e projeto com espaco ou `_` no caminho ficava sem historico).
- **Arquivo com byte de controle cru e binario para o git** (diff inteiro, CRLF gravado no blob):
  o `preferencias.js` tinha `\x00-\x1f` literais na regex. Escreva o escape.

**Ainda nao provado contra o mundo real** (so com `fetch` falso e `claude` falso): criar PR e mesclar
no GitHub, e o "Gerar". Rodar uma vez num repositorio de teste antes de confiar.

**Arquivar nao abre mais dialogo nativo** (pedido do usuario): o `×` da worktree e a limpeza em
lote confirmam no `OrqConfirmar` (`confirmar.js`), com a previa do `worktrees:previa` (os mesmos
portoes do `triarLote`, os ignorados que vao junto e o script). Foco nasce no Cancelar. Os handlers
`worktrees:arquivar`/`arquivarVarias` ignoram o `confirmar` e seguem revalidando tudo antes de apagar.

**A pagina de Issues tem duas listas** ("Atribuidas a mim | Ciclo atual"). A segunda pede
`GET /api/orquestrador/issues?escopo=ciclo` (branch `feature/TECH-3802` do pronix-flow): TODAS as issues
do ciclo ativo de cada time, de qualquer pessoa, com responsaveis, labels e `mine` (a sua leva o
selo "voce"). Sem `escopo` o Flow responde como sempre, entao versao antiga do app nao muda nada.
Flow de antes do TECH-3802 ignora a query e devolveria as SUAS: o `buscarInbox` confere o `scope` da
resposta e diz "este Flow ainda nao tem a lista do ciclo" em vez de mostrar as suas como se fossem o
ciclo. As duas listas alimentam o mesmo mapa do `flow:abrir`, e a consulta e coalescida por escopo.
A cor da label e do Flow e vira estilo: so `#rgb`/`#rrggbb` passa.

## Ajustes de 23/11/2026 (pedidos com print)

- **O bloco de notas abre no FIM de cada aba**, com o cursor no final: `montar()` zera o `cursores`
  e `mostrarAtiva()` sem posicao guardada rola para o `scrollHeight`. Trocar de aba com o bloco
  aberto continua lembrando a posicao. De quebra: `rangeDe(ed, 0, 0)` selecionava o texto INTEIRO
  (o fim de intervalo vazio na posicao 0 nao casava com trecho nenhum e caia no ultimo).
- **`.inbox-linha` e ESCOPADA a `.inbox-lista`.** A regra antiga (`display: flex`, da inbox de antes
  do R5) pegava o `tr.inbox-linha` da tabela de Issues: as `td` viravam itens flex, cada linha
  calculava a propria largura e o cabecalho ficava sozinho, com rolagem lateral. O `teste:inbox-ui`
  confere `table-row` e o alinhamento `th`/`td`. A pagina de Issues usa a largura toda, e o titulo e
  a coluna elastica (`width: 100%; max-width: 0` na `td`, que e o que deixa o ellipsis funcionar).
- **A devolutiva (`#resumo-corpo`) entrou na regra do `#historico-corpo`**: sem ela o corpo nao tinha
  padding nem rolagem propria.
- **`OrqConfirmar.pedir` tem corpo que ROLA**: titulo, rodape e botoes fixos, caixa com
  `max-height: 86vh`, uma linha por item (`sub` a direita; `extra` quebra embaixo -- e onde vai o
  "também apaga"). Com 15+ worktrees o "Arquivar N" saia da tela.
- **Icone por projeto** (`icone` no `projetos.json`): `{ galeria: nome }` (um dos
  `OrqIcones.GALERIA_PROJETO`, pintado na cor do projeto) ou `{ imagem: arquivo }` -- uma COPIA em
  `<dados>/icones/` (png/jpg/webp/svg/ico/gif, ate 512 KB), servida a janela como data URL pelo
  `listar()` (cache por mtime; o CSP ja tem `img-src data:`). O main so confere o formato do nome
  da galeria; nome desconhecido cai na pasta na janela. Trocar ou remover o projeto apaga a copia.
  Escolhe-se no mesmo dialogo da cor ("Cor e ícone"); `projetos:definirIcone` recebe o caminho
  pronto, como o `projetos:adicionar`.

## Proximos passos: Fase 10

O app resolve bem **para onde olhar** (atender). O que falta e **fechar** (de "o agente terminou" ate
codigo integrado) e **despachar em escala**. Saiu de um estudo do Orca, do Conductor e do Agent View
do proprio CLI; o raciocinio, os riscos e as decisoes em aberto de cada item estao no documento.

Ordem combinada:

1. ~~**10.7 Metricas**~~ **feito**: linha de base por dia no overlay do historico (ver "A linha de
   base por dia", na secao do historico).
2. ~~**10.1 Comentario por linha no diff**~~ **feito**: ver "Comentar o diff para o agente".
3. ~~**10.2 Scripts `setup`/`run`/`arquivar` por projeto**~~ **feito**: ver "Scripts do projeto".
4. ~~**10.3 Git, PR e CI no cabecalho**~~ **feito**: ver "Branch, PR e CI no painel".
5. ~~**10.5 Scrollback persistente**~~ **feito**: ver "A saida dos painéis sobrevive ao reinicio".
6. ~~**10.4 Inbox de issues do Flow**~~ **feito**: ver "A inbox do Flow".
7. ~~**10.6 Rotas `/orq/*` + skill de orquestracao via `curl`**~~ **feito**: ver "Workers: uma
   sessao criando outras", e o spike que decidiu a forma em "O que o spike do 10.6 mediu".

Ficaram de fora de proposito: suportar outros agentes, navegador embutido, app de celular proprio
(o Remote Control nativo cobre) e best-of-N (adiado; fica barato depois do 10.1). A regra da fase:
**montar em cima do que o CLI oferece, nunca competir com ele** -- o Agent View (`claude agents`) ja
absorve a "lista de sessoes".

## Comandos

```
npm start                 # roda o app
npm run dev               # roda com a porta de depuracao 9222, para os testes dirigirem
npm run teste:fase1       # 1 painel: PTY, lote de IPC, resize, enxurrada
npm run teste:fase2       # 8 painéis: grade, orcamento WebGL, RAM/CPU (leva ~90s)
npm run teste:fase45      # hooks -> bolinha -> lateral ordenada
npm run teste:projetos    # cadastro, dedupe, comando inicial, sanitizacao
npm run teste:terminal    # o botao "Abrir terminal" do dialogo: shell puro, sem Claude
npm run teste:copiar      # copiar/colar, o Ctrl+C que ainda interrompe, e colar UMA vez
npm run teste:revisao     # o botao Revisao: cola sem enviar, singular/plural, recusa em esperando
npm run teste:diff-comentar # comentar linhas do diff e colar no agente, sem invocar o Claude
npm run teste:scripts     # setup/run do projeto e a heranca de portas, sem invocar o Claude
npm run teste:telas       # a saida guardada ao fechar e restaurada, com reload da janela
npm run teste:branch      # chip de branch, push, PR/CI com fetch falso, "pronto para revisar"
npm run teste:github-real # o spike: API do GitHub e git credential fill de verdade (sem token do Claude)
npm run teste:dupla       # implementacao dupla: duas worktrees, um painel so
npm run teste:dupla-reais # com Claude de verdade: ~4min e consome tokens
npm run teste:portas      # blocos sem colisao e dois servidores no ar ao mesmo tempo
npm run teste:abrir       # Node puro: o pedido do Pronix Flow, branch literal e allowlist
npm run teste:abrir-ui    # o pedido chegando no app de verdade, sem invocar o Claude
npm run teste:inbox       # Node puro: a inbox do Flow, endereco, token e fetch falso
npm run teste:inbox-ui    # conectar, listar e abrir pela inbox, com um Flow falso no loopback
npm run teste:orquestracao # Node puro: as rotas /orq/*, portoes, long-poll, diff real e a partida
npm run teste:orquestracao-ui # um worker nascendo de verdade na grade, sem invocar o Claude
npm run teste:orquestracao-reais # coordenadora e dois workers de verdade: ~2min e consome tokens
npm run teste:notas       # Node puro: o bloco de notas no disco, tetos, arquivo estragado e .bak
npm run teste:notas-ui    # abas, fechar e reabrir, reload no meio do debounce, Ctrl+F, enviar
npm run teste:worktrees   # Node puro, sem app: listar, recusas e arquivar
npm run teste:worktrees-ui # a lista na lateral, retomar e arquivar pela tela
npm run teste:fase6       # grade rolavel, painel invisivel, fila de partida
npm run teste:fase7       # sessao salva, painel dormindo, retomar
npm run teste:ui          # tokens, tema, densidade, fontes, paleta, overlays e contraste
npm run teste:historico   # Node puro, sem app: agregacao de tempo por feature
npm run teste:registro    # Node puro: o registro de sessoes do CLI como fonte de status
npm run teste:uso         # o medidor de uso no topo: leitura, faixas, compressao
npm run teste:uso-real    # o spike: fala com a API de uso de verdade (nao consome tokens)
npm run teste:layouts     # Node puro: gravar, substituir e normalizar layouts
npm run teste:ajuda       # a ajuda no app, e se os numeros dela batem com o codigo
npm run teste:ligacoes    # mecanica das ligacoes, sem invocar o Claude
npm run teste:vistas      # grade <-> paginas sem mexer no tamanho do PTY (redesign R4)
npm run teste:config-ui   # a pagina de Configuracoes (R6)
npm run teste:git-painel  # Node puro: commit pelo app, PR/merge com fetch falso, Gerar com claude falso (R7)
npm run teste:inspetor-ui # o painel Git pela tela, num repositorio descartavel (R7)
npm run teste:transcritos # Node puro: o leitor das conversas do Claude Code (R8)
npm run teste:ligacoes-reais # com Claude de verdade: ~3min e consome tokens
npm run teste:aprovacao    # formas do pedido e o farejador, sem invocar o Claude
npm run teste:aprovacao-reais # aprovar um pedido real: ~2min e consome tokens
npm run spike:aprovacao   # MEDE as marcas contra o CLI real: consome tokens
npm run perfil            # CPU/RAM POR PROCESSO (use -Json para consumir em script)
npm run teste:metas       # latencia de tecla e CPU sob carga (leva ~90s)
node testes/arvore.js     # fechar painel mata a arvore de processos

npm run empacotar         # instalador e zip portatil em dist/, sem publicar
npm run empacotar:mac     # zip arm64 do macOS (so roda no proprio Mac)
npm run empacotar:sac     # o pacote que abre com o Smart App Control ligado
npm run teste:sac         # o pacote -sac: exe intocado, e o terminal funciona
npm run teste:atualizacao-leve # baixa, confere o sha, troca o asar e reabre (sem GitHub)
npm run teste:empacotado  # roda o app EMPACOTADO (nao precisa do npm run dev)
npm run teste:atualizacao # app empacotado antigo detecta e baixa a release nova
npm run icone             # regenera recursos/icone.ico
```

Publicar versao nova: `npm version patch` e depois `git push --follow-tags`. A tag `v*` dispara o
workflow, que empacota e publica a release.

Os testes dirigem o app **de fora** via CDP (`testes/cdp.js`), sem instrumentar o codigo de producao.
Suba o app com `npm run dev` antes de rodar qualquer `teste:*`. **Uma instancia por vez** — duas
brigam pela porta 9222 e pelo cache do perfil, e a segunda morre com erro de bind.

**Nao existe `electron-rebuild` aqui e nao adicione.** O `node-pty@1.1.0` distribui binario
**Node-API** pronto em `prebuilds/win32-x64`, e N-API e ABI-estavel entre Node e Electron. Rodar
`node-gyp` so quebraria: esta maquina nao tem as Build Tools do Visual Studio.

## Armadilhas de instalacao (todas ja pagas)

- **npm 11 bloqueia install scripts.** O `node-pty` fica sem preparar se nao for aprovado. O
  `package.json` tem `allowScripts: { "node-pty@1.1.0": true }`; se a versao mudar, rode
  `npm approve-scripts node-pty`.
- **Electron 43 nao tem mais `postinstall`.** O binario nao vem sozinho no `npm install` — rode
  `npx install-electron` (bin declarado pelo proprio pacote).
- **Versoes do xterm sao um conjunto casado, nao independentes.** `@xterm/xterm@5.5.0` +
  `@xterm/addon-webgl@0.18.0` + `@xterm/addon-serialize@0.13.0` (os dois pinados sem `^`, e os tres
  publicados no mesmo dia, 05/04/2024 -- e assim que se acha o par). O `addon-webgl@0.19.0` e compilado contra as
  internals do xterm 6 e estoura `Cannot read properties of undefined (reading '_isDisposed')` ao
  carregar — o painel cai para canvas em silencio. O peer `^5.0.0` do `addon-canvas` e metadado
  desatualizado (a propria beta dele ainda declara `^5`), nao sinal de incompatibilidade.

## macOS: o que muda, e o que NAO muda

O app roda em macOS (Apple Silicon) desde a versao 0.1.30. O nucleo nunca foi o obstaculo: o
`node-pty` **ja traz prebuild `darwin-arm64` e `darwin-x64`** em `prebuilds/`, e o `prebuild.js`
sai com 0 sem chamar node-gyp quando a pasta existe. Nada compila.

**`src/main/plataforma.js` e o unico lugar que responde "em que sistema estamos"** -- sem Electron,
como o `worktrees.js`, para poder ser testado em Node puro. No renderer o par dele e
`src/janela/shell.js` (`OrqShell`), que recebe a plataforma do preload como **valor sincrono**:
comando de shell e montado no clique, e um `invoke` chegaria tarde.

- **`cls` vira `clear`, e isso nao e cosmetico.** Em bash/zsh o `cls && claude` **curto-circuita**:
  o `cls` falha, o `&&` corta, e o Claude nunca sobe. O `&&` em si vale nos dois shells.
- **O PTY sobe como LOGIN shell (`-l`), e o main corrige o proprio PATH no arranque.** As duas
  coisas sao necessarias e resolvem problemas diferentes. Aberto pelo Finder, o Electron herda um
  PATH minimo do launchd: o `-l` conserta o que roda DENTRO do painel, e o `corrigirPath()`
  conserta o `git` que o processo principal chama direto (`worktrees.js`, `execFileSync`). Sem o
  segundo, todo comando de worktree falha com ENOENT -- e funciona perfeitamente quando o app e
  aberto pelo terminal, que e como todo teste seria feito. **E o defeito mais caro desta area.**
- **A troca leve de asar e DESARMADA fora do Windows, no proprio modulo.** `atualizacao-asar.js`
  faz `spawn('cmd.exe')` e `empacotamento.ehPortatil()` (que procura `Uninstall *.exe`) devolve
  **sempre true** no macOS -- sem o portao, o Mac era roteado para o `.bat`, o app fechava e nao
  voltava. La o aviso leva a pagina da release, e ha um segundo guarda antes do `app.quit()`.
- **A barra de titulo inverte de lado.** `titleBarOverlay` nao existe no macOS e os semaforos ficam
  a ESQUERDA, em cima do `#btn-lateral`; dai `hiddenInset` + `trafficLightPosition`, mais
  `#app[data-plataforma="mac"] #titulo` trocando a reserva de `padding-right` para `padding-left`.
  O fallback de 140px do `env(titlebar-area-width)` reservaria o lado errado.
- **A credencial do Claude vem do Chaveiro**, e nao de `~/.claude/.credentials.json`:
  `security find-generic-password -s "Claude Code-credentials" -w`, com fallback para o arquivo. Em
  app nao assinado isso abre uma caixa de autorizacao na primeira leitura. Com `ORQ_CLAUDE`
  apontado (os testes) o Chaveiro **nao** e consultado.
- **O `spawn-helper` do node-pty vem do npm SEM bit de execucao, e nada no pacote conserta.**
  Conferido no tarball de `node-pty@1.1.0`: `-rw-r--r-- prebuilds/darwin-arm64/spawn-helper`. O
  `scripts/prebuild.js` so olha se a pasta existe e o `post-install.js` mexe no conpty.dll do
  Windows. Sem o `+x`, `pty.spawn` falha com EACCES e **nenhum painel abre** -- com a janela
  subindo inteira e normal, que e o mesmo engano da armadilha nº 1 do empacotamento. Dai
  `recursos/preparar-mac.js`, chamado nos TRES caminhos que levam a um app que abre:
  `empacotar:mac`, o job `macos` do CI e o `testes/subir.js` (rodar do codigo-fonte). A conferencia
  do zip no CI procura o `spawn-helper` DENTRO do bundle e falha se ele perdeu o bit -- foi o teste
  do CI que pegou isto, na primeira vez que o job rodou.
  - **E essa busca tem de filtrar pela ARQUITETURA.** O `asarUnpack` leva a pasta `prebuilds`
    inteira, entao o pacote do Mac carrega tambem os helpers de `win32-x64`, `win32-arm64` e
    `darwin-x64`. Eles sao inertes (o node-pty resolve `prebuilds/<plataforma>-<arch>` em tempo de
    execucao) e chegam sem bit de execucao, como vieram do npm. Um `find -name spawn-helper | head -1`
    pegava o do x64 e **recusava um pacote correto** -- custou a v0.1.32.
- **`atalho.js` inteiro e morto ali** (`.lnk` + AppUserModelID), e o comando dele saiu da paleta:
  oferecer algo que so sabe falhar e pior que nao oferecer.
- **O Gatekeeper tem saida, ao contrario do SAC.** Botao direito -> Abrir, uma vez por maquina. Por
  isso o pacote e um `zip` arm64 com `identity: null`, sem conta Apple.
- **Mas `identity: null` SOZINHO produz um .app que nao abre no Apple Silicon**, e o sintoma nao e o
  do Gatekeeper: o arm64 recusa executavel sem assinatura NENHUMA, e o botao direito -> Abrir nao
  resolve (aquilo contorna a quarentena, nao a falta de assinatura). Quem resolve e a assinatura
  **ad-hoc** (`codesign --force --deep --sign -`), que nao precisa de conta Apple e nao substitui a
  notarizacao. O workflow assina, **confere** (`Signature=adhoc`, e o job falha se nao ficou) e
  refaz o zip com **`ditto`** -- zip comum perde os symlinks do bundle e o .app chega quebrado do
  outro lado. **Empacotando a mao e preciso repetir os dois passos**; estao escritos no
  `electron-builder.yml`, ao lado do `identity`.
- **Ganho colateral:** o *cross-session messaging* do Claude Code e bloqueado por um portao que so
  recusa no Windows (`docs/fase-9-extras.md`). Em macOS ele funciona.

**O que NAO muda:** os hooks (o comando ja era `curl` com `$ORQ_ID`, sintaxe POSIX, porque o Claude
Code executa hooks em shell POSIX), o servidor de eventos, worktrees, faixas de portas, ligacoes e
o farejador de aprovacao.

**Limitacao conhecida:** as chaves de caminho usam `.toLowerCase()` (`worktrees.js`,
`projetos.js`, `estado.js`). Funciona no APFS padrao, que ignora caixa; quebraria num volume
formatado como case-sensitive.

**A suite:** `npm run dev` passou a ser `node testes/subir.js`, que **no Windows delega para o
`subir.ps1` de sempre** -- aquele script produziu todos os numeros medidos deste projeto, e
reescreve-lo so para unificar seria trocar o que funciona pelo que ainda precisa ser provado. Os
comandos de carga que os testes digitam no painel saem de `testes/comandos.js`. Rodam no macOS:
`fase1`, `fase45`, `fase6`, `portas`, `worktrees`, `ajuda`, `terminal`, `arvore`. Nao rodam (e nem
deveriam): `fase2`, `metas`, `perfil`, `sac`, `empacotado`, `atualizacao*`, `diagnostico`.

**O icone e gerado nos dois formatos** (`recursos/gerar-icone.js`): o desenho passou a ser
parametrizado por tamanho e sai como `.ico` (256) e `.icns` (256 + 512, que e o que o Dock usa em
tela Retina). Continua sem dependencia, sem ImageMagick e sem o `iconutil` -- que so existe no Mac
e impediria gerar tudo daqui. O `.ico` sai **byte a byte identico** ao de antes.

## Arquitetura: dois canais separados

Decisao estruturante. Nunca misture os dois.

- **Canal 1 — bytes do terminal.** `node-pty` (`src/main/terminais.js`) -> lote de IPC -> xterm.js
  (`src/janela/painel.js`). Volumoso e quente.
- **Canal 2 — eventos de status.** Hooks do Claude Code -> `curl` -> servidor HTTP local
  (`src/main/eventos.js`) -> `src/main/estado.js` -> **diffs** para a janela. Leve e raro.

**Nunca deduza status lendo os bytes do Canal 1.** E fragil e quebra a cada atualizacao do Claude
Code; o Canal 2 existe exatamente para isso. As tres excecoes sao conscientes, estreitas e medidas
(o farejador de permissao, a confirmacao do `/add-dir` e a leitura da pergunta na faixa) — e quando
alguma delas muda status, ela **avisa o processo principal**, senao a janela e o main passam a ter
verdades diferentes.

Arquivos: `src/main/{index,terminais,eventos,estado,instalar-hooks,projetos}.js`,
`src/preload/ponte.js`, `src/janela/{index.html,painel,grade,lateral,projetos}.js`. Nomes de arquivo
e de funcao em portugues.

## Empacotamento e atualizacao

Instalador NSIS de um clique, por usuario (`%LOCALAPPDATA%`, sem UAC nem na instalacao nem nas
atualizacoes). Release publicada pelo GitHub Actions ao criar uma tag `v*`:
`npm version patch` seguido de `git push --follow-tags`.

- **`asarUnpack` do `node-pty` e a armadilha n1.** Modulo nativo dentro do asar nao carrega: a janela
  abre normalmente e **nenhum terminal funciona**, enquanto em desenvolvimento esta tudo perfeito.
  `testes/empacotado.js` existe para pegar exatamente isso.
- **`npmRebuild: false`.** Sem isso o electron-builder chama o `@electron/rebuild`, que cai no
  node-gyp e falha com `Could not find any Python installation to use`. Nao ha o que recompilar — o
  binario do `node-pty` e Node-API.
- **`verifyUpdateCodeSignature: false`.** O padrao e `true` e, sem certificado, rejeitaria toda
  atualizacao baixada.
- **O app NAO e assinado, e no Windows 11 com Smart App Control ligado TODO BINARIO BAIXADO daqui e
  bloqueado** — sem botao de contornar. Nao e o SmartScreen: o log do Code Integrity acusa
  `did not meet the Enterprise signing level requirements`. Certificado autoassinado **nao** resolve
  (o SAC so aceita CA do Microsoft Trusted Root Program, e so RSA), e o Azure Trusted Signing nao
  atende o Brasil.
- **O SAC julga a IDENTIDADE do binario, e nada mais.** Medido em 11/08/2026 com o SAC em estado 1,
  depois de a afirmacao antiga ("ele barrou o instalador, nao o executavel") ter sido falsificada:

  | testado | resultado |
  |---|---|
  | release baixada, extraida, executada | bloqueada (evento 3077) |
  | ...e o exe extraido estava **sem MOTW** (`Expand-Archive` nao propaga) | barrado assim mesmo |
  | app **recem-compilado aqui** (`dist\win-unpacked`) | **bloqueado** |
  | o mesmo exe copiado para fora do OneDrive | bloqueado |
  | `node_modules/electron/dist/electron.exe`, tambem **sem assinatura** | **roda** |

  Ou seja: nem desbloquear, nem mudar de pasta, nem compilar localmente. A medicao antiga enganava
  porque fora feita sobre um binario ja rodado dezenas de vezes na propria maquina — o teste errado.
  E a ultima linha e a saida: o `electron.exe` passa **sem assinatura** porque e byte a byte o mesmo
  para todo mundo. Quem destroi essa reputacao e o electron-builder ao renomear o executavel e
  reescrever icone e metadados.
- **`npm run empacotar:sac` e o pacote que abre com o SAC ligado** (`recursos/empacotar-sac.js`): o
  `electron.exe` ORIGINAL mais o nosso `app.asar` ao lado, sem renomear nada. Provado de ponta a
  ponta em `npm run teste:sac`, inclusive pelo caminho real (zip com MOTW, extraido sem desbloquear).
  - **Tocar no executavel e o unico jeito de quebrar isso**, e o sintoma seria so alguem dizendo que
    nao abre — por isso o script compara o SHA-256 com o do npm e aborta se diferir. Renomear para
    `Orquestrador.exe` e a "melhoria" tentadora que reintroduz o bug.
  - O icone da barra de tarefas passou a vir do `icon` da `BrowserWindow` (e `recursos/icone.ico`
    entrou no `files:` do asar): aqui nao ha executavel nosso para carrega-lo. **Isso cobre a janela
    aberta, mas nao o FIXAR**: ao fixar, o Windows guarda um atalho e le o icone dos recursos do
    `.exe` — que e o do Electron. Dai `src/main/atalho.js`, que cria um `.lnk` no menu Iniciar com o
    nosso `.ico` e o `appUserModelId`, mais `app.setAppUserModelId` no `index.js` com o MESMO id (e
    ele que faz o Windows entender que a janela aberta e aquele atalho). O `.lnk` e criado na maquina
    de quem usa — **sozinho, no arranque**, nos layouts portatil e `-sac` (`atalho.garantir()`), e
    pela paleta como caminho manual: ele grava caminho absoluto e viajaria quebrado dentro do zip.
    **Sem um atalho carregando o mesmo AppUserModelID, o Windows descarta os toasts do app em
    silencio** — e este app avisa por toast quando uma sessao para pedindo permissao.
- **`app.isPackaged` MENTE neste projeto, e a falha e muda.** O Electron responde pelo NOME do
  executavel (`electron.exe` -> "nao empacotado"), e o pacote `-sac` roda sobre exatamente esse nome.
  O updater inteiro se desligava sozinho: nenhum aviso de versao nova, para sempre, sem um erro
  sequer. `src/main/empacotamento.js` pergunta o que interessa — se o codigo esta sendo lido de dentro
  de um `.asar`. O `electron-updater` tem a mesma checagem por dentro, entao no `-sac` ele ainda
  precisa de `forceDevUpdateConfig = true` mais `setFeedURL` (que dispensa ler o `app-update.yml`).
  Aplicar segue desligado ali, porque o layout e sempre `portatil`.
  - O zip sai pelo **bsdtar do Windows** (`%SystemRoot%\System32\tar.exe`), e cada detalhe custou uma
    tentativa: o `Compress-Archive` morre no meio porque o Electron distribui arquivos com data fora
    da faixa do formato zip; `tar` solto no PATH acha o GNU tar do Git, que nao escreve zip;
    `--options zip:compression=deflate` e obrigatorio (sem ele o pacote sai com 359 MB em vez de 142);
    e o caminho tem de ir relativo, porque o bsdtar le `C:\...` depois do `-f` como `maquina:caminho`.
- **`npm run teste:empacotado` nao roda mais nesta maquina** — o exe do electron-builder e bloqueado.
  O teste detecta o SAC e diz isso, em vez de morrer com `spawn UNKNOWN`, que e como o Windows relata
  a recusa (o erro e **sincrono** no `spawn`, entao um handler de `'error'` nunca rodaria).
- **Nos layouts em pasta a atualizacao troca SO o `app.asar`** (`src/main/atualizacao-asar.js`), e o
  electron-updater nem entra: tudo que ele sabe fazer com o resultado e rodar o instalador. Entre
  duas versoes nossas quase sempre so o asar muda — 4 MB contra 142.
  - **O `runtime` do `sac.json` e o que impede a troca burra.** Se o Electron ou o node-pty mudarem
    de versao, o asar novo nao casa com o que esta no disco: nao ha troca leve, e o aviso volta a ser
    "Baixar a versao X" **com o motivo escrito**. Ao subir qualquer um dos dois, e isso que faz todo
    mundo receber o pacote inteiro em vez de um app quebrado.
  - **A troca e um `.bat`**, porque este processo nao consegue sobrescrever o proprio `app.asar` —
    ele fica mapeado em memoria enquanto o app vive. A espera dele NAO e pelo PID sumir do
    `tasklist` (saida traduzida, PID reaproveitado): e tentar o `move` ate ele parar de falhar, que e
    a condicao real. Ele renomeia o antigo para `.bak` antes de por o novo, e devolve se algo der
    errado: o pior caso e continuar na versao velha, nunca ficar sem app. Deixa um `troca.log` ao
    lado — depois que o app morre nao ha console para ver, e essa e a unica pista que sobra.
  - **O relancamento repete os argumentos** com que o app tinha sido aberto.
  - No teste, o app que volta **nao aparece no CDP**: ele reabre cerca de um segundo depois do
    anterior morrer, e o socket da 9222 ainda esta preso — o Chromium sobe sem depuracao. Por isso
    `testes/atualizacao-leve.js` prova o retorno por fatos (processo vivo, atalho recriado pelo nosso
    main, sha do asar no lugar), e nao pelo depurador. Em uso real ninguem passa porta de depuracao.
  - O teste e HERMETICO: `ORQ_META_ATUALIZACAO` reaponta a origem para um servidor local, como o
    `ORQ_DADOS` faz com a pasta de dados. Testar troca de codigo contra o GitHub seria testar o
    GitHub.
- `npm run diagnostico` responde assinatura, estado do SAC, MOTW e o evento do Code Integrity de uma
  vez. Opcoes e passo a passo em `docs/instalacao-e-assinatura.md`. O build ja aceita
  `CSC_LINK`/`CSC_KEY_PASSWORD` se um dia houver certificado.
- **A janela carrega o xterm por `<script src="../../node_modules/...">`**, caminho que no app
  empacotado resolve **dentro do asar**. Funciona, mas e frageis a mudancas em `files:` — se a janela
  subir em branco no instalador, e aqui.
- **O updater nunca reinicia sozinho.** Este app hospeda sessoes vivas; o download acontece em
  segundo plano, mas aplicar e decisao do usuario, e o dialogo diz quantos painéis serao fechados.
  `autoInstallOnAppQuit` cobre o caso tranquilo: fechou o app, aplica na saida.
- Erro de atualizacao **nunca** vira dialogo — sem internet ou GitHub fora do ar, so log.
- **"Preciso fechar e abrir o app para aparecer o botao de reiniciar" — e nao era o intervalo de 4h.**
  Nao havia gatilho NENHUM alem do relogio: nem ao voltar para a janela, nem `powerMonitor`, nem botao
  manual (o IPC `atualizacao:verificar` existia com chamador **so nos testes**). Fechar e reabrir
  "funcionava" porque a primeira checagem sai 10s depois do arranque. Entrou o `aoVoltar` em
  `show`/`restore`/`focus` no molde do `uso.js`, com piso de **30min** — `focus` dispara a cada
  alt-tab, e sem piso um dia de trabalho viraria dezenas de consultas ao GitHub. O carimbo
  (`verificadaEm`) e gravado dentro do `verificar()`, mas o piso so e consultado no `aoVoltar`: se
  valesse la dentro, o "verificar agora" da paleta ficaria refem dele. **O intervalo continua 4h** —
  encurtar nao conserta o relato e, no caminho leve, cada checagem **baixa 4 MB** na mesma passada.
- **O toast do `update-downloaded` NAO ganhou `avisoPendente`.** Aquele mecanismo existe porque sessao
  esperando e um EVENTO com prazo e o toast e o unico canal fora da janela. Atualizacao e **estado
  duravel**: o botao no rodape e a bolinha ficam la, sao reescritos a cada `avisarJanela()` e relidos
  no arranque. Toast perdido nao custa informacao — e o contrario programaria o app para jogar um
  toast sobre a coisa menos urgente que ele sabe.
- **`baixada` nao dizia de QUE VERSAO, e o defeito era do pior tipo: a tela certa e o arquivo errado.**
  No caminho leve, `if (!info.leve || situacao.baixada) return;` fazia uma release publicada DEPOIS,
  na mesma execucao, atualizar `disponivel` para Y sem baixar o asar de Y — e o rodape passava a
  prometer "Atualizar para Y e reiniciar" com o `app.asar.novo` de X no disco. Agora ha um
  `versaoBaixada` e a comparacao e por versao; e sem versao nova tudo e zerado, que era o equivalente
  do `update-not-available` que o leve nunca teve. No `catch`, `situacao.leve = false` virou
  `if (!situacao.baixada)`: uma falha de rede transformava "atualizar e reiniciar" em "baixe pelo
  site" **com o arquivo pronto ao lado**.
- `parar()` remove os ouvintes de janela, e nao so o relogio: `iniciar()` roda de novo pelo
  `app.on('activate')`.
- Desinstalar roda `--remover-hooks` pelo `recursos/instalador.nsh`. Sem isso os hooks ficariam no
  `settings.json` para sempre e toda sessao pagaria ~310ms por evento falando com um app que nao
  existe mais.
  - **E `${ifNot} ${isUpdated}` em volta disso NAO e detalhe.** O instalador de um clique **roda o
    desinstalador antigo antes de instalar a versao nova** (`installSection.nsh` ->
    `uninstallOldVersion`), entao sem o guarda a macro rodava ali tambem: **toda atualizacao apagava
    os hooks**, e nada os reinstalava — `instalar()` so roda por IPC, com clique e dialogo. O
    sintoma foi "sempre que atualiza preciso instalar os hooks de novo", e demorou a ser ligado a
    causa porque a tela continua parecendo normal. O electron-builder ja passa `--updated` e define
    `${isUpdated}`; o template usa esse mesmo teste para nao apagar dados do usuario.
  - Quem usa o zip portatil ou o `-sac` nunca sofreu disso: a troca leve mexe so no `app.asar`.

## A nova UI (docs/nova-ui)

`docs/nova-ui/` (8 documentos) mais `docs/Orquestrador.dc.html` (o prototipo, com estilo inline de
cada elemento) especificam o redesenho: a tela deixa de ser "uma grade de terminais" e vira **um
painel de controle de atencao**. Entregue em fatias; **a fatia 1, a casca, esta feita**.

**O prototipo e referencia VISUAL, nao arquitetural.** Ele re-renderiza tudo a cada `setState` e tem
um terminal falso (`lines: TermLine[]`). Aqui o xterm e dono do proprio DOM: **reconstruir um painel
destroi o terminal**. Tudo continua imperativo — cria uma vez, muta depois.

Onde o documento descreve o app errado, vale o app. Dois pontos: `linkSessions` nao encaminha saida
de uma sessao para outra (e `--add-dir`, acesso a pasta, mutuo), e os 4 status do doc 05 sao um
subconjunto dos 5 que os hooks entregam — `terminou` (evento `Stop`) fica, com cor propria.

- **A marca da tela e a MESMA do icone do app** (grade de quatro painéis com as bolinhas de status),
  desenhada como `<svg>` inline no `index.html` — em dois tamanhos, com as linhas de texto so no
  grande. Ela **nao responde ao tema**: e a mesma imagem que aparece na barra de tarefas, e marca que
  troca de cor deixa de ser marca. A anterior (quadrado verde com um furo) veio do prototipo e nao
  tinha relacao nenhuma com o icone.
- **Tokens em `estilo.css`**, tema claro e `html.claro` sobrescrevendo as MESMAS variaveis. Nao
  existe regra `.claro .algumacoisa` no arquivo; se voce precisar de uma, o token que falta e o
  problema. **O terminal fica escuro nos dois temas** (`--term`/`--termfg`, repetidos como literais
  no `TEMA` do `painel.js`) — codigo monoespacado sobre fundo claro quebra a leitura.
- **A cor de destaque e escolhivel** (`src/janela/acento.js`, `acento` no `ui.json`, pela paleta:
  "Cor de destaque…"). A cor escolhida e a BASE: `derivar()` anda a luminosidade (mesmo matiz) ate
  `--acc` passar 4,6:1 contra o `--bg1` do tema e `--acc-texto` passar sobre ele — clareia no
  escuro, escurece no claro, o mesmo que foi feito a mao com o `#0b7b52`. Os tres tokens
  (`--acc`, `--accd`, `--acc-texto`) vao **inline no `<html>`**, que vence `:root` e
  `html.claro`; e por isso o `aplicarTema()` do casca reaplica DEPOIS de trocar a classe.
  - **A cor padrao nao escreve inline nenhum**: os valores calibrados do CSS seguem valendo byte a
    byte. O `teste:ui` cobra isso e varre presets + tres cores livres ruins nos dois temas.
  - **`rodando` acompanha a cor** (decisao de quem pediu), entao o seletor avisa quando o matiz cai
    a menos de 25° do `--warn` ou do `--danger`. O cursor do xterm segue (variante do tema
    escuro, `OrqPainel.definirCursor`); o verde ANSI nao — e cor do programa. A marca SVG nao muda.
  - `::selection` e a sombra do botao primario passaram a usar `color-mix` sobre `--acc`; eram
    `rgba(61, 220, 151, …)` cravado. O verde do `.diff-mais` fica: e semantica de diff.
  - Nao entra nos layouts salvos: e identidade visual, nao arranjo.
- **A fonte tambem e escolhivel** (`src/janela/fontes-ui.js`, paleta: "Fonte…"): `fonteUi`,
  `fonteMono` e `tamanhoTerminal` no `ui.json`. **Nada e baixado** (o CSP e `font-src 'self'`): o
  nome e de uma fonte INSTALADA, e entra NA FRENTE da cadeia vendorizada, inline no `<html>` como o
  acento -- nome que nao existe cai na padrao, e nao em serif. Vazio nao escreve inline nenhum.
  - **`fonteMono` vale para o terminal E para todo `.mono` da tela**; o xterm troca pelo
    `OrqPainel.definirFonte` (molde do `definirCursor`) e reajusta pelo `agendarAjuste`, porque a
    largura da celula muda cols/rows.
  - O main so aceita `[\p{L}\p{N} ._-]{1,64}`: o nome vira valor de CSS, e aspas, virgula ou `;`
    abririam outra declaracao. Tamanho de 9 a 20, em meio ponto.
  - "Esta instalada?" e medido em canvas contra tres genericos. `document.fonts.check` NAO serve:
    devolve `true` para nome desconhecido sem `@font-face`. O seletor avisa tambem fonte nao
    monoespacada para o terminal (colunas desalinham).
- **Fontes vendorizadas** em `src/janela/fontes/` (Space Grotesk + JetBrains Mono, subsets latin e
  latin-ext, OFL). Baixadas uma vez e commitadas: o CSP e `font-src 'self'` e o app tem de abrir sem
  internet. `teste:ui` confere com `document.fonts.check` — sem isso o app cai em fallback e a tela
  fica "quase certa" sem ninguem perceber.
- **Barra de titulo:** `titleBarStyle: 'hidden'` + `titleBarOverlay`. Os tres botoes continuam sendo
  os do Windows (Snap Layouts preservado); a faixa e nossa. Duas consequencias: a cor deles nao sai
  do CSS (o `ui:salvar` chama `setTitleBarOverlay`), e o `#titulo` reserva a area deles com
  `padding-right: calc(100vw - env(titlebar-area-width))`.
- **Densidade 1/2/3** (`--cols` vindo de `#app[data-densidade]`). As colunas nao dependem da
  contagem de painéis: numero que muda sozinho a cada painel aberto e o oposto de uma grade
  previsivel.
  - **A altura e a da JANELA, nao mais fixa.** Cada LINHA de painéis ocupa a altura visivel do
    `#conteudo` (`--altura-painel: max(220px, 100cqb)`, com `container-type: size` no
    `#conteudo`); o que nao cabe numa linha rola. Os 460/320/268px antigos davam terminais baixos
    demais na densidade 3 — foi pedido assim.
  - **`cqb` ja e a caixa de CONTEUDO**: subtrair o padding de 14px de novo deixou 28px sobrando
    embaixo, e foi o `teste:ui` que pegou. O `cqb` e resolvido no `.painel` (onde a variavel e
    usada) contra o `#conteudo`; o `.painel` e `inline-size` e por isso nao conta para `cqb`.
  - Consequencias: o `teste:fase6` deixou de aceitar "4 painéis nao rolam" (na densidade 2 sao duas
    linhas de altura cheia) e agora fixa a densidade no comeco. E o CPU parado do `teste:fase2` caiu
    de ~1,6% para **1,23%** — menos painéis a vista, menos composicao.
- **Mais o slot `P`** (`src/janela/personalizado.js`), onde a altura deixa de ser fixa e vira **span
  de linhas** — ver a secao propria abaixo.
- **Preferencias em `ui.json`** (`preferencias.js`), separado do `sessao.json`: arranjo muda o tempo
  todo e e regravado com debounce, preferencia muda por clique. Juntar faria toda troca de tema
  reescrever a lista de painéis.
- **A lateral recolhe** (`#btn-lateral` no canto esquerdo da barra de titulo, ou **Ctrl+B**), e a
  escolha fica no `ui.json` — ver a secao propria abaixo.
- **Placar de CPU** (`metricas.js`): `app.getAppMetrics()` a cada 2s, **so com a janela visivel**, e
  emitindo **so quando o valor arredondado muda**. Soma dividida pelos nucleos, para falar a mesma
  lingua das medidas deste projeto (13,3% da maquina, e nao 160% de um nucleo).

### Tres armadilhas que a fatia 1 pagou

1. **`[hidden]` perde para qualquer regra com `display`.** `#lateral-pe button { display: flex }`
   fazia "Retomar todas (0)" aparecer com zero sessoes salvas, e `.painel-dormindo` com
   `position:absolute; display:flex` cobria o terminal INTEIRO de todo painel — a tela parecia
   funcionar e nenhum terminal desenhava. Existe um `[hidden] { display: none !important }` no topo
   do arquivo; nao o remova.
2. **Animar `box-shadow` custa CPU de verdade.** As bolinhas pulsando levaram o consumo parado com
   oito painéis de 0,06% para **2,39%** — acima da meta de 2%. O pulso agora e um pseudo-elemento
   animando `transform` e `opacity`, que vao para o compositor: **0,02%**, abaixo do baseline
   original. Mesmo desenho, ordem de grandeza a menos.
3. **Quem rola e o `#conteudo`, nao o `#grade`.** O `IntersectionObserver` do painel aponta para
   ele. Apontar para um elemento que nao rola faz todo painel contar como visivel para sempre, e a
   economia inteira da Fase 6.1 (buffer em vez de desenho, sem vaga de WebGL) some em silencio —
   sem nenhum erro, so a conta de CPU subindo.

### Fatia 2: urgencia e status legivel

A tela responde "para onde eu olho agora?" sem voce procurar.

- **`rotuloDe(card)` em `lateral.js` e a UNICA fonte do rotulo**, consumida pela lateral, pela fila e
  pelo cabecalho do painel. Antes cada um montava o seu e os tres ja tinham divergido.
- **O rotulo diz o ESTADO; o motivo do hook vai para o `title`.** Concatenar os dois produzia
  `parado ha 60s ha 4min`, com o "ha" duas vezes na mesma linha. `esperando ha 12min` e o rotulo;
  `pedindo permissao` e o tooltip — e vira o texto da barra de aprovacao na fatia 3.
- **A fila de atencao nao segue a ordenacao escolhida.** Ela e a fila: sempre por quem espera ha mais
  tempo. Com a grade ordenada por projeto, `filaAtencao()[0]` continua sendo o alvo certo do
  Ctrl+Enter — `ordenadas()[0]` nao seria.
- **O peso da ordenacao nao sai so do status.** Painel dormindo carrega `iniciando` (peso 3) e
  cairia no meio da lista, na frente de sessoes vivas; `PESO_DORMINDO` o manda para o fim.
- **Ordenar e por `style.order`, nunca movendo nos.** Mover o elemento de um xterm dispara reflow e
  `fit()` em cascata a cada mudanca de status — e status muda o tempo todo. A ordem salva pela Fase 7
  continua sendo a do DOM (ordem de criacao): a ordenacao da tela e uma VISTA, nao o arranjo.
- **O painel FOCADO nao sai do lugar** (`fixarFocado`, em `grade.js`). A ordenacao por urgencia e
  global: uma mudanca de status em qualquer sessao recalculava a posicao de todas, e o painel em que
  voce estava digitando saltava por causa de OUTRO — num `#conteudo` rolavel, ate para fora da tela.
  Foi relatado assim. O guarda e minimo de proposito: o focado fica no indice que ja ocupava e os
  outros reorganizam em volta; sem foco, nada muda. So vale na grade — no mapa `style.order` nao tem
  efeito. `OrqGrade.desfocar()` existe para o teste medir a ordenacao pura.
- **`focado` e limpo quando o painel morre.** Antes ficava apontando para um id morto; agora isso
  faria o guarda defender um painel que nao existe.
- **Alt+setas andam entre terminais** (`src/janela/navegar.js`), em **captura com
  `stopPropagation`**: medido no xterm 5.5, ele reescreve Alt+Seta para `\x1b[1;5D` (Ctrl+Seta) e
  manda ao PTY — em fase de bolha o byte ja teria ido embora e o cursor do Claude andaria junto. A
  escolha do alvo e por **geometria**, nao por indice: assim funciona igual na grade, na densidade
  personalizada (spans diferentes) e no mapa, com o mesmo codigo.
- **O cronometro de 1s sai na primeira linha quando ninguem espera**, que e o estado normal da tela.
  Antes ele varria o DOM a cada segundo sem nada para atualizar.
- **A pill do cabecalho diz o PROJETO** (`OrqProjetos.projetoDe`, casando pelo prefixo mais
  especifico). Para painel de worktree o cwd e `<projeto>/.claude/worktrees/<feat>`, entao o nome
  curto da pasta era o nome da feature — repetido logo ao lado, sem informar nada.

### Fatia 3: aprovar sem entrar no terminal

`src/janela/aprovacao.js`. E a UNICA parte do app que escreve no PTY por conta propria, e por isso
tudo aqui foi MEDIDO contra o CLI real, num spike, antes de qualquer codigo.

**O prompt de permissao tem esta forma** (capturada, nao suposta):

```
 Do you want to create marca.txt?
 ❯ 1. Yes
   2. Yes, allow all edits during this session (shift+tab)
   3. No
 Esc to cancel · Tab to amend
```

Tres achados que mudaram o desenho:

1. **`\r` SOZINHO NAO APROVA.** Medido: o Enter deixa o prompt identico na tela e a acao nao
   acontece. Quem aceita a opcao 1 e o **digito `1`**, sozinho, sem Enter depois. Isso e diferente
   da confirmacao do `/add-dir`, que responde ao Enter — sao dois widgets diferentes do mesmo CLI, e
   e exatamente por isso que os dois precisaram ser medidos separadamente.
   Consequencia boa: se a trava falhar, o `1` vira o caractere "1" na caixa de entrada — visivel,
   inofensivo e **nao enviado**. O desenho inicial, com Enter, mandaria mensagem vazia.
2. **O `message` do hook e generico** (`Claude needs your permission`). A pergunta de verdade esta no
   buffer, na linha `Do you want to ...?` — e e ela que a faixa mostra, porque aprovar sem saber o
   que se aprova nao e aprovar. O `message` fica de reserva ate a leitura acontecer.
3. **`echo` nao serve de provocacao em teste**: o CLI o executa sem pedir permissao, e a sessao
   nunca fica `esperando`. Escrever arquivo (ferramenta Write) pede.

**A trava:** `aprovar()` reconfere o buffer no momento do CLIQUE, nao no momento em que a faixa
apareceu — entre voce responder no proprio terminal e o hook avisar o app existe cerca de um segundo
em que a faixa ainda esta la. Sem as duas marcas na tela, **nao escreve nada**: foca o painel e
avisa por toast. E **nunca a opcao 2**, que mudaria o comportamento da sessao inteira.

**`permissao` e `ocioso` nao sao a mesma coisa.** Os dois viram `esperando` e entram na fila, mas so
o primeiro tem o que aprovar — sessao ociosa espera voce DIGITAR. A faixa do `ocioso` vem sem botao.

**O espaco da faixa e reservado sempre** (`.painel-rodape`, `flex: 0 0 34px`), vazia com o fundo do
terminal. Se ela entrasse e saisse, a altura do terminal mudaria a cada ida e volta de `esperando`,
disparando `fit()` e `pty.resize()` **no exato momento em que o prompt esta na tela** — o pior
instante para a TUI do Claude redesenhar. Custa 13% da altura na densidade 3, e vale.

**`Painel.textoDoBuffer()`** e a unica leitura de buffer do app. Ela descarrega os bytes pendentes
antes de ler: painel fora da vista nao escreve no xterm (Fase 6.1), entao ler `term.buffer` direto
devolvia texto velho — defeito que ja existia calado na confirmacao do `/add-dir`. O `term.write` do
xterm e **assincrono**, entao o que o flush entregou aparece no passo seguinte do parser; por isso
todo mundo que espera algo no buffer usa laco com intervalo, nunca uma leitura unica.

### Fatias 4 e 5: paleta, modais e o que o contraste revelou

- **A paleta (`paleta.js`, Ctrl+K) nao tem logica propria**: todo item chama uma funcao que ja
  existia e ja tinha teste. Se um comando precisar de codigo novo, ele nao pertence a paleta —
  pertence ao modulo dono do assunto. A busca **ignora acento** (`normalize('NFD')`), porque desde a
  fatia 2 a tela e acentuada e ninguem digita acento em caixa de busca.
- **Um registro so de overlays** (`OrqOverlays` em `casca.js`): o Esc fecha **o topo da pilha** e
  para ali. Antes cada overlay tinha o proprio `keydown`, e com a paleta aberta por cima da ajuda um
  Esc fechava as duas.
- **Faixa de portas por projeto**, resolvida no PROCESSO PRINCIPAL (`projetos.faixaDe`), nao na
  janela: assim painel de projeto, de worktree e avulso pegam a faixa certa sem cada chamador ter de
  lembrar de passar. `emUso()` continua global, entao faixas sobrepostas por engano ainda nao
  entregam a mesma porta duas vezes.
- **`projetos:adicionar` devolve `{ erro }` em vez de estourar.** Quem chama e o modal, onde o
  caminho e digitado: pasta errada e erro de USO e tem de virar mensagem na tela.
- **Menus na barra de titulo ficaram de fora**, por decisao. Tudo que ofereceriam ja esta a um
  clique ou a uma tecla, e a paleta alcanca o resto; menu que duplica o que ja existe e so mais um
  lugar para procurar.

### Contraste AA e calculado, nao olhado

`npm run teste:ui` le os tokens do app rodando e computa a razao WCAG dos pares que carregam texto,
nos dois temas. **Os valores do doc 02 reprovavam, e nao por pouco** — medido, nao suposto:

| par | doc 02 | corrigido |
|---|---|---|
| `--fg3` sobre `--bg1` (escuro) | 3,90 | **5,16** (`#7d8690`) |
| `--fg3` sobre `--bg1` (claro) | 3,41 | **5,46** (`#636a74`) |
| `--acc` como texto (claro) | 3,48 | **5,29** (`#0b7b52`) |
| `--warn` como texto (claro) | 3,85 | **5,25** (`#995f16`) |
| branco sobre `--acc` (claro) | 3,48 | **5,29** |

O ultimo e o mais grave: era o texto do **botao primario** do app. `--fg3` carrega metadado de 10px,
texto pequeno, onde AA nao da desconto. Ao mexer em qualquer token de cor, rode o teste — ele falha
com a lista de pares e as razoes.

### Texto: acento so no que o usuario le

Textos de tela sao acentuados (`sessões`, `Esperando você`, `esperando há 12min`). Codigo, nomes de
arquivo, identificadores, ids de secao da ajuda e comentarios continuam sem acento. As fontes
vendorizadas trazem o subset latin-ext.

Ao mexer em texto, cuidado com teste que casa string: os padroes de `testes/ajuda.js` toleram as duas
grafias de proposito (`n[aã]o funciona`), senao uma revisao de redacao derruba a suite sem nada estar
errado.

### O escopo global compartilhado tem teste agora

A armadilha dos scripts classicos deixou de ser so um aviso. `testes/ui.js` LE A FONTE de
`src/janela/*.js` e falha se o mesmo nome de topo for declarado em dois arquivos.

Ela ja tinha cobrado duas vezes: `remover` (fila/lateral, que so funcionava porque `window.OrqFila`
captura a referencia antes de `lateral.js` ser avaliado) e `projetoDe` (lateral/projetos, que quebrou
a ordenacao por projeto — a de `projetos.js` vencia e recebia um card onde esperava um caminho).
Declaracao de funcao nao estoura como `const`: a ultima vence **em silencio**.

### A ordem da compressao esta nos `flex-shrink`

O doc 03 manda a compressao ser absorvida por rotulo de status -> pill do projeto -> nome. Isso
**nao** e media query: o flexbox distribui o deficit em uma passada so, proporcional a
`flex-shrink x tamanho base`. Por isso os pesos sao **100000 / 20000 / 1** e nao 3 / 2 / 1 — com
numeros proximos o nome ainda perdia 4px em 924px enquanto a pill tinha espaco de sobra para ceder.

**A escala ja foi 1000 / 200 / 1 e subiu 100x por SUBPIXEL.** Com o chip de branch (10.3) o deficit
tipico chegou a ~90px, e a fatia do nome virou uma fracao de pixel -- que basta: `text-overflow` poe
reticencias com qualquer transbordo, e saia `auth-refre…` com o texto inteiro cabendo. Baixar o peso
do NOME para menos de 1 em vez disso foi tentado e e errado: com soma de pesos < 1 o flexbox so
distribui essa fracao do deficit, e um nome absurdo estoura o cabecalho levando o fechar junto (o
`teste:ui` pegou). Issue 5000, chip de branch 500.

Para o painel muito estreito (densidade 3 em 924px da painéis de **200px**) nenhum peso resolve: nao
cabem nome e tres chips. Ali entra `container-type: inline-size` no `.painel` e `@container` que
esconde, por prioridade, a pill e o chip de ligar, depois a porta. Nome e fechar nunca saem: um
identifica o painel, o outro e a saida.

## O nome da sessao e o nome do branch

O campo do topo nao tem prefixo, e a dica ao lado mostra **o nome real** do worktree e do branch
antes de voce clicar.

O `feat/` que ficava ali veio do prototipo e **nunca chegou a branch nenhum**: quem nomeia e o
`claude -w`, que sempre monta `worktree-<nome>`. Medido: a flag aceita `[name]` e mais nada, sem
opcao de dizer o branch. A tela prometia `feat/auth-refresh` e o git recebia `worktree-auth-refresh`.

Dar o nome exato exigiria o app criar o worktree (`git worktree add -b`) em vez do CLI — e isso
custaria as duas coisas que o `-w` faz junto: a **trava com o PID** no lock (de onde sai o "aberto
agora" da lateral) e a copia do `.worktreeinclude`. Nao vale; mostrar a verdade vale.

O `slugFeature` continua limpando o nome: ele ainda vai para uma linha de comando de shell e para um
ref do git.

## Enviar um prompt para varias sessoes

`src/janela/enviar-varias.js`. Reusa `OrqLigacoes.enviarLinha`, que ja sabe que a TUI do Claude
precisa do Enter separado do texto.

- **Envio SEQUENCIAL, com respiro entre sessoes**, nunca `Promise.all`: cinco TUIs recebendo Enter no
  mesmo milissegundo e a rajada que a fila da Fase 6 existe para evitar.
- **A contagem aparece antes de enviar.** Cinco sessoes e cinco vezes o custo em tokens e cinco
  execucoes paralelas, e **a fila da Fase 6 nao cobre isso** — ela controla a partida do painel, nao
  o que voce digita depois.
- **Sessao em `rodando` vem marcada.** O texto entra na fila do stdin e atrapalha o que ela esta
  fazendo. Nao e proibido; so nao acontece sem voce ver.
- Dormindo e encerrada ficam de fora: nao ha para onde escrever.

## O botao Revisao do cabecalho

`Painel.colarRevisao()` em `painel.js`. Cola na caixa do Claude o pedido de revisar, commitar e dar
push — **sem Enter**, pelo `term.paste()` (bracketed paste, o mesmo do Ctrl+Shift+V).

- **Dupla e `ligacoes` nao vazias**, sem campo novo: e assim que o `dupla.js` abre o painel, e
  `ligacoes` ja passa pelas quatro listas brancas. Painel ligado a mao pelo "ligar" tambem recebe o
  plural ("nas respectivas branchs") — e ele de fato enxerga outro repo.
- O texto e o `title` sao atualizados em `mostrarLigacoes()`, que ja roda no nascimento e a cada
  ligar/desligar. Escondido em `tipoPainel: 'terminal'`.
- **Recusa em `esperando`**, pela mesma razao do `ligacoes.js`: o texto cairia no seletor de
  permissao. Dormindo/encerrada vira toast.
- **Sai cedo no `@container` (340px)**, antes de todos os outros degraus: com 58px fixos, na
  densidade 2 em 924px ele cortava o nome — foi o `teste:ui` que pegou.

## Comentar o diff para o agente (Fase 10.1)

`src/janela/diff.js`. Clicar numa linha do diff (Shift+clique estende o intervalo) abre uma caixa;
os comentarios se acumulam num **rascunho por worktree**, e "Colar no agente" monta um prompt so
(`Revise estes pontos:` + arquivo:linha, trecho citado com `> `, comentario) e cola **sem Enter**.

- **`separar()` numera as linhas** (`numeradas`, lendo `@@ -a,b +c,d @@`): contexto anda os dois
  lados, `+` so o novo, `-` so o antigo, meta e cabecalho de hunk ficam sem numero e nao sao
  clicaveis. A referencia usa o lado NOVO; um intervalo so de linhas removidas cai no antigo e o
  prompt diz "(linha removida; numeracao antiga)".
- **O trecho e copiado na hora de comentar** (ate 12 linhas, depois `…`), e nao so o numero: o diff
  envelhece entre comentar e colar, e e o trecho que deixa o Claude se achar com a linha deslocada.
  As notas sao redesenhadas so no arquivo aberto, casando por numero; se a linha sumiu, a nota vai
  para o topo em vez de desaparecer.
- **A trava que torna o caminho seguro e o bracketed paste.** `Painel.colarTexto()` (extraido do
  `colarRevisao`, que passou a usa-lo) recusa texto MULTILINHA quando
  `term.modes.bracketedPasteMode !== true` ou em painel de terminal: sem esse modo o `term.paste`
  entrega cada quebra como `\r`, e num shell (o Claude saiu, o painel voltou ao `cmd.exe`) cada
  linha seria EXECUTADA — um `> trecho` do prompt viraria redirecionamento e criaria arquivo. A TUI
  do Claude liga o modo sozinha. Texto de uma linha (o pedido de revisao) nao passa pela trava, e e
  por isso que o `teste:revisao` continua colando num `cmd.exe`.
- **Achar a sessao nao e so `painelEm`**: o painel aberto por `claude -w` nasce com o cwd na RAIZ, e
  e a sessao que migra. `painelDaWorktree` tenta `painelEm(caminho)` e, depois, painel com cwd na
  raiz e `feature === <nome da pasta>` — a convencao do `-w`, onde o slug e as duas coisas.
- **Sem painel**, abre um pelo `OrqProjetos.retomar` com `claude -c` + `--prefill-b64` (sonda do CLI
  e `prefillCabe`, como no `abrir-externo.js`); sem a flag ou sem caber na linha, abre igual e copia
  o prompt para a area de transferencia. Painel dormindo vira toast: despertar com prefill exigiria
  mexer no `despertar()`.
- **O Esc dos overlays e tratado em captura na `window`** (`casca.js`), antes de qualquer ouvinte da
  textarea. Por isso a distincao mora no callback que o `diff.js` registra no `OrqOverlays`: com a
  caixa aberta, Esc cancela o comentario e o overlay fica.
- **O rascunho nao persiste**, e o main sabe do total (`diff:rascunho`, enviado a cada mudanca e
  zerado quando a janela carrega): o dialogo de fechar passou a perguntar tambem quando so ha
  comentario nao colado.
- `npm run teste:diff-comentar`: o painel que recebe a colagem roda um `node` que so consome a
  entrada, e o teste liga o bracketed paste escrevendo `\x1b[?2004h` no xterm. O caminho "sem
  painel" troca o `COMANDO_RETOMAR` por `echo claude -c` e decodifica o base64 do buffer.

## Scripts do projeto (Fase 10.2)

Tres comandos opcionais por projeto, de uma linha, em `projetos.json` (`scripts: { setup, run,
arquivar }`), editados no modal `scripts-projeto.js` (botao **scripts…** no card expandido, ou pela
paleta). **So por maquina, de proposito**: um arquivo no repositorio faria um clone executar comando
ao abrir uma worktree. A confianca por hash ficou para depois.

- **`normalizarScripts` recusa quebra de linha e texto acima de 1000 caracteres** -- o comando e
  digitado numa linha de shell, e no `cmd.exe` um `\n` viraria Enter no meio. Na LEITURA o campo
  torto e descartado calado (o arquivo e do usuario); na GRAVACAO o erro volta para o modal.
- **`ORQ_RAIZ` e `ORQ_WORKTREE` sao injetados pelo main em todo painel** (`envDoProjeto`, ao lado do
  `portas.comoEnv`), pelo mesmo motivo da faixa de portas: ninguem precisa lembrar de passar.

### `setup`: a linha, e o que nao pode entrar nela

`comSetup` poe o setup logo depois do `cls &&`, com separador **incondicional**
(`OrqShell.depois()`: `&` no cmd, `;` no sh): `cls && npm ci & claude --name x`. Nos dois shells
esse separador tem a menor precedencia, entao e `(cls && setup) & claude`. Com `&&`, setup que falha
cortaria o Claude e o painel ficaria `rodando` num shell parado -- bolinha verde para sempre.

- **Entra por ULTIMO**, depois do `comAddDir` e do `comPrefill`: os dois trocam o primeiro
  `\bclaude\b`, e um setup como `node scripts/claude.js` seria o alvo.
- **Sem parenteses em volta**: um `)` dentro do proprio setup fecharia o grupo no `cmd`.
- **O teto e da linha final**: `comPrefill(..., { setup })` desconta o setup do `MAX_LINHA`, e se
  nem o setup cabe ele e largado com toast -- perder o setup e melhor que o `cmd` descartar a linha.
- **`setupInicial` NAO persiste**, como o `promptInicial`: o `despertar()` repete o
  `comandoInicial`, e reinstalar dependencias a cada retomada seria errado.
- **So roda com `criada === true`** do `worktrees.criar`. Reabrir o mesmo nome reaproveita a pasta
  e nao reinstala.
- **Projeto com setup troca o `claude -w` pelo app criando a worktree** (`abrirEmWorktreeNova` no
  `projetos.js`): com o `-w` a worktree nasce dentro do CLI, depois que a linha ja foi digitada, e
  nao ha "antes do claude" onde o setup caiba. Sem `branch`, o `criar` usa `worktree-<slug>`, o
  mesmo nome do `-w`, entao a dica do campo continua verdadeira. Perde-se a trava com PID, como ja
  na dupla e no Flow. **Projeto sem setup segue com `-w`, byte a byte.** O `montarComando` ali e
  chamado pelo namespace, para o teste conseguir troca-lo por `echo`.
- **Na dupla roda so o setup do anfitriao.** O do outro lado na mesma linha herdaria o
  `ORQ_RAIZ`/`ORQ_WORKTREE` daqui -- um setup que copia o `.env` da raiz copiaria do repositorio
  errado. O outro lado vira toast.

### `run`: o bloco de portas e o MESMO

`portas.reservar(id, faixa, { herdarDe })` grava o mesmo array da sessao. **Sem contador**: o
`emUso()` ja varre todos os valores, entao o bloco fica ocupado enquanto qualquer um dos dois viver.
A heranca e resolvida **pela pasta** a cada abertura (`portasDeQuem` no `grade.js`: painel de
terminal herda de um painel de sessao vivo no mesmo cwd), nunca guardada -- id de painel muda a
cada vez que o app abre. Efeito colateral desejado: o "Abrir terminal" na pasta de uma sessao
tambem enxerga a porta dela.

O botao ▶ (`.painel-run`) sai no mesmo degrau de 340px do Revisao, e um segundo clique **foca** o
run que ja existe: dois dev servers no mesmo bloco e o `EADDRINUSE` que as faixas evitam.

### `arquivar`: o prazo e nosso, e mata a ARVORE

`worktrees.arquivar(..., { script })` roda o script depois dos portoes e antes de qualquer coisa
ser apagada; falha ou estouro de 60s vira `{ motivo: 'script' }` com a ultima linha que ele disse.
Os dois dialogos dizem o comando antes de rodar.

**O `timeout` do `exec` NAO serve**: ele mata so o shell, e o processo que o script lancou fica
vivo com o `cwd` dentro da worktree -- no Windows isso trava a pasta, e o arquivar seguinte morria
com `Permission denied`. Foi o `teste:worktrees` que pegou. O relogio e proprio e derruba a arvore
(`taskkill /T` no Windows, grupo de processos no macOS) antes de responder.

`npm run teste:scripts`: metade em Node puro (normalizacao e heranca de portas), metade pelo CDP num
repositorio descartavel, com o `montarComando` trocado por `echo claude`. O setup do teste falha no
meio de proposito, e as marcas de saida sao montadas pelo shell (`SETUP%ORQ_PORTA:~0,0%-OK`) para
nao casarem com o eco da propria linha digitada. **A medir, numa sessao real**: se a saida do setup
atrapalha o primeiro desenho da TUI do Claude.

## Branch, PR e CI no painel (Fase 10.3)

Um chip no cabecalho (`.painel-branch`, logo depois da issue) diz o estado da branch da sessao --
`3 à frente · push`, `PR #12 · CI ✓`, `PR #12 · CI ✗ 2` -- e a lateral ganhou **"Pronto para
revisar"**: sessao em `terminou` com commits na branch que ainda nao foram integrados.

Quem le e o main: `worktrees.estadoBranch` (local, so `gitLento`), `github.js` (API REST) e
`branches.js` (quem consulta, quando, e o push `branch:estado`). A janela so desenha
(`src/janela/branch.js`, `OrqBranch`).

- **Nenhum relogio.** Os gatilhos sao o `Stop` da sessao (o `aoEvento` do `eventos.iniciar`, que
  existia sem uso), a janela voltando (piso de 2min), o painel nascendo (so a parte LOCAL: seis
  painéis restaurados nao podem virar doze consultas ao GitHub) e o "Atualizar"/push do menu. O
  `teste:fase2` seguiu em 1,2%.
- **A pasta e a da SESSAO** (`cwdSessao` do `estado.js`), nao a do painel: o `claude -w` nasce na raiz
  e migra para a worktree, e os hooks ja contam para onde.
- **`base` e o branch do checkout principal**, lido pelo `--git-common-dir` -- a mesma regra do
  `baseBranch` do `listar()`. `semPush` sem upstream e igual a `frente`.
- **O GitHub so e consultado com upstream** (branch que nunca subiu nao tem PR nem CI), com piso de
  60s por pasta. `repoGithub` le o HOST da URL do remoto -- o `normalizarRepo` nao serve, ele descarta
  o host e um GitLab com o mesmo `owner/repo` viraria consulta sobre outro projeto.

### A credencial e a do git da maquina, e morre na chamada

`github.credencial()` roda `git credential fill` com `GCM_INTERACTIVE=never`,
`GIT_TERMINAL_PROMPT=0` e `GIT_ASKPASS=''`. **Medido aqui** (`npm run teste:github-real`, git 2.55):
com login guardado responde em ~0,3s, sem janela; sem credencial para o host, falha em ~0,4s com
"terminal prompts disabled". Nada a colar, nada guardado -- a regra do token do medidor de uso:
nao vai para arquivo, janela nem log, e o `teste:branch` confere com `fetch` falso que ele nao
aparece no retorno nem no erro. **401 com token tenta uma vez sem**: repositorio publico responde a
60 consultas/hora. 404/403 viram `acesso: false` e o chip fica so no local. Erro nunca vira dialogo.

### Push e PR, e o que fica de fora

- **Push**: sempre com dialogo dizendo branch, remoto e quantos commits; **nunca `--force`**, e a
  recusa de branch divergida vira uma linha. Sem upstream vai `push -u` para o `origin`, ou o unico
  remoto -- com varios e nenhum `origin` **recusa** em vez de adivinhar.
- **PR**: o aberto, se houver; senao a pagina `compare/<base>...<branch>?expand=1` do proprio GitHub,
  que dispensa token. A `/` do branch fica literal (`feature%2FX` o GitHub nao acha). Sai pelo
  `shell.openExternal` do main, so https.
- **Commit fica com o agente** (decisao): o botao Revisao ja pede isso, e um commit por clique
  duplicaria o que a sessao faz.
- **CI vermelho NAO e `esperando`**, e "pronto para revisar" fica fora da `filaAtencao()` e do
  Ctrl+Enter, sem a cor de atencao: o amarelo continua querendo dizer uma coisa so.
- O chip e **rotulo, nunca portao** -- quem decide arquivar continua perguntando ao git na hora. Push
  e PR releem o estado no clique, e nao confiam no que o chip mostrava.

O chip encolhe com peso **500** (abaixo da issue) e sai no `@container` de **280px**, entre o
Revisao/▶ (340) e a pill (260). O menu reusa o `.menu-ctx` do `copiar.js`. O `--danger` do CI com
falha entrou na conta AA do `teste:ui`.

`npm run teste:branch`: metade em Node puro (remoto **bare** local para push e divergencia, `fetch`
falso para PR/CI), metade pelo CDP com o `Stop` falso pelo HTTP com `X-Orq-Id`.

## A saida dos painéis sobrevive ao reinicio (Fase 10.5)

`src/main/telas.js` + `Painel.retratoTela`/`mostrarTelaAnterior` + `grade.salvarTelas`. Ao fechar o
app, as ultimas **500 linhas** de cada painel, **com cores**, vao para `~/.orquestrador/telas/`; o
painel restaurado volta dormindo e mostra esse texto com um separador "— sessao anterior · salva
em … —". **Reve uma decisao da Fase 7**, que nao guardava saida nenhuma -- o que ela recusou com
razao (processo vivo com o app fechado) continua recusado.

- **`@xterm/addon-serialize@0.13.0`, pinado sem `^`.** Saiu no MESMO DIA (05/04/2024) do
  `@xterm/xterm@5.5.0` e do `addon-webgl@0.18.0`; a `0.14.0` saiu junto do xterm 6.0.0 e e a mesma
  armadilha do webgl 0.19. E opcional no `painel.js`: sem ele o painel funciona e so nao guarda.
- **`excludeModes: true` nao e detalhe.** Por padrao o serializador grava os MODOS do terminal, e
  restaurar ligaria o bracketed paste num painel dormindo -- exatamente a trava que decide se e
  seguro colar texto multilinha (`colarTexto`, 10.1). Mouse tracking iria junto. O teste cobra.
- **Os bytes pendentes entram crus no fim.** Painel fora da vista (6.1) ou com selecao segurando a
  saida tem bytes que ainda nao estao no buffer; descarregar e ler depois nao da, porque o
  `term.write` e assincrono e o `beforeunload` nao espera.
- **`sendSync`, o primeiro do app** (`telas:salvar`), no `beforeunload` e antes do arranjo: so a
  resposta sincrona garante que o main recebeu antes de a janela morrer. **Medido: 8 painéis cheios
  em ~35ms**, o main gravando em ~12ms.
- **A poda e a propria lista do fechamento**: o main grava o arranjo inteiro e apaga o resto, entao
  painel fechado, worktree arquivada e layout trocado somem ali. `podar()` no arranque (30 dias, e
  `.tmp` orfao) e a rede para quando o app caiu. Fechar o painel apaga na hora (`aoFechar`).
- **Privacidade**: teto de 256 KB por arquivo (cortado no INICIO e numa quebra de linha, nunca no
  meio de um escape), nome do arquivo e hash de pasta + feature, e a preferencia
  `telas: 'guardar' | 'nao-guardar'` no `ui.json` -- desligar pela paleta **apaga a pasta na hora**,
  e quem decide gravar e o main (`preferencias.telasLigadas`), nao a janela.
- **O separador vai abaixo do ultimo conteudo, e nao onde o cursor ficou**: o serializador devolve o
  cursor ao lugar, e na TUI do Claude isso e a caixa de entrada, no meio da tela.
- O cartao de retomar vira **rodape** (`.painel-dormindo.com-tela`) quando ha saida: cobrir o
  terminal seria restaurar o texto e esconde-lo.

### Retomar sem perder o que foi restaurado

Duas coisas apagariam a saida restaurada no `despertar()`, e as duas foram medidas pelo teste:

1. o `cls &&` do comando salvo -- e por isso ele e **tirado** quando o painel tem tela;
2. **o proprio ConPTY, ao conectar, limpa a area VISIVEL** (nao o scrollback): o fim da saida e o
   separador sumiam, e num painel com pouco texto sumia tudo. A saida e uma tela inteira de quebras
   escrita antes de abrir o PTY, que empurra o restaurado para o scrollback.

O resultado: o Claude desenha na area vazia e a sessao anterior fica logo acima, a uma rolagem.
**A medir numa sessao real**: se a TUI do `claude -c` limpa o scrollback ao subir.

`npm run teste:telas`: metade em Node puro, metade pelo CDP com **reload de verdade da janela**
(`Page.reload`) -- o unico jeito de exercitar o `beforeunload` e o `sendSync`. Antes do reload os
PTYs sao fechados no main sem destruir os painéis, que apagaria as telas.

## A inbox do Flow (Fase 10.4)

`src/main/flow.js` (Node puro) + `src/main/flow-credencial.js` + `src/janela/inbox.js`. "Minhas
issues" (botao no rodape da lateral, ou pela paleta) lista as issues abertas atribuidas a voce no
Pronix Flow e abre a sessao **sem passar pelo navegador**. Ate aqui o contrato era de mao unica: o
Flow empurrava pelo `/abrir`.

### O contrato, e o lado do Flow que foi feito para isto

`GET <origem>/api/orquestrador/issues` com `Authorization: Bearer pfx_…`, branch
`feature/orquestrador-inbox` do pronix-flow (item 30 do CLAUDE.md de la). O token e **pessoal**,
criado em Configuracoes -> Tokens de API no Flow, e so le (as issues de quem o criou e, desde o
TECH-3802, todas as do ciclo atual dos times do workspace): o guard dele vale
so naquela rota, e o `JwtAuthGuard` global de la nao foi tocado. O Flow guarda so o sha256. A
resposta traz `repo`, `branch`, `issue`, `title`, `url` e `description` com **os mesmos nomes do
payload do `/abrir`** -- e isso que permite o resto desta secao.

### Abrir e o caminho do `/abrir`, chamado por dentro

`flow:abrir` recebe **so o ID**. O main procura a issue na ultima lista que ELE leu do Flow (em
memoria, nunca no disco) e chama `externo.atender(flow.paraPedido(issue), { canal: 'inbox' })`. Slug,
branch literal, worktree, `--prefill-b64`, a deduplicacao por `repo|branch` e o veredito do
`abrir-externo.js` sao os de sempre, sem copia. O renderer nunca monta o pedido: tudo que chega ao
`atender` veio do Flow, como pelo HTTP.

- **O interruptor `externo` NAO barra o canal `inbox`.** Ele existe contra o que vem DE FORA
  (deeplink e HTTP); desliga-lo nao pode quebrar um botao da tela. O `teste:inbox-ui` abre com ele
  desligado de proposito.
- **A descricao e cortada em 4000 com marca** (`cortarDescricao`), o mesmo teto do "Abrir no Claude"
  do navegador. Pelo Flow o corte acontece la; pela inbox ela chega inteira, e o `montarPrompt`
  **recusaria** acima de 5000 -- uma issue longa nunca abriria.
- **Em que projeto abre e o MESMO `pedido.resolver`** (`flow.anotar`), rodado para cada linha. Sem a
  releitura forcada de remotes do `resolverProjeto`: aquilo e um `git config` por projeto, aceitavel
  para um pedido e caro para cada linha de uma lista. A tela nunca promete um projeto que o clique
  nao abriria. Ambiguo (dois clones do mesmo repo) fica sem botao -- a inbox nao tem como escolher.

### O token

- **Cifrado pelo `safeStorage`** em `~/.orquestrador/flow.json` (DPAPI no Windows, Chaveiro no
  macOS). Sem cifra disponivel o app **recusa guardar**, em vez de cair para texto puro calado.
- **Conectar testa antes de guardar**: token que o Flow recusa nunca chega ao disco, e o motivo
  aparece no formulario.
- **Nunca volta para a janela**: o campo e limpo antes do `await`, e nenhum IPC o devolve
  (`flow:situacao` diz se ha um, e de onde). Decifrado a cada consulta, e morre ali -- a regra do
  medidor de uso. O teste confere arquivo, DOM e retornos.
- **So https, e http SO no loopback** (`normalizarBase`): o token viaja no cabecalho. O caminho colado
  e descartado. O padrao e o `ORIGEM_FLOW` das preferencias -- a mesma constante da allowlist.
- 401 leva de volta ao formulario dizendo que o token pode ter sido revogado; 404 e "este Flow ainda
  nao tem a inbox". Erro nunca vira dialogo.

### Sem relogio

Busca ao abrir a tela, no "Atualizar", e no `focus` da janela **com a inbox aberta**, com piso de
60s. `flow:issues` e coalescida no main. Nenhum relogio novo -- o orcamento de CPU parado continua
intacto. O botao mora no rodape da LATERAL, e nao na `#barra`: la ele cobraria altura de todo painel.

`npm run teste:inbox` (Node puro, `fetch` falso, inclusive provando que nenhum erro carrega o token)
e `npm run teste:inbox-ui` (um Flow falso em `127.0.0.1`, conectar com token errado e certo, filtros,
abrir ate o `--prefill-b64` no buffer, abrir de novo sem segundo painel, token revogado).

## O que o spike do 10.6 mediu

`npm run spike:orquestracao` (`testes/spike-orquestracao.js`), contra o CLI **2.1.312**, numa pasta
descartavel com um servidor falso no lugar das rotas `/orq/*`. Consome tokens (~US$ 1,5 a rodada
inteira). `spawn` assincrono de proposito: com `spawnSync` o servidor falso, que roda no mesmo
processo, nunca responderia o `curl`. Resultado cru em `%TEMP%\orq-spike-orquestracao\resultado.json`.

**A. Long-poll pela ferramenta Bash.** No binario: `var a=120000,s=600000` -- padrao de **120s**,
teto de **600s** quando o modelo pede `timeout`. Vivo: 20s passa sem nada; com 150s o modelo **subiu
o `timeout` para 200s sozinho, nas duas corridas** (com e sem aviso), e o `curl` chegou ao fim. Ele
deduziu do `?s=150` na URL -- no `/orq/esperar` real nao havera numero assim para ler. **Decisao: o
`esperar` segura no maximo 90s e a skill chama em laco.** Nao depende de o modelo acertar o `timeout`.

**B. A skill basta, sem executavel `orq`.** Duas rodadas de "divida em tres e despache": nas duas,
**3 `criar` com corpo valido e `content-type: application/json`, 3 `esperar`, 3 `diff`, zero rota
inventada**, zero long-poll cortado; 50-70s e US$ 0,27-0,36 por rodada. A skill de escopo de
PROJETO (`<pasta>/.claude/skills/`) e achada e usada (`Skill` aparece nas duas). Bonus que importa:
nas duas o modelo **desconfiou** do diff falso (tres resumos identicos `+42 -3`) e disse isso em vez
de relatar sucesso -- o `/orq/diff` real tem de ser o diff de verdade da worktree, nunca um resumo.

**C. Agent teams nativas: nao substituem o 10.6.** O portao no binario nao tem teste de plataforma
(`$o(){if(!env.CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS&&!argv("--agent-teams"))return!1;
if(!E("tengu_amber_flint",!0))...}`), e sem tmux/iTerm2 o backend cai para teammate em processo.
Mas, MEDIDO no `-p`: **com a env ligada a sessao tem exatamente as mesmas 84 ferramentas** que sem
ela -- nenhuma `TeamCreate`/`Teammate*`. Pedida uma equipe, o modelo usou `Agent` com `name` e
`run_in_background` (subagentes nomeados, enderecaveis por `SendMessage`), e os arquivos foram
escritos pelos delegados. Isso ja existe sem flag nenhuma e roda **dentro de uma sessao so**: sem
painel, sem worktree, sem hook por worker, sem fila -- exatamente o que o 10.6 entrega e o app sabe
mostrar. Nao medido: se a TUI interativa expoe as teams (o rollout `tengu_amber_flint` e do servidor).

**D. A partida do worker, interativa num PTY** (`spike:orquestracao D`; o `-p` pula o dialogo de
confianca e nao serviria). Tres achados, e o segundo e o que torna o Enter automatico seguro:

- **A worktree de um projeto confiado HERDA a confianca**: nenhum dialogo.
- **Numa pasta NAO confiada o `sessions/<pid>.json` so aparece DEPOIS de o dialogo ser aceito.** Logo,
  "registro `idle` com o nosso `name`" ja implica ter passado da confianca, e o Enter nunca cai nele.
  E cairia mal: **o padrao do dialogo e "No, exit"**, e um Enter ali FECHA a sessao (medido, foi o
  que derrubou a primeira tentativa do spike).
- O registro aparece `idle` **~1,1s** depois de subir, ja com o prefill na caixa; um `\r` 300ms
  depois **envia** (busy em ~200ms, resposta certa). O `--deep-link-origin` poe na caixa
  "Prompt from an external link · review before pressing Enter" -- aviso do CLI, e o Enter o
  atravessa.

## O bloco de notas: o primeiro painel sem terminal

`src/main/notas.js` (Node puro) + `src/janela/notas.js` (IIFE) + `tipoPainel: 'notas'`. Um painel na
grade, com abas, Ctrl+F e "▸ sessao" (cola a selecao ou a aba inteira numa sessao pelo `colarTexto`,
**sem Enter**). Pedido como "um Sublime dentro do orquestrador, e ao fechar NAO perdemos o que esta
escrito" -- e essa ultima frase decide o desenho inteiro.

### O texto mora no main, e o painel e so uma vista

`~/.orquestrador/notas.json`, UM bloco para o app inteiro: fechar o painel pelo × so fecha a vista, e
abrir de novo (botao no rodape da lateral, ou a paleta) foca o que ja existe em vez de duplicar.
Tres caminhos de gravacao, e cada um cobre o buraco do outro: debounce de 400ms a cada tecla, o
`destruir()` do painel gravando o que falta, e `notas:salvarAgora` por **`sendSync` no
`beforeunload`** -- o molde do `telas:salvar`. O `teste:notas-ui` prova o terceiro digitando e
recarregando a janela **antes** do debounce.

**Nunca perder texto** pediu tres cuidados que os outros arquivos de estado nao tem:

- **Arquivo ilegivel e POSTO DE LADO** (`notas.json.ilegivel-<data>`), e nao so ignorado como faz o
  `lerJson`: com o padrao vazio na mao, a primeira gravacao da janela trocaria o texto da pessoa por
  uma aba vazia, para sempre.
- **`.bak` no arranque, so do arquivo BOM**: um estragado nao pode levar o backup junto.
- **Acima do teto a gravacao e RECUSADA inteira** (50 abas, 1 MB por aba, 5 MB no total), e nunca
  cortada: o que ja esta no disco fica. O total existe por causa do debounce, que regravaria dezenas
  de MB a cada pausa. Sem carregar do disco, a textarea fica **desabilitada**: escrever sobre um
  estado que nao foi lido seria o mesmo apagao por outro caminho.

### Um `Painel` sem xterm, e quem precisou aprender a ignora-lo

O construtor decide pelo `tipoPainel` (`ehNotas`) e monta o frame de sempre -- cabecalho, alca,
mapa, densidade -- com `OrqNotas.montar` no lugar do `_montarTerminal`. **Fora do `ordemDeUso`**
(nao disputa vaga de WebGL), sem PTY, sem card na lateral e sem dormir: volta VIVO do `sessao.json`,
porque nao ha processo para religar. `focar`, `ajustar`, `agendarAjuste`, `marcarFim` e `destruir`
sabem que nao ha terminal. O `cwd` e a pasta de dados do app, que e o que passa no filtro
`p && p.cwd` do `sessao.js`.

- **`tipoPainel` ganhou um terceiro valor**, e as listas brancas que convertiam tudo em `'sessao'`
  foram as de sempre: `sessao.js` (carregar e salvar), `layouts.js`, `grade.js`.
- **Sem card na lateral, ele ficava sem `style.order`**, que no CSS e 0 -- na frente de todos.
  `ordenarGrade` o poe no fim.
- **`painelEm` o pula**, senao ligar, diff, arquivar e o Flow poderiam achar "o painel desta pasta"
  no bloco de notas. O "enviar para varias" tambem o pula, e soltar arquivo nele escreve o caminho
  no texto.
- **Ctrl+Enter da lateral nao dispara com o foco no bloco** (ela nao tinha guarda nenhuma de
  textarea). As teclas 1-4 ja tinham. Ctrl+F nao existia em lugar nenhum do app.
- **Tab e o `insertText` usam `execCommand('insertText')`**, e nao o `value`: e o que mantem o
  Ctrl+Z. Renomear aba e inline, porque **o Electron nao implementa o `prompt()`** da janela.
- **A textarea quebra na largura do painel** (`pre-wrap` + `overflow-wrap: anywhere`). Nasceu
  `wrap="off"`, como no Sublime, e texto corrido virava uma linha infinita com rolagem horizontal --
  foi pedido o contrario. A quebra e so visual: nenhum `\n` entra no texto.

### O editor formatado (WYSIWYG), e o que ele trocou

Pedido: negrito, italico, sublinhado "etc" no bloco. A textarea virou um **`contenteditable`** com
uma barra (negrito, italico, sublinhado, tachado, codigo, titulo `h3`, listas, limpar), toda por
`execCommand` -- que mantem o Ctrl+Z nativo, como o `insertText` ja mantinha.

- **Cada aba guarda `html` E `texto`.** O `texto` (puro, derivado do editor por `percorrer()`)
  continua sendo a fonte do titulo, da busca e da compatibilidade: uma versao antiga do app lendo o
  arquivo segue vendo o conteudo. Aba sem `html` (de antes do editor) e montada do `texto` na hora,
  sem migracao no disco. Os tetos passaram a contar os dois, e dobraram (**2 MB por aba, 10 MB no
  total**), ainda recusando inteiro, nunca cortando.
- **HTML do disco nunca vira DOM sem o `limparHtml`**: lista branca de tags (`b i u s code ul ol li
  h3 div br`), **nenhum atributo**, num `<template>` inerte (o `onerror` de uma `<img>` la dentro nao
  roda). O main NAO sanitiza: e so um texto para ele, e quem sabe o que o editor aceita e a janela.
  O `teste:notas-ui` grava `<img onerror>`, `<script>` e `onclick` no arquivo e confere o DOM limpo.
- **Colar e soltar texto entram como texto puro.** Formatacao de pagina ou do Word traria fonte e
  cor de fora; imagem colada no bloco e ignorada.
- **Para a sessao vai Markdown** (`paraMarkdown`, o mesmo `percorrer` com as marcas ligadas):
  `**negrito**`, `_italico_`, `~~tachado~~`, `` `codigo` ``, `- `/`1. `, `### `. Sublinhado nao tem
  Markdown e vai como texto.
- **`percorrer()` e o coracao**: produz o texto linha a linha com a regra de bloco do Chromium, e um
  mapa `segs` (no de texto -> posicao). O `<br>` que e o ULTIMO conteudo de um bloco e marcador
  ("esta linha existe"), nao quebra -- sem essa regra `<div>a</div><div><br></div>` virava `a\n\n`.
  Cursor por aba e busca sao posicoes NESSE texto, convertidas de volta para o DOM pelo mapa: o DOM
  da aba e reconstruido ao voltar, e um `Range` velho apontaria para nos mortos.
- **A busca realca pela Custom Highlight API** (`::highlight(notas-achado)`), e nao selecionando:
  selecionar no editor com o foco no campo de busca levava o foco embora, e o Enter seguinte
  escrevia no texto. Esc fecha e SELECIONA o achado atual. O `.notas-espelho` saiu: quem diz onde
  o achado esta e o `getBoundingClientRect` do `Range`.
- **O modelo so e lido do editor no debounce** (`sincronizar`, tambem na troca de aba, no fechar e
  no `beforeunload`): percorrer o DOM a cada tecla seria trabalho jogado fora no meio da frase.
- **Ctrl+B no editor e negrito, e nao a lateral**: o Ctrl+B do `casca.js` (captura) agora ignora
  quando o alvo esta dentro de `.notas-texto`. A lateral continua no botao e na paleta.

### Abrir e fechar pela tecla

**Ctrl+Shift+N** (`OrqNotas.alternar`), em captura com `stopPropagation`, no molde do Ctrl+B. Com
o foco DENTRO do bloco, fecha a vista (o texto fica); em qualquer outro caso abre ou foca -- fechar
um bloco que voce nao esta olhando seria surpresa. Ao medir que "a tecla nao vaza para o PTY",
ignore `ESC[O`/`ESC[I`: o ConPTY liga o aviso de foco (modo 1004), e perder o foco para o bloco
manda `ESC[O` -- e o terminal funcionando, nao a tecla.

## Workers: uma sessao criando outras (Fase 10.6)

`src/main/orquestracao.js` (Node puro) + `src/main/skill-orquestrador.js` + o ramo `/orq/*` do
`eventos.js` + `src/janela/orquestrar.js`. Uma sessao num painel (a **coordenadora**) cria
**workers** pela skill: cada um e um painel novo, numa worktree e num branch `worktree-<nome>` que
nascem do **commit atual dela**, comeca a trabalhar sozinho, e ela acompanha, le o diff e mescla.
Ligar e pela paleta ("Ligar a orquestracao de workers"), com dialogo; **desligado por padrao**.

### As rotas, e por que sao mais estritas que o `/abrir`

`criar` (POST), `enviar` (POST), `status`, `esperar`, `diff` (GET), todas com `X-Orq-Id: $ORQ_ID`
-- o id do painel, que ja estava no env de todo PTY e e herdado pela ferramenta Bash do CLI.

- **Qualquer `Origin` presente e recusado**, sem allowlist e sem preflight: nenhuma pagina web tem
  motivo para chamar aqui. `Origin` ausente (o `curl`) passa pela mesma razao do `/abrir`: contra
  codigo local nao ha defesa. Depois: `Host` de loopback, o interruptor `orquestracao` (503), metodo,
  `application/json` na escrita, 16 KB de corpo. **A identidade vem depois**, no `orquestracao.js`,
  que sabe quem sao as sessoes: id que nao e painel vivo e 403, `$ORQ_ID` nao expandido e 401.
- **Rota inventada DENTRO de `/orq/` e 404 com o nome das rotas** -- o contrario do 200 mudo do resto
  do servidor, porque quem chama aqui e o modelo, e um erro claro e o que o impede de inventar a
  proxima. O `teste:orquestracao` confere que o hook continua com o 200 de sempre.
- **Nenhuma resposta carrega caminho de disco**: o worker e `{ id, nome, branch, status, pergunta,
  desde, partida }`. O branch basta para o `git merge`.
- O `ui:salvar` **descarta** `orquestracao`: so `orq:ligar`/`orq:desligar` mexem nela, porque ligar
  sem instalar a skill (ou o contrario) deixaria os dois mentindo. O fallback do `normalizar` e o
  **desligado** -- invertido em relacao ao `externo`.

### Limites

- **Profundidade 1** (worker chamando `criar` e 403), **6 vivos** por coordenadora, **3 `criar` a cada
  30s** -- e so o que NASCEU conta no ritmo: uma recusa por nome repetido nao pode custar ao modelo a
  vaga da tentativa com o nome certo. Foi o teste que pegou.
- **Escopo:** a coordenadora so enxerga os proprios workers. Id de outra devolve o mesmo 404 de um id
  que nao existe.
- Toda partida passa pela `OrqFila` de graca: o worker nasce pelo `criarPainel` de sempre.
- **Nome repetido e recusado, nunca reaproveitado** (`worktrees.criar({ desde })` exige pasta e
  branch novos): reaproveitar entregaria a um worker o trabalho de uma sessao antiga, e o modelo nao
  teria como saber. Painel ja aberto na pasta tambem e recusa, e nao foco como no Flow.

### `esperar`: o long-poll, e o `terminou` velho

Teto de **90s** (abaixo dos 120s do Bash do CLI; ver o spike A), 16 abertos no maximo, e a vaga volta
quando o `curl` desiste (`res.on('close')`). Solta em `terminou`, `esperando`, `parada` ou
`encerrada` -- `esperando` tambem, porque a coordenadora precisa saber que a PESSOA tem de responder.

- **`estado.aoMudar`** e o gancho, e mora no `emitir()`, o ponto unico de `aplicar` e
  `definirStatus`: cobre hook, farejador e registro sem cada um lembrar de avisar. `remover` avisa
  tambem (`encerrada`), senao fechar o painel no meio deixava a espera ate o teto.
- **Um status final ANTERIOR ao ultimo envio e velho.** A coordenadora manda `enviar` e chama
  `esperar` antes de o hook do worker dizer que voltou a rodar: sem a regra, o `terminou` de antes
  devolvia na hora, e ela leria um diff que o worker nem comecou a mudar. O `enviadoEm` usa o relogio
  REAL, e nao o injetavel do teste, porque e comparado com o `desde` do `estado.js`.

### `diff`: assincrono, em dois passos, contra a base da coordenadora

`worktrees.diffLento`: sem `arquivo`, o **resumo** (`--numstat` do commitado, do nao commitado e os
nao rastreados); com `arquivo`, o diff daquele arquivo, teto de **60 KB** com `truncado`. Tres
diferencas do `diff()` da janela, todas de proposito: **assincrono** (o modelo chama quantas vezes
quiser, e o sincrono travaria o processo que hospeda as sessoes), **teto menor** (a saida do Bash do
CLI nao aguenta 400 KB), e **a base e o branch da coordenadora**, de onde o worker partiu -- com tres
pontos, so o que o worker fez. `arquivo` absoluto ou com `..` e recusado: e texto do modelo.

### O Enter automatico

O worker nasce com o pedido pelo `--prefill-b64`, que nao envia. Um laco **temporario** no main (1s,
so enquanto ha worker pendente, morre sozinho) le `claudeDados.sessoes()` e, quando o registro diz
`idle` com o `name` do worker **e** o `cwd` dentro da worktree dele, escreve **um** `\r`. Desiste em
150s (o worker pode estar retido na fila) com um toast dizendo que o pedido esta na caixa. A
seguranca disso e o achado do spike D: sem confianca na pasta, o registro nem aparece.

- **Sem `--prefill-b64` ou sem caber na linha, `criar` RECUSA** (501/413), ao contrario do Flow, que
  copia para a area de transferencia: o pedido do worker e o trabalho inteiro, e ninguem esta olhando
  a area de transferencia.
- **`enviar` cola pelo `colarTexto`** (bracketed paste para multilinha, recusa em dormindo e em
  `esperando`) e manda o `\r` 700ms depois, a regra do `enviarLinha`. O main recusa `esperando` antes
  tambem, porque o `enviarLinha` nao tem essa trava.

### A ida e volta com a janela

`orq:pedido`/`orq:resposta`, no molde do `externo.atender`/`veredito`, com prazo de 90s. **O `id` do
pedido vai por ULTIMO no objeto de resposta** (`{ ...r, id: p.id }`): na primeira versao o id do
painel novo sobrescrevia o do pedido, o main nao achava quem esperava, e a coordenadora recebia
"a janela nao respondeu" com o worker ja aberto na tela. Foi o `teste:orquestracao-ui` que pegou;
o campo do painel e `painel`, e o do `enviar` e `worker`.

### Na tela, e o que NAO persiste

`painel.pai` (o id da coordenadora) vira o chip `↳ <feature>` no cabecalho (peso 5000, sai no degrau
de 235px com a issue), o card dela conta `N workers`, e o mapa desenha `.mapa-linha-pai`, continua e
no tom de info. **Nada disso vai para o `sessao.json`**: o id e efemero, e depois de reiniciar o main
ja nao sabe de worker nenhum -- persistir so faria o chip mentir. Fechar a coordenadora nao fecha os
workers; o chip passa a dizer `sessão fechada`.

### A skill

`~/.claude/skills/orquestrador/SKILL.md`, escopo de USUARIO como os hooks (a de projeto nao
sobreviveria a worktree). O texto e o da parte B do spike, com o `X-Orq-Id` em toda chamada, o corpo
por heredoc (`--data-binary @- <<'JSON'`, porque prompt com apostrofo quebraria o `-d '...'`) e os
tetos interpolados das constantes. **Uma MARCA no arquivo decide o que e nosso**: sem ela, instalar
recusa e remover nao toca -- uma skill `orquestrador` da propria pessoa sobrevive. O `--remover-hooks`
do desinstalador remove a skill junto.

`npm run teste:orquestracao` (Node puro: roteador de verdade numa porta efemera, git de verdade, a
partida com registro falso), `teste:orquestracao-ui` (pelo CDP, com `echo claude`) e
`teste:orquestracao-reais` (coordenadora e dois workers de verdade; a skill e as permissoes ficam
commitadas no repositorio descartavel, e nada vai para o `~/.claude`). **Medido na primeira corrida
real**: dois `criar`, os dois partindo sozinhos, `terminou` nos dois, e os dois branches mesclados
pela coordenadora em ~2min.

## O mapa

`src/janela/mapa.js`. Modo alternativo a grade (`#app[data-modo]`), com os painéis posicionados
livremente e as ligacoes desenhadas entre eles.

**A regra que decide o desenho todo: o terminal NUNCA e escalado.** `transform: scale()` borra o
xterm e nao re-rasteriza a textura do WebGL. Por isso nao ha zoom continuo, e sim dois estados: 1:1
com painéis de verdade, e **visao geral** onde o painel vira cartao — o terminal e TROCADO, nao
encolhido. Nada se perde: painel sem area visivel ja acumula a saida num buffer desde a Fase 6.1.

- **Trocar de modo nao recria painel nenhum**: os painéis continuam no mesmo pai e so mudam de
  posicionamento. Recriar destruiria os terminais.
- Posicoes e tamanhos vao para o `sessao.json`, com `x`/`y`/`w`/`h` normalizados como os outros
  campos.
- **No mapa, densidade e ordenacao somem da toolbar**: `--cols` nao se aplica a elemento posicionado
  e `style.order` idem. Controle que existe e nao faz nada e pior que controle ausente.
- Arrastar e pelo CABECALHO. Pelo corpo roubaria a selecao de texto do terminal.

### O tamanho do painel e MODELO, e o CSS e so o valor de partida

`p.w`/`p.h` moram no objeto do painel, como `x`/`y` ja moravam, e `aplicarPosicoes()` os escreve
inline. O `width: 420px; height: 300px` do `estilo.css` ficou sendo apenas o que vale antes de o
`redesenhar()` rodar. Antes os mesmos 420x300 estavam escritos nos dois lugares, sem nada mantendo
os dois em sincronia.

- **Arrastar e redimensionar encaixam numa malha de 20px** — a MESMA do `background-size` das
  bolinhas do fundo, e por isso os painéis ficam alinhados entre si sem ninguem mirar. A
  auto-arrumacao ja caia na malha por acidente feliz: `FOLGA` (40), `LARGURA+FOLGA` (460) e
  `ALTURA+FOLGA` (340) sao todos multiplos de 20.
- **Piso de 280x180.** Os 280 nao sao redondos por gosto: abaixo de 260px o `@container` do painel
  esconde a pill do projeto, e encolher ao maximo nao pode custar informacao do cabecalho.
- **Na visao geral o inline TEM de ser limpo.** Estilo inline vence folha de estilo, entao sem
  `p.el.style.width = ''` o cartao continuaria com o tamanho do painel — e o `width: 260px` do CSS
  nunca chegaria a valer.
- **As pontas da linha de ligacao saem do centro REAL.** Com 420x300 escrito no codigo, um painel
  redimensionado deixava a linha apontando para o vazio; e o mesmo defeito ja acontecia, calado,
  com os cartoes de 260px da visao geral. No 1:1 o tamanho vem do modelo (de graca); na visao geral,
  onde a altura e automatica e nao ha modelo, sai de uma leitura de `offset*` **por redesenho**,
  nunca por linha desenhada.
- **O redesenho das linhas passou a ser por `requestAnimationFrame`.** Arrastar e redimensionar sao
  continuos, e reconstruir o SVG inteiro a cada `mousemove` punha um rebuild dentro do laco de
  eventos.
- O `fit()` depois de redimensionar sai do `ResizeObserver` do painel, com o debounce de 100ms dele:
  quem arrasta por dois segundos paga um reflow, nao duzentos.

### O fundo de bolinhas vai no `#grade`, nao no `#conteudo`

Quem rola e o `#conteudo`, mas quem **contem** os painéis e o `#grade`. Pondo o padrao no `#grade`,
as bolinhas rolam junto com os painéis — e e isso que faz o mapa parecer uma superficie em vez de
caixas flutuando. De quebra a origem do padrao vira a mesma origem de `left/top`, entao a malha de
20px do encaixe cai exatamente sobre as bolinhas.

O `#conteudo` perde os 14px de `padding` no modo mapa: com eles, sobrava uma faixa lisa em volta do
quadro. Token proprio (`--ponto`) nos dois temas; ele nao carrega texto, entao nao entra na conta de
contraste AA do `teste:ui`.

### O `<svg>` dentro do `#grade` quebrou a ordem dos painéis

As linhas do mapa vivem num `<svg>` que fica como filho do `#grade`. `retratoSessao()` numerava a
ordem pelo indice de **todos** os filhos, entao o svg empurrava todo painel em um e a Fase 7 gravava
`1,2,3` no lugar de `0,1,2`. `atualizarVazio()` tinha o mesmo defeito: contava filhos e achava que
havia sessao aberta com a grade vazia.

Ambos agora contam PAINEIS (`porId`), nunca filhos do elemento. **Nao presuma que todo filho do
`#grade` e um painel.**

## Recolher a barra lateral

`#btn-lateral` no canto esquerdo da barra de titulo, **Ctrl+B**, ou pela paleta. A escolha vai para o
`ui.json` (`lateral: 'aberta' | 'fechada'`), com padrao **aberta**: um app que nasce escondendo a
fila de atencao parece quebrado para quem abre pela primeira vez.

- **E `display: none`, nao largura animada.** Animar a largura reflui a grade a cada quadro, e cada
  reflow arrasta junto o `fit()` de todo terminal a vista. Recolher e instantaneo, e nada aqui chama
  `fit()`: o `ResizeObserver` de cada painel ja pega a largura nova com o debounce dele — o mesmo
  caminho da troca de densidade.
- **O Ctrl+B e registrado na fase de CAPTURA, com `stopPropagation`.** O xterm escuta no proprio
  textarea, que e mais fundo que a `window`: em captura o ouvinte roda ANTES dele e o terminal nunca
  recebe o `\x02`. Em fase de bolha (que e como o Ctrl+K da paleta esta) a tecla chegaria ao PTY
  **alem** de alternar a lateral. O teste cobra isso comparando o buffer do terminal antes e depois.
- **Recolher nao pode esconder o unico caminho para nada.** Dois pontos ficavam so ali: o
  interruptor de hooks, que virou item da paleta, e o **aviso de versao nova** — atualizacao nunca
  vira dialogo neste app, entao o botao no rodape da lateral era o unico canal. Dai o
  `data-atualizacao` que o `mostrarAtualizacao()` escreve no `#app`: com a lateral fechada e uma
  versao disponivel, acende uma bolinha no proprio botao de recolher.

## O slot personalizado da grade (a quarta densidade)

`src/janela/personalizado.js`. A quarta pilula ao lado de 1/2/3 (tecla **4**), onde cada painel pode
ter um tamanho diferente: dois terminais grandes lado a lado e dois pequenos dividindo a terceira
coluna, por exemplo.

- **A altura deixa de ser fixa e vira span de LINHAS.** `#app[data-densidade="p"]` troca
  `.painel { height: var(--altura-painel) }` por `height: auto` e poe `grid-auto-rows` no `#grade`;
  cada painel ganha `grid-column: span C` / `grid-row: span R` inline. O posicionamento automatico
  do CSS Grid acomoda o resto — **nenhuma coordenada explicita**, nenhuma biblioteca.
- **Sem `grid-auto-flow: dense`.** Empacotamento denso reordena itens visualmente e brigaria com o
  `style.order` que `ordenarGrade()` escreve.
- **O molde e por POSICAO, nao por sessao.** Ele guarda "o primeiro painel e grande, o terceiro e
  pequeno". Tamanho preso a uma feature morreria junto com ela; um molde vale para o proximo
  conjunto de sessoes. A consequencia honesta, e que esta escrita na ajuda: com ordenacao por
  **Urgencia** a FORMA da tela fica parada e quem ocupa o slot grande muda conforme os status mudam.
- **Aplicar pendura no fim de `ordenarGrade()`**, que e o unico ponto por onde toda reordenacao
  passa. Pendurar em outro lugar seria pendurar em varios.
- **`densidade` deixou de ser sempre numero.** `'p'` teve de entrar em tres listas brancas
  (`preferencias.js`, `layouts.js` e a comparacao do `casca.js`) — e a do `casca.js` e a traicoeira:
  `Number('p')` e `NaN`, que nao casa nem consigo mesmo, entao a pilula nunca ficaria marcada.
- A conversao de pixels para celulas soma o `gap` dos dois lados (`(px + 12) / (celula + 12)`):
  N celulas ocupam `N*celula + (N-1)*gap`, e sem isso um painel de exatamente 2 celulas arredondava
  para 1.
- Redefinir e um item da paleta (`tag: layout`). Nao ha botao proprio: o molde se desenha arrastando.
- O molde mora no `ui.json` (`{ cols, alturaLinha, celulas }`), com `normalizar` limitando tudo —
  `npm run teste:preferencias` cobra isso, porque `ui.json` e do usuario e pode ser editado a mao.

**A alca de redimensionar e UMA so, compartilhada com o mapa** (`.painel-alca`, criada sempre no
`_montarDom`). Quem escuta o arrasto e o modulo dono do modo — o mapa encaixa na malha de 20px, este
encaixa em celulas. A cor dela e `--termfg`, e nao `--fg3`: ela cai sempre sobre a faixa de rodape,
que usa o fundo do TERMINAL (escuro nos dois temas), e com `--fg3` ela sumia no tema claro. O rodape
ganhou `padding-right` nos dois modos, senao a alca cobriria o canto do botao **Aprovar**.

## Layouts salvos

`src/main/layouts.js` + `src/janela/layouts.js`, pela paleta (`tag: layout`).

Um layout **nao inventa estrutura**: e o `retratoSessao()` que a grade ja produz, mais as tres
preferencias que o `ui.json` ja guarda. Por isso ficou barato depois da Fase 7 e do redesenho.

- **Salvar com nome repetido SUBSTITUI** aquele layout. Dois "modo revisao" na lista seria a pior das
  duas opcoes.
- **Aplicar fecha os painéis atuais**, entao pergunta antes quando ha sessao rodando, dizendo
  quantas — a mesma regra que fechar o app ja segue.
- Os painéis voltam **dormindo**, como na Fase 7: religar seis sessoes sozinho e caro e ninguem
  pediu. O "Retomar todas" da lateral esta ali para isso.

## O medidor de uso do Claude, no topo

`src/main/uso.js` + `src/janela/uso.js`. Duas barrinhas na barra de titulo (`5h` e `7d`), com o
detalhe num overlay. Responde "posso continuar?" sem voce entrar num painel para digitar `/usage` —
dentro de uma das sessoes que o app existe para voce nao ter de entrar.

- **Nao existe percentual no disco, e isso foi PROCURADO.** Nenhum arquivo de `~/.claude/` guarda
  utilizacao, janela de reset ou status; grep por `ratelimit|resetsAt|weekly|utilization` em todos
  os `.json` de la e nos 710 `.jsonl` de transcrito da zero. E nao ha subcomando `claude usage` —
  `/usage` e so da TUI. Ou se consulta a rede, ou nao se sabe.
- **O contrato saiu de um spike, nao de documentacao** (`testes/uso-real.js`, contra o CLI 2.1.220):
  `GET https://api.anthropic.com/api/oauth/usage` com `Authorization: Bearer <accessToken>` devolve
  200 e, no CORPO, `five_hour`/`seven_day` (`utilization` + `resets_at`) mais um array `limits[]` com
  `kind` (`session`/`weekly_all`/`weekly_scoped`), `percent`, `severity` e `resets_at`.
  - Duas suposicoes tiradas da leitura do binario que o spike **desmentiu**: nao vem cabecalho
    `anthropic-ratelimit-*` nenhum nesta resposta, e o `anthropic-beta` e **dispensavel** (200 sem
    ele). O primeiro plano lia cabecalho e teria lido vazio.
  - `limits[]` e a fonte preferida porque traz `severity` — o servidor dizendo se esta apertado vale
    mais que um limiar de porcentagem inventado aqui. Os objetos soltos ficam de reserva: se a forma
    mudar, o app perde a cor mas nao perde o numero.
  - Chaves de codinome (`tangelo`, `iguana_necktie`, `nimbus_quill`…) vem nulas e sao ignoradas de
    proposito. Nao "conserte" o parser para le-las.
- **O token e lido no instante da chamada e morre ali.** Nao vai para arquivo nosso, nao vai para a
  janela, nao vai para log — nem em caso de erro. Com `expiresAt` vencido o app **nem tenta**: quem
  renova token e uma sessao do Claude, e e isso que a tela diz. O app nao faz refresh de credencial
  de ninguem.
- **Sem consulta, o medidor mostra `—`, nunca um numero estimado.** Chegou a existir uma varredura
  dos transcritos que somava tokens por projeto (com dedupe por `message.id`, porque o `usage` das
  linhas e cumulativo e somar linha a linha inflava 2,4x). Foi **removida a pedido**: a tela mostra
  so as duas barras. Se ela voltar um dia, o dedupe e o primeiro teste a escrever.
- Relogio de 5min, primeira em 15s, **so com a janela visivel** (a guarda do `metricas.js`, nao a do
  updater), e emite so quando algum valor muda.
  - **Um tique perdido nao pode custar cinco minutos.** Abrir o app minimizado pulava o primeiro e o
    proximo so viria no ciclo seguinte, com o medidor vazio e nada explicando. Dai o `aoVoltar` nos
    eventos `show`/`restore`/`focus` e uma retentativa unica 60s depois de falhar — uma so, para
    ficar offline nao virar marretada na rede. Foi o teste que pegou isso.
- Erro **nunca** vira dialogo, como no updater e no `gitDeRede`.
- `src/main/claude-dados.js` passou a ser o unico lugar que conhece o layout de `~/.claude` (raiz,
  codificacao de caminho e credencial); `projetos.conversas` foi para la. A env **`ORQ_CLAUDE`** e
  irma do `ORQ_DADOS` e reaponta a pasta — e o que permite testar o modo sem credencial sem tocar na
  credencial real.
- O botao TEM de ser `<button>`: a regra de arraste da barra de titulo e por TAG
  (`#titulo button, #titulo input { -webkit-app-region: no-drag }`), e um `<div>` ali nasce
  arrastavel e **nao recebe clique nem hover**.
- Compressao em tres degraus (1240 / 1040 / 940px): caem os rotulos, depois a barra da semana,
  depois a semana inteira. A de 5h e a ultima a sair porque e a que muda enquanto voce trabalha.

## Historico de tempo por feature

`src/main/historico.js`. Grava em `~/.orquestrador/historico.jsonl`: **uma linha JSON por transicao,
append-only**.

- **Foge de proposito da gravacao atomica do `arquivo.js`.** Reescrever o arquivo inteiro a cada
  mudanca de status seria caro e cresceria sem limite. Append e O(1), e uma ultima linha truncada por
  queda de energia e descartada na leitura em vez de corromper o resto. A poda, essa sim, usa
  `.tmp` + rename: e reescrita inteira, uma vez por arranque.
- **Intervalo so conta quando tem evento de fechamento.** O `before-quit` grava um `fim` para cada
  sessao viva; sem isso, uma sessao aberta na sexta com o app fechado no fim de semana apareceria
  como "trabalhou 3 dias". Numa queda perde-se o ultimo intervalo — **subcontar e melhor que mentir
  para cima**, e o teste que garante isso e o mais importante do modulo.
- **A chave e feature + projeto, nunca o id do painel.** Id e efemero; a feature sobrevive a fechar e
  reabrir. Mesma decisao ja tomada nas ligacoes, onde a chave e a pasta.
- Uma passagem so: `estado.js` ja e o ponto unico por onde toda transicao vai, entao o historico
  pendura ali (`anotar`) e nao precisa observar mais nada.
- Abre clicando no **placar da lateral** — que ja resume o *agora* e leva ao *ao longo do tempo*.

### A linha de base por dia (Fase 10.7)

`historico.metricas()`, no topo do mesmo overlay: espera por dia, tempo de resposta, sessoes e
features, e integradas, nos ultimos `DIAS_METRICAS` (14) dias. Existe para a Fase 10 ter um
**antes**: sem ele, nao da para dizer depois se o 10.1-10.6 ajudaram. Calcula ao abrir o overlay;
**nenhum relogio novo**.

- **"Integrado" e o arquivar com sucesso**, gravado como uma linha `{ tipo: 'fechou' }` no mesmo
  JSONL (`anotarIntegrada` nos dois handlers de arquivar do `index.js`). E prova LOCAL de merge: o
  portao do `podeArquivar` ja exige zero commits fora da base. O `remoto.js` ficou de fora de
  proposito: "mesclado no servidor" sem arquivar e ambiguo, e custaria git a cada ciclo.
  - **`fechou` nao e transicao**: leva `tipo` e nao `para`, e os lacos de intervalo o pulam. O `id`
    (`fechou:<projeto>/<feature>`) so existe porque o `ler()` descarta linha sem id.
  - A chave tem de casar com a das transicoes: projeto pelo MESMO `projetos.donoDe(...)?.nome` do
    `estado.anotar`, e feature = nome da pasta da worktree = slug = `painel.feature`.
- **Lead time parte do ULTIMO `terminou`** antes do `fechou` (decisao de quem pediu): mede a cauda
  (revisao, PR, merge), que e o que o 10.1 e o 10.3 querem encurtar, e nao o retrabalho com o
  agente. Sem `terminou` antes (worktree anterior ao historico, o lado convidado de uma dupla), conta
  como integrada com lead `null` — subcontar.
- **Resposta e so o episodio `esperando` que termina NOUTRO status.** Fechar o painel com a sessao
  esperando e abandono: soma no tempo esperando (a espera foi real), mas fica fora da resposta. A
  tela destaca a **mediana**, porque uma espera esquecida no almoco arrasta a media do dia.
- A espera conta no dia em que o **intervalo comecou**; atravessar a meia-noite e raro, e repartir
  exigiria aritmetica de fuso. O dia e LOCAL (`diaLocal`), e o `diaDe` e injetavel para o teste nao
  depender do fuso da maquina. No renderer, `rotuloDia` le a chave como data local tambem —
  `new Date('2026-01-05')` seria meia-noite UTC, ou seja o dia anterior no Brasil.
- `historico.js` tinha um **byte NUL literal** no separador do `chave()`, e o Edit/Write recusam
  arquivo assim. Virou o escape `\u0000` no fonte: o valor em tempo de execucao e o mesmo.
- O `nowrap` da primeira coluna da tabela vem da `.ajuda-tabela` (onde ela guarda teclas), e com
  nome de feature comprido a tabela passava da caixa. A regra que o desliga precisa das DUAS classes:
  com uma so ela empata em peso e perde por ordem no arquivo.

## Diff dentro do app

`worktrees.diff()` mais `src/janela/diff.js`.

- **`base...branch` com TRES pontos**, nao dois: tres pontos mostra o que a branch fez desde que
  divergiu. Com dois, commits que outra pessoa colocou na base apareceriam como se fossem seus,
  invertidos.
- **Arquivo novo nao rastreado NAO aparece no `git diff`** — e a etiqueta da lateral ja o conta como
  alterado, entao o diff mostraria menos do que a etiqueta prometeu. Resolvido com
  `diff --no-index -- /dev/null <arq>`, que sai com codigo 1 quando ha diferenca (sempre, aqui) e
  por isso tem o stdout lido do erro. `git add -N` resolveria tambem, mas **mexeria no indice do
  usuario** — este app nao faz isso.
- **Um arquivo por vez no DOM.** Nao e estetica: um diff de 200 arquivos renderizado inteiro sao
  dezenas de milhares de nos. Lista a esquerda, hunks de um arquivo a direita, e a arvore fica
  pequena por construcao — sem virtualizacao e sem biblioteca.
- Teto de 400 KB por lado, com aviso explicito de truncagem. Travar em silencio e pior que dizer
  "cortei aqui".

## Overlays: a pilha e por ordem de ABERTURA

`OrqOverlays` em `casca.js` registra ajuda, seletor, paleta, modal, historico e diff. O Esc fecha **o
topo da pilha**, e o `z-index` acompanha a mesma ordem.

Com ordem do HTML — que foi a primeira tentativa — abrir o historico com a ajuda aberta mostrava a
ajuda por cima (ela vem depois no documento) enquanto o Esc fechava o historico: **voce via um e
fechava outro**. Quem detecta a abertura e um `MutationObserver` no atributo `hidden`, e nao um aviso
que cada modulo precisa lembrar de dar.

## A ajuda dentro do app

`src/janela/ajuda.js`, aberta pelo botao na lateral, por **F1** no Windows ou por **⌘+/** no macOS
(la a fileira F e tecla de midia por padrao, e o F1 mexe no brilho -- o atalho novo e registrado em
CAPTURA com `stopPropagation`, no molde do Ctrl+B, senao a tecla chega ao PTY tambem).

O conteudo e uma **estrutura de dados**, nao HTML solto, e isso resolve dois problemas de uma vez:

- **O indice se monta a partir das mesmas secoes que o corpo**, entao nao ha como um ficar sem o
  outro. O teste confere que a contagem bate e que nenhum item aponta para secao inexistente.
- **Os numeros vem das constantes reais** (`{portaBase}`, `{tetoFila}`, `{pastaDados}`…), servidas
  pelo IPC `app:constantes`. Documentacao que repete constante a mao vira mentira na primeira
  mudanca de codigo, e ninguem percebe. `npm run teste:ajuda` compara o texto renderizado com os
  valores que o app usa de verdade, e falha se divergirem ou se algum `{marcador}` escapar.
- **As TECLAS tambem sao constantes** (`{mod}`, `{alt}`, `{ajudaTecla}`, `{porta}`), pela mesma
  razao: a ajuda inteira dizia "Ctrl" e `%PORT%`, e num Mac isso e texto errado, nao incompleto.
  O bloco `teclas` passou a chamar `preencher()` na propria caixa da tecla -- antes so a descricao
  passava por la.
- **`soEm` limita uma secao a uma plataforma**, e o filtro roda UMA vez: o que sai do modulo como
  `SECOES` ja e a lista filtrada, entao indice, corpo e teste continuam lendo a mesma fonte e a
  contagem dos tres bate nos dois sistemas. `TODAS_SECOES` e exportado so para o teste conferir a
  secao que NAO renderiza na plataforma onde ele esta rodando -- senao o defeito so apareceria do
  outro lado, que e onde ninguem esta olhando.

## Implementacao dupla: uma sessao, dois repositorios

`src/janela/dupla.js` + `worktrees.criar/prever/desfazer`. Botao **Implementacao dupla** na barra.
Uma feature que atravessa dois repos (backend num, frontend noutro) deixa de exigir sair do app:
escolhe-se os dois projetos e **o nome do branch de cada um**, o app cria as duas worktrees e abre
**um** painel que enxerga os dois.

**Um nome POR repositorio, e nao um so para os dois.** A primeira versao forcava o mesmo slug nos
dois lados, e o relato foi direto: cada repositorio tem a SUA issue, logo o seu proprio branch. O
nucleo ja aguentava isso sem mudanca -- `criar(projeto, slug)` e `prever(projeto, slug)` sempre
foram por repositorio; quem impunha o nome unico eram os chamadores, que passavam o mesmo valor duas
vezes.

- **O IPC recebe um objeto por lado** (`{ caminho, slug }`), e nao quatro strings soltas: com
  `(a, b, slugA, slugB)`, trocar duas de lugar nao daria erro nenhum -- as worktrees nasceriam com os
  nomes invertidos, caladas.
- **A sessao se chama como o branch do ANFITRIAO.** Esse nome vai para o cabecalho, a lateral, o
  historico e o `--name` do CLI, que e por onde o `registro.js` casa a sessao com este painel. Um
  nome combinado ("a + b") nao seria branch de ninguem e essa correlacao pararia de decidir status.
- **Os dois campos sao independentes, sem espelhar.** Espelhar economizaria uma digitacao no caso
  facil e esconderia justamente o caso que motivou a mudanca.
- **Uma dica por campo**, com o branch real ao lado do campo que o produz: uma linha so nao diria de
  qual repositorio e o branch.
- **O chip `1 ligado` do cabecalho passou a nomear o branch do outro lado** (`rotuloDeLigacao` em
  `painel.js`), derivando `worktree-<slug>` do caminho. Sem isso, com nomes diferentes, a issue
  aberta do outro lado nao aparecia em lugar nenhum da tela -- so no fim de um caminho longo.
  - E ai apareceu um defeito que ja existia calado: **`criarPainel` gravava `p.ligacoes` mas nunca
    chamava `mostrarLigacoes()`** -- so o `ligacoes.js` chamava, e ele so roda quando VOCE liga.
    Todo painel que NASCE ligado (toda dupla, e toda sessao restaurada com ligacao) mostrava "ligar"
    no chip. Foi o teste do rotulo novo que pegou.

**Ate aqui o app NUNCA criou worktree** — quem criava era o `claude -w` digitado no PTY. Esta e a
unica peca de verdade nova; o resto ja existia e saiu de graca.

- **A convencao de caminho e de branch e a MESMA do `claude -w`** (`.claude/worktrees/<slug>` e
  `worktree-<slug>`), e isso nao e gosto: `listar()`, `podeArquivar()`, a faxina, o diff e a etiqueta
  da lateral leem esse formato. Fugir dele criaria uma worktree que o resto do app so enxerga pela
  metade.
- **O `cwd` do painel e a WORKTREE, nao a raiz do projeto.** Deixar o `claude -w` criar faria o painel
  nascer em `C:\projeto` enquanto a sessao migra para dentro da worktree, e `p.cwd` seguiria mentindo
  sobre onde a sessao esta (`estado.js`) — quebrando `OrqLigacoes.painelEm()` e o portao de "painel
  aberto nesta pasta" que protege o arquivar. Ganho colateral: `projetoDe()` devolve `dentro: true` e
  o cabecalho ja sai com a pill do projeto no tom claro de worktree.
- **Por isso o comando vai SEM `-w`** (`montarComando(feature, git, { worktree: false })`): a worktree
  ja existe, e o `-w` criaria uma segunda dentro dela. A opcao fica no `montarComando` e nao numa
  string montada no `dupla.js` — um lugar so continua sabendo a forma do comando.
- **Nenhum campo novo no painel.** A ligacao entra em `p.ligacoes`, e `criarPainel` ja chama
  `OrqLigacoes.comAddDir`: sessao nova lancada com `--add-dir` **nao pede confirmacao nenhuma** (a
  danca do `/add-dir` com Enter separado so existe para sessao viva). Como `retratoSessao()` ja grava
  `ligacoes` e `despertar()` ja reaplica, **uma dupla restaurada volta ligada sozinha** — e nada
  precisou entrar nas listas brancas de `sessao.js` e `layouts.js`.
- **`--add-dir` da acesso de FERRAMENTA, nao so de leitura, e isso foi MEDIDO** contra o CLI 2.1.229
  (`npm run teste:dupla-reais`). Nao e detalhe de redacao: a documentacao antiga deste projeto dizia
  "acesso de leitura" (`docs/fase-9-extras.md`, camada 1), e se fosse so leitura a implementacao dupla
  seria um leitor de codigo alheio em vez de implementar nos dois lados. O teste roda
  `claude -p "crie o arquivo X no diretorio adicional" --add-dir <outro> --allowedTools Write` e
  **confere o arquivo no disco do outro repositorio**.
  - O mesmo teste prova as duas pontas do contraste: **sem** a flag a sessao responde que nao alcanca
    ("não há diretório adicional acessível nesta sessão"), e **com** ela le o identificador que so
    existe la. E, pela interface, a sessao unica da dupla le o outro repositorio **sem confirmacao
    nenhuma** — que e a diferenca entre lancar com `--add-dir` e o `/add-dir` de sessao viva.
- **Worktree que ja existe e REAPROVEITADA, nunca recriada**, e a previa do dialogo diz `criar` ou
  `reaproveitar` para cada lado antes de confirmar. E o que deixa reabrir a mesma dupla amanha so
  redigitando o nome; recriar apagaria trabalho.
- **O `.worktreeinclude` e a pegadinha desta area.** Quem copia o `.env` para dentro do worktree e o
  **CLI**, ao rodar o `-w`. Criando com `git worktree add`, ninguem copia — e o sintoma e o pior tipo:
  a feature nova parecendo "quebrada" sem motivo, longe da causa. Era o mesmo defeito que
  `situacaoInclude()` existe para prevenir, reintroduzido pela porta dos fundos. `copiarInclude()`
  replica o efeito, e **guarda cada origem com `dentroDe`**: uma linha `../../segredos` no arquivo do
  usuario nao pode virar copia de qualquer lugar do disco.
- **Se o segundo repositorio falhar, o primeiro e desfeito** — e so quando fomos nos que o criamos
  (`criada === true`); reaproveitar uma worktree que ja existia e depois apaga-la levaria trabalho de
  alguem junto. Nenhum caminho de recusa deixa residuo, que e a regra do `arquivar`. Quando nem o
  desfazer funciona, o retorno **nomeia** o que ficou para tras.
  - `desfazer` usa `--force` e `branch -D`, ao contrario do `arquivar`. Nao e descuido: la o `-d`
    minusculo e a ultima rede antes de perder codigo, e aqui **nao existe codigo a perder** — o branch
    tem a idade do comando anterior, e o `copiarInclude` acabou de sujar a arvore com o `.env`, o que
    faria as duas versoes educadas recusarem sempre.
- **A worktree criada aqui nao fica trancada com PID**, porque nao foi o CLI que a criou. E correto, e
  nao defeito: ela nao aparece como "aberto agora", e quem a protege enquanto o painel vive e o portao
  de painel aberto na pasta (`terminais.cwdDe`), que ja existia.
- **`prever()` e so leitura e devolve `{ ok: false, texto }` em vez de estourar**: o nome e digitado, e
  erro de uso tem de virar mensagem na tela — mesma regra do `projetos:adicionar`.
- **A previa tem guarda de ultima-chamada-vence.** Ela limpa, ESPERA o main e so entao escreve: com
  duas chamadas no ar (`input` ao digitar e `change` ao trocar de repo) as duas limpavam primeiro e
  escreviam depois, e a lista saia **em dobro**. Foi o teste que pegou.

### O rotulo do botao encolhe, e isso e sobre ALTURA

`#barra` e `flex-wrap: wrap`, e o orcamento dela e a largura do `#principal` — a janela **menos a
lateral**. Com a lateral aberta a 1402px sobram ~1130px, e "Implementacao dupla" por extenso passava
41px do limite: a `.barra-direita` caia para uma segunda linha e tirava **~56px de altura de TODO
painel**, para sempre. Dai o par `.so-largo`/`.so-estreito` com corte em 1500px, na mesma familia dos
degraus de compressao do medidor de uso.

**Foi o `teste:fase6` que pegou**, na asserção de que 4 painéis nao fazem a grade rolar — um teste
sobre rolagem denunciando um botao novo na barra. Vale como aviso: **todo widget novo na `#barra`
cobra do orcamento de altura dos painéis**, e o sintoma aparece longe de onde a mudanca foi feita.

## Abrir sessao a pedido do Pronix Flow

Um clique em "Abrir no Claude" numa issue do Flow abre aqui uma sessao ja na worktree certa, no
branch da issue, com o contexto digitado na caixa. **O lado do Flow ja estava pronto e commitado**
(`feature/TECH-1120`); o que faltava era este lado do contrato, e ate entao todo clique caia no pior
caso deles -- copiar o nome da branch para a area de transferencia.

### O contrato, e ele e DELES

Mora inteiro em `apps/web/src/lib/orquestrador.ts` do outro repositorio. Mudar qualquer campo aqui
exige mudar aquele arquivo.

```
GET  http://127.0.0.1:47615/ping     timeout de 1s, o Flow le SO `res.ok`, cacheado por carregamento
POST http://127.0.0.1:47615/abrir    content-type application/json, o Flow le SO `res.ok`
     { repo, branch, issue, title, url, description }
orquestrador://abrir?repo=&branch=&issue=&title=&url=&description=   (URLSearchParams, percent-encoded)
```

`repo` e `owner/repo` (`VDVTech/pronix-flow`) e **nunca** um caminho; `branch` e a convencao
`feature/{TEAM_KEY}-{number}`; **`issue` e STRING** (`TECH-1120`), nao numero; `title` e texto livre
com acento e emoji; `url` aponta para a issue **no Flow**, nao no GitHub.

**Qualquer 2xx e sucesso e vira toast verde; qualquer outra coisa faz o Flow copiar a branch.** Isso
e usado de proposito: repo nao cadastrado (404) e colisao de pasta (409) saem nao-2xx para a pessoa
ao menos ficar com a branch na mao, e o app mostra o motivo num toast proprio.

**A porta e fixa e o Flow a tem hardcoded.** O `~/.orquestrador/porta` continua informativo.

### O pedido chega DUAS VEZES, e isso e o caminho normal

Com o app fechado -- o caso comum -- a cascata do Flow e:

```
/ping morto -> dispara orquestrador://abrir -> re-sonda /ping a cada 400ms por ~3s
                                                └─ subiu -> POST /abrir
```

Ou seja: o deeplink **abre o app** e, tres segundos depois, **o mesmo pedido chega de novo por
HTTP**. Idempotencia nao e borda a tratar depois. E ela **nao pode ser "ja existe painel nessa
pasta"**, porque nesses 3 segundos o `git worktree add` ainda esta rodando e nao ha painel nenhum --
dai o conjunto de pedidos em voo chaveado por `repo|branch` no `externo.js`, liberado quando o painel
nasce ou quando o pedido falha.

Isso tambem poe um prazo no arranque: o `/ping` tem de responder **dentro de ~3s** de o deeplink ter
subido o app, senao o Flow desiste e so copia a branch.

### Os modulos, e a divisao de sempre

- **`src/main/pedido.js`** -- Node puro, sem Electron. Tudo que DECIDE: parse do deeplink,
  normalizacao de `owner/repo`, resolucao para um projeto, composicao do prompt. E o que o
  `teste:abrir` exercita sem abrir o app.
- **`src/main/externo.js`** -- a ponta que precisa do Electron: registro do protocolo, a janela, a
  fila, a deduplicacao, o limite de ritmo.
- **`src/janela/abrir-externo.js`** -- IIFE. Calcula o slug, cria a worktree, abre o painel, e manda
  o VEREDITO de volta.

**O slug e calculado no RENDERER, e nao no main.** `slugFeature` produz um valor de que tres
subsistemas dependem ao mesmo tempo -- o nome da pasta, `painel.feature` e o `--name` do CLI, que e
por onde `registro.donoDe()` casa a sessao com o painel. Dois produtores dariam duas respostas em
alguma entrada, e o sintoma seria o `donoDe` parar de casar **em silencio**. Somando: o `teste:ui` so
enxerga `src/janela/*.js`, entao uma copia em `src/main/` derivaria sem nada pegar. Ao main cabe
recusar (`SLUG_VALIDO`, `branchValido`), nao produzir.

### Instancia unica, e onde a trava entra

`app.requestSingleInstanceLock()` fica **entre a rede global de excecoes e o `SHELL_PADRAO`** do
`index.js`, e as tres restricoes que prendem a posicao valem cada uma:

- **Depois do bloco `--remover-hooks`**, e o motivo e pior do que parece: o desinstalador roda
  `<exe> --remover-hooks` com o app quase sempre **aberto**. Com a trava acima, esse processo
  perderia o lock, sairia pelo `app.quit()` e **nao removeria os hooks** -- o mesmo defeito permanente
  que aquele bloco existe para evitar.
- **Antes do `corrigirPath()`**, para o perdedor nao pagar uma sondagem de login shell so para morrer.
- `return` no topo de modulo CommonJS e legal (o modulo e embrulhado numa funcao), e e o certo: tudo
  abaixo e **registro** de handler, e um perdedor que registra quarenta IPCs para so entao sair e
  estritamente pior.

**A trava e chaveada pelo `userData`**, e o `subir.ps1` lanca o dev com `--user-data-dir` proprio: dev
e app instalado nao se enxergam, e a suite continua rodando com o app instalado aberto.

**O argv nunca e indexado.** `pedido.deArgv` VARRE procurando `orquestrador://`: no layout de dev o
caminho do app ocupa o `[1]`, e o Electron pode por switches do Chromium no argv do
`second-instance`. Mesma decisao que o `--remover-hooks` ja tinha tomado e documentado.

De quebra, isso mata uma divida antiga: sem a trava, abrir o app duas vezes subia duas janelas, a
segunda perdia a 47615 e caia no aviso de porta ocupada, com as duas disputando o `sessao.json`.

### O protocolo

**Registro em tempo de execucao, a cada arranque**, e nao uma vez: a chave do registro guarda caminho
ABSOLUTO, entao mover a pasta do zip portatil ou do `-sac` quebraria o link, e reregistrar sempre e o
conserto -- o mesmo problema que o `.lnk` do `atalho.js` ja tem.

- **`setAsDefaultProtocolClient('orquestrador')` sem argumentos e seguro no `-sac`**, e isso foi
  conferido no codigo: a URL chega em `argv[1]`, e o perigo seria o Electron trata-lo como caminho de
  app -- o que so acontece quando ele cai no `default_app`, terceiro da busca
  `['app', 'app.asar', 'default_app.asar']` em `resources/`. O `empacotar-sac.js` instala
  `resources/app.asar` (para na 2a) e **apaga o `default_app.asar`** (a 3a nem existe). Nada aqui toca
  no executavel, entao o guarda de SHA-256 do pacote `-sac` segue valendo.
- **`ehEmpacotado()` decide**, e nao `app.isPackaged` -- pela razao inteira do `empacotamento.js`.
- **`open-url` (macOS) e registrado no TOPO, fora do `whenReady`.** Dentro dele, o primeiro deeplink
  do dia -- justamente o que ABRIU o app -- chegaria antes de o ouvinte existir e sumiria sem erro.
- `electron-builder.yml` ganhou `protocols:`. **No macOS isso e obrigatorio**: sem `CFBundleURLTypes`
  no Info.plist o `open-url` nunca dispara. No Windows quem faz o trabalho e a chamada em tempo de
  execucao, que cobre o zip e o `-sac` -- que o electron-builder nem enxerga.
- `instalador.nsh` apaga `HKCU\Software\Classes\orquestrador` **dentro do `${ifNot} ${isUpdated}`**,
  pelo mesmo motivo do resto daquele arquivo. Zip e `-sac` nao tem desinstalador e deixam a chave para
  tras; e uma linha no LEIA-ME, nao uma maquina.

> **A armadilha de desenvolvimento que vai custar mais tempo:** um deeplink clicado no navegador sobe
> o app com o `user-data-dir` **padrao**, entao ele nao entra no lock da instancia `.dev-udata` -- vira
> um segundo processo que perde a 47615 e abre o dialogo de porta ocupada. Parece "o link abre uma
> janela em branco que reclama de porta". Por isso o dev **nao registra o esquema por padrao**:
> escrever em `HKCU\Software\Classes` a partir da arvore de codigo SEQUESTRA o esquema do app
> instalado da propria maquina. Com `ORQ_PROTOCOLO=1` da para testar de proposito, e ai o
> `--user-data-dir` vai junto no registro.

### As rotas, e por que CORS nao e o portao

O corpo do hook virou `tratarEvento()` e o `tratar()` e um roteador de tres saidas, **com o hook em
cima e sem nenhuma condicao nova no caminho dele**. Caminho desconhecido continua com o 200 mudo de
sempre -- nao vira 404, porque quem bate ali e varredor de porta e um 404 com corpo so entrega
informacao.

⚠️ **O contrato e oposto ao dos hooks.** `/evento` responde 200 **antes** de processar; `/abrir`
responde **depois**, com o resultado. Por isso o `responder()` do hook ficou **intocado** e entrou um
`responderJson()` ao lado -- e o `content-length` dele sai de **`Buffer.byteLength`**, nunca de
`.length` da string: o `'2'` cravado do hook so pode existir porque `'ok'` e ASCII, e aqui o corpo
carrega o `title` da issue, que tem acento e emoji por contrato. Dois bytes a menos entregam JSON
truncado, sem erro em nenhum dos dois lados.

**Cabecalho de CORS decide se a PAGINA LE a resposta; ele nao impede o pedido de chegar.** Um POST
`text/plain` e "simples", roda o handler inteiro, e so a resposta e escondida. Quem impede o EFEITO e
a conjuncao, avaliada antes de qualquer coisa acontecer:

1. **`Host` de loopback** -- contra DNS rebinding (uma pagina em `evil.com` que resolve para
   `127.0.0.1` e same-origin consigo mesma, e mandaria `Host: evil.com`).
2. **`/abrir` e POST-only** -- tira `<img>`, `<iframe>`, `prefetch` e **navegacao de topo, que nao
   manda `Origin` nenhum** e deixaria o portao 4 sem o que ler.
3. **`content-type: application/json`** -- `<form>` nao produz, e forca preflight. E o que promove o
   portao 4 de "quase sempre" para "sempre".
4. **`Origin` na allowlist** -- o unico portao que separa o Flow de qualquer site.
5. **`externo: 'ligado'`** -- conferido ANTES do 4, para quem depura com curl receber o motivo
   verdadeiro. Ele fecha a superficie inteira, **deeplink incluido**.

**Origin ausente e aceito** (curl, os testes, outro programa local), e a razao e desconfortavel:
contra codigo local nao ha defesa possivel aqui -- quem roda como voce ja pode editar o
`settings.json` e spawnar `claude`, entao um segredo neste servidor so mudaria o arquivo de onde o
atacante local o leria. O unico atacante que este servidor **pode** recusar e uma pagina web, e ela
sempre manda `Origin` num POST. **Foi por isso que o token compartilhado que o Flow ofereceu foi
recusado.**

Nunca `Access-Control-Allow-Credentials`, e **nunca ecoar `Origin` sem validar antes** -- e o bug
classico que transforma uma politica de CORS em nenhuma. Com `Vary: Origin`, e `max-age` curto porque
a lista vive no `ui.json`. E: **cookie ignora porta**, entao qualquer outro programa em `127.0.0.1`
pode plantar um -- nada aqui le `Cookie`, e e para continuar assim.

**Private Network Access:** a pagina do Flow e https publica e o alvo e `127.0.0.1`. Enquanto o
preflight de PNA existir, o Chrome manda `Access-Control-Request-Private-Network` e exige
`Access-Control-Allow-Private-Network: true` na resposta. Quando ele trocar isso pela **permissao**
de Local Network Access, simplesmente para de mandar o cabecalho e aquele `if` para de valer -- nao ha
nada a remover. **E por isso que o deeplink e o canal principal e o HTTP e o reforco:** o deeplink nao
tem CORS, nao tem PNA, nao tem mixed-content (o Safari historicamente barra `http://127.0.0.1` a
partir de https) e **funciona com o app fechado**, o que o `/abrir` nunca vai conseguir.

**`projetos` no `/ping` e CONTAGEM e tem de continuar sendo:** a lista seriam os nomes e os caminhos
de tudo em que a pessoa trabalha, o maior vazamento gratuito desta superficie. **Nenhuma resposta
carrega caminho de disco** -- e o que mantem "nunca um caminho" verdadeiro nos DOIS sentidos.

**`eventos.js` nao requer `electron`, e nada que ele importa requer.** E o que permite o `teste:abrir`
subir o roteador DE VERDADE numa porta efemera, em Node puro -- testar contra a 47615 seria brigar com
o app instalado da propria maquina. Por isso o `/ping` **nao** chama `app.getVersion()`: a versao e
injetada no `iniciar()`. A falha, se alguem esquecer, e traicoeira: em Node puro `require('electron')`
devolve uma **string**, entao `{ app }` sai `undefined` e quebra na chamada, nao no require.

`iniciar(callback)` virou `iniciar({ aoEvento, aoAbrir, versao })`. Objeto, e nao setter depois do
`await`: o servidor comeca a escutar DENTRO do `iniciar()`, e um `definirAbrir()` posterior deixaria o
socket aceitando com o `/abrir` sem handler -- no exato momento do arranque, que e justamente quando o
Flow re-sonda.

### `remotes` no cadastro

`worktrees.remotesDe()` le `git config --get-regexp '^remote\..*\.url$'` -- **todos os remotes, nao so
`origin`**, porque quem clonou um fork tem o repo da organizacao em `upstream`, e e o nome canonico
que o Flow manda. A traducao para `owner/repo` mora no `pedido.js`, que e string pura e testavel sem
repositorio nenhum, e ela **descarta credencial embutida** antes de o valor chegar ao `projetos.json`.

**Fica GRAVADO, e o `listar()` continua sem spawnar git**: ele roda a cada refresh do renderer, e este
arquivo ja tem a historia de como spawn sincrono por ciclo travou o processo principal por segundos.
Gravado no `adicionar`/`adicionarVarios`, preenchido uma vez no arranque para quem ja estava
cadastrado, e -- **so quando a resolucao nao acha o repo** -- uma releitura forcada antes de responder
404. E a unica hora em que pagar por isso vale, e e o que faz "adicionei o remote ontem" se resolver
sozinho.

**A regra que nao pode ser contornada e uma questao de ASSINATURA:** `pedido.resolver(pedido, projetos)`
recebe a lista e devolve **um item dela**. Nao existe caminho de codigo em que uma string do pedido
vire caminho de disco -- nao porque alguem se lembre de validar, mas porque a funcao nao constroi
caminho nenhum. Do lado do renderer o que chega e **id de projeto**, procurado de novo. E o
`pedido.projeto` e DESEMPATE de ambiguidade, nunca chave: se valesse sozinho, `{ repo: 'qualquer',
projeto: 'pj-x' }` abriria o pj-x.

### Branch literal, e o que isso custou

O Flow diz que `feature/TECH-1120` e convencao dele e que reconhece as duas formas. **O app cria o
branch literal mesmo assim**, porque e o nome que aparece na PR, nas regras de protecao de branch e
nos filtros de CI (`on: push: branches: ['feature/*']`) -- `worktree-feature-TECH-1120` nao casa com
nenhum deles.

Logo: **quem cria a worktree e o app**, como na dupla, e o comando sobe **sem `-w`**. A pasta continua
`<projeto>/.claude/worktrees/<slug>` e o `SLUG_VALIDO` continua como estava; sem `branch`, tudo se
comporta byte a byte como antes.

**Validar com `git check-ref-format --branch`**, e nao com regex nova -- mas com **tres portoes
antes**, e nenhum e paranoia (medido com git 2.55):

- `refs/heads/x` **passa** no check-ref-format, e `worktree add -b refs/heads/x` criaria
  `refs/heads/refs/heads/x`.
- `-` no comeco e argumento de git disfarcado, e o `git worktree add` documenta que `<commit-ish>` pode
  ser um `-` puro, *"synonymous with `@{-1}`"*: um branch chamado `-` abriria o branch anterior.
- **`con`, `nul`, `aux`, `com1`… passam no check-ref-format** e o Windows nao deixa criar pasta com
  esse nome -- o `worktree add` morreria com um erro de sistema que nao diz nada. Ja era defeito
  latente com nome digitado.

Tres caminhos em `criar`, e cada um **diz qual tomou** (`origem`): branch local existe -> reaproveita;
so no remoto -> `fetch --no-tags` pelo **`gitDeRede`** (o unico passo de rede: um repositorio privado
sem credencial abriria uma JANELA do Git Credential Manager do nada) e entao
`worktree add --track -b <branch> <path> <remoto>/<branch>`; em lugar nenhum -> `-b`, como sempre.
Falha de rede **nao recusa** -- a ref de rastreio ja esta no disco, foi por ela que chegamos ali; vira
aviso, a mesma politica do updater.

**Nem `--guess-remote` nem DWIM puro.** O `--guess-remote` so vale quando o `<commit-ish>` e OMITIDO e
casa contra `$(basename <path>)` -- que aqui e o **slug** (`feature-TECH-1120`), nao o branch
(`feature/TECH-1120`): ele procuraria um branch remoto com o nome da pasta, nao acharia, e cairia em
branch orfao. O DWIM puro usa a ref de rastreio **como esta no disco**, sem buscar, entao a worktree
pode nascer de uma copia de uma semana atras sem nada dizer -- e o codigo de saida nao conta qual dos
tres caminhos foi tomado, o que quebraria a promessa de "criar / reaproveitar".

**Descobrir sem gastar rede:** `for-each-ref refs/remotes/*/<branch>` le o que um fetch anterior
deixou, entao `prever()` continua **sincrona e funcionando offline** -- que e o que ela promete desde
o comeco.

**O que se perde ao tirar o `-w`:** o CLI e quem copia o `.worktreeinclude` (o `copiarInclude` ja
repunha isso, desde a dupla) e quem tranca a worktree com o PID. **A trava com PID nao volta**, e e
correto: quem protege a pasta enquanto o painel vive e o portao de "painel aberto nesta pasta", que ja
existia.

#### A colisao de slug, e as tres primas dela

`slugFeature` colapsa `/` em `-`, entao `feature/TECH-1120` e `feature-TECH-1120` disputam a MESMA
pasta -- e `prever()` diria "reaproveitar" para uma worktree cujo branch e outro. O guarda compara com
o branch **que esta no disco**, o que cobre as quatro de uma vez: a barra, a **caixa** (refs distintas
para o git, mesma pasta no NTFS), o **corte de 60 caracteres**, e o nome reservado. A recusa nomeia
`branchAtual` -- sem isso a pessoa nao entende por que dois branches obviamente diferentes colidiram.

**Nao resolver com sufixo de hash:** e o nome da pasta que o `listar()`, a faxina, a lateral e o
`rotuloDeLigacao` mostram, e pasta ilegivel e troca pior que uma recusa que sugere outro nome.

⚠️ **O `-1120` tem de sobreviver ao slug.** O Flow avisa: se o corte em 60 caracteres comer a chave e
o numero, o vinculo issue<->branch se perde **em silencio**.

#### Um bug latente que isto tornou grave: `desfazer` apagava branch que nao criou

`criar` marcava `criada: true` sempre que rodava `worktree add`, **inclusive reaproveitando branch que
ja existia**, e o `criarDupla` chamava `desfazer`, que faz `branch -D`. O comentario justificava o
`-D` com *"o branch tem a idade do comando anterior"* -- ja falso no caso em que o `arquivar` deixou o
branch para tras por ter commit nao mesclado.

Com branch vindo de fora viraria: **abrir uma sessao em `main` no primeiro repositorio, o segundo
falhar, e o `main` local ser apagado.** Agora `criar` devolve `branchCriado` e `desfazer` recebe
`{ apagarBranch }`.

### O primeiro prompt: `--prefill-b64`, e a sonda que o protege

O Flow **nao manda `prompt`**. O texto e montado aqui, e hoje e **so a `description`** -- que foi
**pedida a eles** (ofereceram; e um arquivo, duas linhas). Ja levou um cabecalho
(`Trabalhe na issue X — titulo`) e a URL; foi pedido para sair: a caixa deve ter o texto da issue
e mais nada. A issue continua na tela pelo chip do painel. **Sem descricao, a caixa abre VAZIA**
(`prompt: ''`, e o `comPrefill` ja devolve o comando sem flag para texto vazio).

**MEDIDO contra o CLI 2.1.267:** `--prefill <texto>` e *"Pre-fill the prompt input with text without
submitting it"* -- por dentro e literalmente `buffer = texto`, aplicado **antes** de a TUI subir. Ha a
irma `--prefill-b64` (base64url, descrita pelo proprio CLI como *"deep-link shell-safe launch
paths"*), lida junto de `--deep-link-origin`. **Isso elimina a danca de digitar na TUI**, e com ela
todo o risco de timing: o comando anda pelo `aoPrimeiroDado` + `OrqFila.pedirVaga` de sempre.

Por que a forma base64 e nao `--prefill "<texto>"`:

- O alfabeto base64url e `[A-Za-z0-9_-]`: **nenhum metacaractere do `cmd.exe`**. Com aspas duplas o
  `cmd` **expande `%VAR%`** (um titulo com `%USERPROFILE%` viraria um caminho, calado), e um `"` no
  meio do texto quebra a linha em dois argumentos.
- **`OrqShell.citar` seria errado aqui**: ele troca `/` por `\` no Windows, e `and/or` viraria
  `and\or`. Ele e para CAMINHO.
- O validador do CLI normaliza `\r\n` e `\r` solto para `\n` e permite `\n`/`\t`, entao prompt
  multilinha sobrevive -- por argumento com aspas seria impossivel.
- **Teto de 5000 caracteres, e a recusa do CLI e MUDA** (vai para o log de depuracao dele, e a sessao
  abre com a caixa vazia). Por isso o corte e nosso, e e **recusa, nao truncagem**.

**A descricao e multilinha, e o `limpar` NAO serve para ela.** O `limpar` do `pedido.js` troca todo
o C0 por espaco -- certo para `branch`/`title`/`issue`, que viram rotulo, `sessao.json` e argumento
de git. Aplicado a `description`, ele achatava a issue num bloco so (relatado assim: paragrafos do
Flow chegando como uma linha). O argumento dele ("`\n` no PTY e Enter") nao vale para o prompt, que
**nunca e digitado**: vai em base64url ou para a area de transferencia. Dai o `limparTexto`: `\r\n`
e `\r` viram `\n`, `\n` e `\t` ficam, o resto do C0 e o DEL continuam caindo (a recusa do CLI e muda),
e linha em branco repetida **nao** e colapsada. A prova de que o CLI preserva `\n` ja estava na tela:
o cabecalho e a URL que o `montarPrompt` junta com `\n` sempre chegaram em linhas proprias -- e o
prompt achatado do relato tinha exatamente os 1.495 caracteres que o codigo antigo produz.

#### O teto de 8191 do cmd.exe, e por que ele e mais apertado que o do prompt

MEDIDO no proprio painel, com um executavel de verdade (`node -e` recebendo um argumento gigante):
ate **8100** caracteres de linha o argumento chega inteiro; a partir de **8200 nao acontece nada**.
E o limite de 8191 do `cmd.exe`, e **o descarte e MUDO** -- nenhum erro, nenhuma saida, a linha
simplesmente some. (Com `echo`, que e builtin, passa 12000: sem `CreateProcess` o teto nao aparece.
Medir com builtin teria dado o numero errado.)

O modo de falha e o pior deste app: o `claude` nunca subiria, e o painel ficaria com um prompt de
shell parado, marcado como `rodando` pelo `index.js` e sem hook nenhum para corrigir -- **bolinha
verde para sempre**. Exatamente o que o `tipoPainel: terminal` existe para evitar no caso do shell.

Dai o `MAX_LINHA` (8000) conferido sobre a **linha pronta**, e nao estimado a partir do tamanho do
prompt: o base64 infla 4/3 sobre os **bytes**, e nao sobre os caracteres. 5000 caracteres de
portugues sao ~5300 bytes -> ~7100 de base64, que cabe com folga; o mesmo texto cheio de emoji
(4 bytes por caractere) nao caberia. Quando nao cabe, `comPrefill` devolve o comando **sem** o
prefill e quem chama copia o contexto para a area de transferencia -- a sessao abre igual.

`prefillCabe()` e definida em termos do `comPrefill` de proposito: uma conta propria seria uma
segunda fonte da verdade, e erraria no dia em que o formato da flag mudasse.

**O deeplink NAO tem esse teto.** Medido pelo caminho real (segunda instancia com a URL no argv):
uma URL de **32 124** caracteres chega inteira, e uma de 33 124 se perde -- e o limite de 32767 do
`CreateProcess` do Windows, valendo para a linha toda. Ou seja: o transporte aguenta muito mais do
que o prompt consegue aproveitar, e o gargalo real e sempre a linha que sobe o Claude.
**O argumento POSICIONAL nao serve, e isso foi medido:** `claude auth` roda o **subcomando auth**, e
`claude updatee` imprime `Did you mean claude update?` e **SAI**. Prompt de uma palavra seria
cara-ou-coroa entre abrir sessao e nao abrir nada -- com o pior modo de falha deste app, porque o
painel nasce `rodando` e nenhum hook corrige um shell morto: bolinha **verde para sempre**.

**Tudo isso e opcao interna do CLI (`hideHelp()`), e a diferenca perigosa e que NAO DEGRADA** --
medido, `claude --zzz-not-real` responde `error: unknown option` e sai. Dai `src/main/claude-flags.js`:
uma sonda memoizada por execucao, ~200ms, sem sessao, sem rede e sem token. O truque e o `--tmux`, que
no Windows falha **depois** do parse:

```
claude --prefill-b64 aGk --deep-link-origin --tmux
  -> "Error: --tmux requires --worktree"        a flag existe
  -> "error: unknown option '--prefill-b64'"    a flag sumiu
```

**Nao e relogio**, de proposito: o orcamento de CPU parado ja esta apertado. Sem a flag, a sessao abre
igual e o prompt vai para a area de transferencia com um toast.

### A issue no painel

`painel.issue = { repo, identificador, titulo, url }` e `painel.branch`, e os dois persistem.

- **`branch` e ROTULO e NUNCA portao.** Tudo que DECIDE algo sobre a worktree (arquivar, diff, faxina)
  continua perguntando ao git, porque isto envelhece -- um `git switch` dentro da pasta nao avisa
  ninguem. Persiste porque, sem ele, todo rotulo consciente de branch voltaria a `worktree-<slug>`
  depois de reiniciar.
- **`promptInicial` NAO persiste, de proposito.** Um pedido e evento, nao arranjo: retomar amanha nao
  pode redigitar na caixa o pedido de ontem. E assimetrico com o `--add-dir`, que **e** reaplicado no
  `despertar()`, e a assimetria e o ponto -- ligacao e estado duravel, pedido nao.
- **Quatro listas brancas**, e esquecer uma e exatamente como o `tipoPainel` quebrou: `retratoSessao()`,
  `sessao.carregar()` **e** `sessao.salvar()`, e `layouts.limparPainel()`. O normalizador mora no
  `sessao.js` e o `layouts.js` o **importa** -- copiar seria a terceira copia.
- **O chip vai no grupo da ESQUERDA**, entre o nome e a pill do projeto, e nao em `.painel-acoes`:
  aquele grupo e `flex: 0 0 auto` justamente para o botao de fechar continuar alcancavel. A issue e
  **identidade**, nao acao.
- **`<button>`, nunca `<a>`.** Nao existe `will-navigate` nem `setWindowOpenHandler` em todo o `src/`,
  e o CSP nao restringe navegacao de topo: um `<a href>` clicado navegaria a **unica** `BrowserWindow`
  para fora do `index.html` e levaria **todos os terminais vivos** junto. Quem abre o navegador e o
  processo principal, e o IPC so aceita `http`/`https` -- validar la ALEM do `normalizarIssue` nao e
  redundancia: aquele protege o arquivo, este protege a chamada.
- No `@container`, a issue sai **depois** da pill e antes da porta: a cor do projeto sobrevive a pill
  (a faixa mora no frame), entao esconder a pill nao apaga o projeto da tela -- esconder a issue apaga
  a issue, que e o unico caminho daqui de volta para o Flow.

`rotuloDeLigacao` parou de derivar `worktree-<slug>` do caminho quando ha painel nosso naquela pasta:
com branch literal, derivar virou **inventar**. Sem IPC e sem cache de proposito -- a funcao e chamada
de forma sincrona pelo `mostrarLigacoes()`, e uma fonte assincrona forcaria invalidacao em `arquivar`,
`arquivarVarias` e na faxina, tres pecas moveis para um tooltip. **O `atualizarDica` do `casca.js` NAO
mudou**: aquele campo ainda usa `claude -w`, onde o branch realmente e `worktree-<slug>`.

### O que o app NAO faz

- **Nunca clona repositorio** a pedido da rede. Repo desconhecido e 404 mais um toast nomeando o repo.
- **Nunca toca no estado da issue**: atribuicao, coluna, comentario na PR e `PullRequestLink` sao todos
  do Flow, que ja cuida disso sozinho.
- **Nunca envia o prompt.** Se tudo falhar, o pior resultado e texto visivel parado na caixa de
  entrada -- a mesma propriedade que o digito `1` da aprovacao tem.
- Limite de ritmo (6 aceitos em 10s) mais teto de fila de 8: uma rajada de partidas e exatamente o que
  a fila da Fase 6 existe para evitar, e isto e um jeito novo de produzir uma **de fora da maquina**.

### Os testes

`npm run teste:abrir` roda em **Node puro** e cobre parse, normalizacao de remote, resolucao (fork com
`upstream`, dois clones -> ambiguo), allowlist, o prompt e o teto, a mecanica de branch com git de
verdade num repositorio descartavel -- e o **roteador HTTP**, subido numa porta efemera.

`npm run teste:abrir-ui` faz o caminho inteiro contra o app do `npm run dev`, **sem invocar o
Claude**: o `montarComando` e trocado por `echo claude` pelo CDP, de fora, e como o `comPrefill` so
exige a palavra `claude` no comando, o shell ecoa exatamente o que o CLI receberia. Dai da para
**decodificar o base64 do buffer** e provar que o prompt chegou ao PTY, em vez de supor.

## Ligar sessoes entre repositorios

`src/janela/ligacoes.js`. Uma feature que atravessa repos (backend num, frontend noutro) vira duas
sessoes que enxergam o codigo uma da outra, via `--add-dir` / `/add-dir` do proprio Claude Code.

**Tres regras medidas contra o CLI 2.1.220, nao presumidas:**

1. **Escrever `"texto\r"` de uma vez NAO envia nada para a TUI do Claude.** O CR vira quebra de linha
   e o texto fica parado na caixa de entrada — comportamento de colagem. Tem de digitar, esperar
   ~700ms, e mandar o `\r` separado. E o que `enviarLinha()` faz, e vale para qualquer injecao futura
   (o extra de "colar prompt em varias sessoes" vai precisar da mesma coisa).
   Com o `cmd.exe` funciona de qualquer jeito, porque ele nao e TUI — por isso o `comandoInicial`
   nunca sofreu com isso.
2. **`/add-dir` abre um prompt de confirmacao** ("Add directory to workspace") com tres opcoes. Sem
   responder, a ligacao nao acontece. O app responde a opcao 1 (*this session*), **nunca** a 2
   (*remember*), que mudaria estado alem da sessao sem o usuario ter pedido.
3. **Lancar com `--add-dir` NAO pede confirmacao.** Por isso sessao nova ja nasce ligada e so a
   sessao viva precisa da danca acima.

Detalhes que decidem correcao:

- **Ligacao e entre PASTAS, nao entre ids de painel.** Id e efemero (`p1-msn...` muda a cada
  abertura); pasta sobrevive ao fechar e reabrir, e e o que o `--add-dir` consome.
- `comAddDir` insere a flag **depois de `claude` e antes dos argumentos** (`cls && claude --add-dir
  "..." -w feat`), com o caminho **entre aspas** — `C:\Program Files\...` sem aspas viraria dois
  argumentos.
- **Mutua entre painéis, so de ida para projeto sem painel**: nao ha sessao do outro lado para
  receber a contrapartida, e o seletor diz isso na etiqueta.
- **Nao existe `/remove-dir`**: desligar limpa o registro dos dois lados, mas a sessao em andamento
  so perde o acesso ao reiniciar. A interface avisa em vez de fingir que sumiu.
- Ler o buffer do terminal para achar o prompt de confirmacao e uma excecao consciente a regra de
  nunca interpretar bytes do Canal 1 — e nao e status, e uma interacao pontual que o proprio app
  acabou de provocar. Se o texto mudar, o pior caso e um Enter sobrando numa caixa vazia.

**O registro so existe depois de o CLI concordar** — e este era o defeito relatado como "nao esta
ligando". Antes `ligar()` gravava `p.ligacoes` **antes e independentemente** do lado do CLI, e
descartava o resultado. Falhou? O registro ficava, o seletor ja mostrava "desligar", e a proxima
tentativa caia no `novo === false` e **nao mandava nada**: a falha virava permanente e sem saida pela
interface.

- Sessao viva grava **so depois** de a sessao responder; painel dormindo grava sem aplicar (a flag
  entra na proxima partida) e o toast diz isso.
- Falha deixa a ligacao **pendente**, e o seletor troca o botao para **aplicar** — e o que devolve a
  chance de tentar de novo. O campo e **`p.ligacoesPendentes`**, e o nome comprido e cicatriz: ele se
  chamava `pendentes`, que **JA EXISTIA no Painel** guardando os `Uint8Array` de saida de painel fora
  da vista (Fase 6.1), com `pendentesBytes` contando o total. Uma ligacao que falhava empurrava uma
  **string** naquele array sem mexer no contador, e o `descarregarPendentes()` seguinte alocava um
  buffer menor que o conteudo e fazia `junto.set(string, off)`: bytes viravam zero, e o offset podia
  estourar com `RangeError`. O sintoma seria a saida de OUTRO painel — um que estivesse rolado para
  fora da tela — voltando corrompida, longe o bastante da causa para custar uma tarde. Ele tambem
  passou a ir para o `sessao.json`: sem isso, reabrir o app transformava toda ligacao pendente em
  "aplicada" na interface, e o botao de tentar de novo sumia.
- A leitura do buffer olha so o que chegou **depois** do envio: o `textoDoBuffer()` inclui o
  scrollback, entao uma confirmacao de dez minutos atras casava na primeira volta e o app disparava
  um Enter no que estivesse na tela. Na pratica a **segunda** ligacao de uma sessao nao fazia nada e
  reportava sucesso.
- Toast em toda recusa, e portao por status: em `esperando` o app **recusa** escrever, porque o
  caminho seria digitado dentro do seletor de permissao — que responde a digitos.
- Medido no spike: **o Enter confirma o `/add-dir`** (diferente do prompt de permissao, que exige o
  digito), e as opcoes sao `Yes, for this session` / `Yes, and remember this directory`. A marca
  `Add directory to workspace` esta certa — confirmada como o `title` do dialogo no binario. O que
  falhava era a leitura, nao a marca (ver a secao sobre `isWrapped`).

## Sobreviver ao fechar e reabrir (Fase 7)

`src/main/sessao.js` grava o arranjo em `~/.orquestrador/sessao.json` (feature, cwd,
`comandoInicial`, ordem). `src/main/arquivo.js` concentra a gravacao atomica (`.tmp` + `rename`) que
antes existia so no `projetos.js` — duplicar isso em dois lugares e o tipo de coisa que diverge em
silencio.

- **Nao mantem processo vivo com o app fechado.** A spec e explicita: isso viraria servico em
  segundo plano, com processo orfao e sessao zumbi. A SAIDA, essa passou a ser guardada na Fase 10.5
  (as ultimas 500 linhas, num arquivo a parte) -- ver "A saida dos painéis sobrevive ao reinicio".
- **Painel restaurado volta dormindo**, com botao de retomar. Religar seis sessoes sozinho no
  arranque e caro e ninguem pediu. O botao "retomar todas" existe porque a fila da Fase 6 espaca as
  partidas.
- Quem sabe o arranjo e a **janela**, nao o processo principal: painel dormindo nao tem PTY e
  portanto nao aparece em `terminais`. O renderer manda um retrato a cada mudanca, com debounce de
  500ms, mais uma gravacao imediata no `beforeunload` (fechar dentro da janela do debounce perderia
  justo o arranjo que voce acabou de montar).
- **`restaurarSessao` roda no evento `load`, nao no carregamento do script.** `grade.js` e avaliado
  antes de `lateral.js`; restaurar direto deixava `window.OrqLateral` indefinido, os painéis
  restaurados nao entravam na lista de sessoes e o botao "retomar todas" nunca aparecia.
- Painel dormindo **nunca pega vaga de WebGL** — cinco painéis restaurados nao podem tomar as vagas
  dos que voce esta usando.
- Pasta que sumiu (worktree arquivado com o app fechado) volta como indisponivel, com "remover" no
  lugar de "retomar": abrir PTY ali so produz erro cru de spawn.

**Fechar com sessao rodando pede confirmacao**, dizendo quantas serao interrompidas. A trava
`fechamentoAutorizado` existe porque o `quitAndInstall` do updater tambem fecha a janela — sem ela,
aplicar atualizacao pediria confirmacao no meio do reinicio.

## Grade rolavel, painel invisivel e fila de partida (Fase 6)

- **A grade rola** (`grid-auto-rows: minmax(220px, 1fr)` + `overflow-y: auto`). Antes usava
  `overflow: hidden` com `1fr` puro, e 16 painéis viravam faixas de ~110px. E este e o pre-requisito
  do item 6.1: sem rolagem, **nenhum painel ficava fora da tela** e o `IntersectionObserver` nao
  teria o que observar.
- **Painel fora da vista nao desenha**: os bytes vao para um buffer de 200 KB e sao escritos de uma
  vez quando ele volta. O corte descarta **pedacos inteiros** do inicio, nunca por offset de byte --
  cortar no meio de um `Uint8Array` parte sequencia UTF-8. `painel.descartadosBytes` conta o que foi
  jogado fora, e e por ele que o teste prova que o corte aconteceu (inferir por numero de linha da
  falso negativo quando a enchente para antes de encher o buffer).
- **O orcamento de WebGL segue a visibilidade**, nao so o `ordemDeUso`. Com grade rolavel, um painel
  focado ha tres minutos e fora da vista seguraria uma vaga enquanto um painel que voce esta olhando
  desenha em canvas.

### O ganho real do 6.1 nesta maquina, medido

Com 8 painéis cuspindo log, metade rolada para fora:

| | todos a vista | metade fora |
|---|---|---|
| renderer | 0,34% | **0,16%** |
| principal | 13,83% | 12,23% |

O renderer de fato **cai pela metade**, como a spec promete. So que ele e 0,3% de uma maquina de 12
nucleos: o ganho absoluto e de ~0,2 ponto percentual. **O custo do app sob carga esta no processo
principal lendo o ConPTY, nao no desenho.** O valor do 6.1 aqui e memoria e escala (painel fora da
vista nao segura contexto WebGL nem cresce buffer), nao CPU. Nao vale "otimizar o render" de novo.

### Fila de partida (`src/janela/fila.js`)

Teto de 4 sessoes com bolinha verde; acima disso o comando fica retido e o painel mostra `na fila`.

- **Uma sessao recem-partida so vira 'rodando' quando o hook reporta**, cerca de um segundo depois.
  Sem contabilizar esse intervalo (`partindo`), liberar UMA vaga esvaziava a fila INTEIRA -- a cada
  volta do laco a conta ainda dizia que havia espaco. Era exatamente a rajada que o teto existe para
  evitar, e foi o teste que pegou.
- **Nada pode ser retido para sempre**: escape por tempo (60s), escape manual (clicar na etiqueta), e
  a partida so segura vaga por 8s sem confirmacao. Sem hooks instalados nenhuma sessao reporta
  `rodando`, e esse prazo de 8s vira o proprio espacamento entre partidas.
- `liberarItem` executa **sempre**. Condicionar a existir o objeto do painel fazia o comando ser
  descartado em silencio: a sessao nunca comecava e nada explicava por que.

## Worktrees: listar, retomar e arquivar

`src/main/worktrees.js`. Mecanica real do `claude -w`, medida contra o CLI 2.1.220 e nao presumida:

```
worktree <projeto>/.claude/worktrees/feat-x
branch   refs/heads/worktree-feat-x
locked   claude session feat-x (pid 24172 start 639219707467220630)
```

- **O Claude tranca o worktree e grava o PID da sessao no motivo do lock.** E dai que sai o sinal
  mais util do modulo: PID vivo (`process.kill(pid, 0)`) significa "aberto agora"; PID morto
  significa lock orfao, que e justamente o lixo a limpar. Worktree trancado **recusa**
  `git worktree remove`, entao arquivar exige `unlock` antes — e so quando o lock e comprovadamente
  orfao.
- **`git branch -d` minusculo, NUNCA `-D`.** O `-d` se recusa a apagar branch com commit nao
  mesclado, e essa recusa e a ultima rede antes de perder codigo.
- **`arquivar` revalida tudo na hora**, ignorando o que a interface achava: a lista da tela pode ter
  minutos e uma sessao pode ter subido nesse meio tempo.
- **Nenhum caminho de recusa pode deixar residuo.** Se o `remove` falhar depois do `unlock`, o
  worktree e retrancado — meio-arquivamento silencioso e pior que nao arquivar.
- Quatro portoes antes de apagar: sessao viva, alteracao sem commit, commit fora da base, e painel
  deste app aberto na pasta (`terminais.cwdDe`). Cada recusa diz **qual** deles impediu — um "nao
  deu" generico obrigaria a ir descobrir no terminal, que e o que este app existe para evitar.
- **Os portoes sao todos LOCAIS: `push` nao libera nada.** Nao ha nenhuma checagem de remoto no app;
  o portao e `git log <base>..<branch>`. Branch com push e sem merge na base **e recusado**, e nada
  aqui apaga branch remoto. Quem libera e o merge na base.
- **Arquivo IGNORADO pelo git some junto, e nenhum portao via isso.** `git status --porcelain` nao
  lista ignorado, e `git worktree remove` apaga sem reclamar — o `.env` ia embora em silencio, e e
  este mesmo modulo que incentiva copia-lo para dentro do worktree pelo `.worktreeinclude`. Agora
  `ignorados()` (`git ls-files --others --ignored --exclude-standard`) entra no `listar()` e o
  dialogo **nomeia** o que vai apagar. Nao bloqueia: so para de apagar calado.
- **Fechar o painel nao apaga NADA.** `destruir()` mata a arvore de processos e limpa a tela; nao ha
  uma chamada de filesystem ou git em todo esse caminho. Apagar exige o `×` da linha do worktree, com
  dialogo cujo padrao e Cancelar.
- Todos os comandos usam `execFile` com argumentos em **array**: os caminhos vem do usuario e podem
  conter espaco ou `&`.

### A faxina (`limpeza.js`), e por que ela precisou existir

A consequencia honesta do item acima: pasta, branch **e o lock com o PID ja morto** ficam no disco
para sempre. Cada worktree e um checkout inteiro, com `node_modules` proprio — uma feature por dia
vira alguns GB por semana que ninguem ve, porque o unico caminho para limpar era o `×` de uma linha
dentro de um card expandido, uma por vez. Foi relatado como pergunta: *"com o tempo nao vai encher o
computador?"*. Vai.

`src/janela/limpeza.js` e a **mesma acao em lote**, com o que interessa na frente. O que ela NAO faz
e igualmente importante: **nada automatico**. Continua valendo a regra da casa — so apaga por clique
explicito, e com o dialogo nativo nomeando o que vai embora, inclusive os arquivos que o git ignora.

- **`candidata` e derivado, nao regra nova.** Sai de `podeArquivar(wt).pode`, dentro do `listar()`.
  Reimplementar o criterio na tela era o caminho curto para a lista dizer uma coisa e o clique fazer
  outra.
- **`tamanhoDe()` e assincrona e fica FORA do `listar()`.** O `listar()` e sincrono e roda ao
  expandir um projeto; somar bytes de um checkout com `node_modules` sao dezenas de milhares de
  `stat`. Medido aqui: 10.091 arquivos e 5,6 GB em **270ms** com os `stat` em lote por diretorio —
  rapido, mas nao a ponto de merecer entrar no caminho sincrono. Tem teto de tempo, e o parcial se
  declara (`≥ 400 MB`) em vez de mentir para baixo.
  - O corte usa `Date.now() >= limite`, e nao `>`: com teto zero o certo e nao varrer nada e se
    declarar parcial. Com `>`, uma pasta pequena varrida dentro do mesmo milissegundo voltava
    `parcial: false` para um teto que nao permitia trabalho nenhum. Foi o teste que pegou.
- **`ultimoCommit` e a data do COMMIT, nunca o `mtime` da pasta.** Um `npm install` ou um build
  reescreve arquivo e faria uma worktree parada ha um mes parecer de hoje.
- **Lote nao e um laco de `arquivar`.** `triarLote()` separa apto de recusado ANTES de perguntar (o
  dialogo tem de listar o que vai acontecer de verdade), e `arquivarVarias()` executa **em
  sequencia** — sao varios comandos git no mesmo repositorio, e o git nao gosta de concorrencia no
  index. Cada `arquivar` revalida tudo por dentro, entao uma sessao que suba no meio do lote ainda
  encontra portao fechado. Uma recusa no meio **nao derruba as outras**, e volta com motivo: mesma
  razao pela qual `projetos.adicionarVarios` existe.
  - As duas ficam no **modulo**, e nao no handler, porque handler de IPC nao da para testar em Node
    puro. O `index.js` so acrescenta o portao que so ele conhece (painel aberto na pasta) e o
    dialogo.
- **Impedida aparece na lista, desmarcada e travada.** Some-la esconderia justamente a worktree que
  voce quer entender por que nao sai.
- O contador no card (`N worktrees · N prontas para arquivar`) e o que transforma "nunca lembro de
  limpar" em "da para ver que esta sujo".

### O lote era QUADRATICO, e o sintoma foi "a aplicacao crashou"

Relatado assim: limpar umas dez worktrees de um projeto funcionou, e o app morreu no fim. **Nao era
crash.** `arquivar()` chamava `listar(projeto)` para achar o alvo (`worktrees.js`), e `listar()`
dispara `2 + 4N` comandos git **sincronos**. Num lote, cada item relia o projeto inteiro:
`Σ(6+4k)` — 34 comandos com 3 worktrees, **280 com 10**. Somando a triagem, a abertura da tela e o
pos-lote, dava **~379 comandos sincronos**, e o processo principal ficava **20-60s sem responder**:
sem IPC, sem hooks aceitos, e o Windows oferecendo fechar a janela que nao responde.

Tres consertos, e o primeiro e o que importa:

- **`lerUma(projeto, caminho)`, 3 comandos em vez de 42.** `podeArquivar` le **so campos do alvo** —
  conferido campo a campo —, entao revalidar o projeto inteiro nunca foi necessario. A invariante
  ("`arquivar` revalida tudo na hora") e sobre **frescor**, e continua de pe: o teste tranca a
  segunda worktree com PID vivo **entre** a triagem e a execucao e exige a recusa. Receber o objeto
  ja triado, ou memoizar o `listar` por lote, foram **recusados** — os dois congelam o mundo no
  instante da triagem, que e exatamente o cenario que o portao existe para pegar.
- **Git assincrono no caminho de ESCRITA** (`gitLento`). Ceder o loop so entre itens nao resolveria:
  o comando caro e o `worktree remove` apagando `node_modules`. `listar()` continua sincrono — e o
  que mantem `teste:worktrees` rodando em Node puro, sem app. A sequencialidade continua de
  proposito (`for` com `await`, nunca `Promise.all`).
- **`timeout` no `git()`**, que nao existia: 15s para leitura, 120s para `worktree remove` (apagar
  5 GB legitimamente passa de 15s, e matar no meio deixa o meio-arquivamento que este modulo
  proibe). **Timeout chega com `err.stderr` VAZIO**, e a recusa saia como
  `"Nao consegui remover o worktree: "` — frase cortada. `motivoDoErro` traduz.

Medido pelo teste, que conta spawns de git e falha se o custo voltar a crescer: **lote de 5 passou
de 90 para 31 comandos**, e o `teste:worktrees-ui` prova que `cdp.avaliar('1+1')` responde em **1ms**
no meio do lote.

Junto vieram: `worktree prune` **uma vez por lote** em vez de uma por item; progresso na tela
(`worktrees:progresso`, com o callback no MODULO e nao no handler, porque handler de IPC nao se
testa em Node puro); `try/finally` no `arquivarMarcadas` (sem ele, qualquer rejeicao do main deixava
o botao preso em `arquivando…` **para sempre**, e era por ai que toda excecao virava "travou" na
tela); e o pos-lote deixou de chamar `abrir()`, que **reabria o overlay ja fechado com Esc**.

### `dentroDe`, e a rede de seguranca que faltava

- **O portao de painel aberto comparava caminho EXATO.** Painel aberto em `<worktree>/src` passava, e
  o `worktree remove` apagava a pasta debaixo do terminal de alguem. `dentroDe(pai, filho)` exige
  `pai + separador` — sem isso `wt-auth` casaria com `wt-auth-refresh`.
- **Nao existia `uncaughtException` nem `unhandledRejection` em todo o `src/`.** Este processo
  hospeda as sessoes: quando ele morre, todas morrem junto. O caminho mais exposto era o
  `setImmediate` do `eventos.js`, que roda para **todo hook que chega** e nao tinha guarda nenhuma —
  um throw ali matava o app em silencio. Agora sao duas camadas (a global no `index.js`, e um
  `try/catch` dentro do `setImmediate`, que e o unico lugar que sabe QUAL hook quebrou), e as duas
  so **logam**. Nunca dialogo: excecao que se repete viraria fila de modais em cima de sessoes
  rodando. O custo assumido — rede global mascara defeito — e mitigado pelo prefixo
  `[falha-contida]` e pela stack inteira no log.

**Retomar** abre painel na pasta do worktree com `cls && claude -c`. Sem fallback de proposito:
medido, `claude -c` num diretorio sem conversa anterior sai com codigo **0** e simplesmente abre
sessao nova, entao um `|| claude` nunca dispararia.

**`.worktreeinclude`**: o worktree e um checkout limpo, entao arquivo ignorado pelo git nao vai
junto e a aplicacao nao sobe la dentro — o sintoma e a feature nova parecer "quebrada" sem motivo.
O app detecta arquivos de ambiente que existam **e** estejam ignorados (`git check-ignore`) e oferece
criar o arquivo, sempre com dialogo: e um arquivo novo no repositorio do usuario.

## Uma faixa de portas por painel

Isolar arquivos em worktree nao basta: duas features do mesmo projeto rodando `npm run dev` disputam
a mesma porta e a segunda morre com `EADDRINUSE`. `src/main/portas.js` reserva **5 portas livres
consecutivas por painel** a partir de 3100 e injeta no ambiente do PTY.

- **Livre e testado com `listen()` de verdade**, nao com uma lista interna de "ja entreguei" — um
  processo de fora pode estar segurando a porta, e e justamente esse o caso que mata o dev server.
- O socket de teste fecha na hora (quem precisa escutar e o dev server). Sobra uma janela de corrida
  minima; a contabilidade por painel garante o que importa, que e nunca entregar o mesmo bloco duas
  vezes.
- Base 3100 foge do 3000/3001 do Next e do 5173 do Vite.
- Cinco portas porque `turbo run dev` sobe varios apps de uma vez, e uma so recolocaria a colisao.
- Reservar acontece **antes** de criar o PTY: a variavel tem de existir desde o nascimento do
  processo, senao o dev ja subiu na porta errada.

Variaveis exportadas: **`PORT`** (a convencao que Next, Nest e Express leem sozinhos), `ORQ_PORTA`
(nome explicito) e `ORQ_PORTAS` (o bloco inteiro, separado por virgula).

**Metade do trabalho fica no outro repositorio** — o app garante a porta, mas o projeto precisa
le-la:

| Stack | O que fazer |
|---|---|
| Next | `next dev` sozinho ja respeita `PORT`. Uma flag `-p 3001` fixa no script **vence a env** e precisa sair. |
| Vite | Ignora `PORT`. Use `vite --port %PORT%` no script, ou `server: { port: Number(process.env.PORT) \|\| 5173 }` no `vite.config`. |
| Nest / Express | Garantir `app.listen(process.env.PORT ?? 3000)`. |
| Turborepo | Cada app pega uma posicao de `ORQ_PORTAS`. |

## Abrir o terminal do projeto, sem o Claude

Botao **Abrir terminal** no dialogo de abrir projeto (`escolha-sessao.js`). Abre um painel na pasta
e nao manda comando nenhum -- dev server, `git log`, o que for, sem gastar token.

- **Nao ha caminho novo de criacao de painel.** O "Painel avulso" ja criava painel sem
  `comandoInicial`, e `grade.js` so envia comando quando existe um; o "Retomar" ja provava que
  trocar o `comandoInicial` basta. Isto e a mesma costura com comando nenhum.
- **`{ terminal: true }` e SENTINELA, nao `comandoInicial: ''`.** A conta em `abrirProjeto` e
  `comandoInicial || montarComando(...)`, entao string vazia cairia de volta no padrao e o Claude
  subiria assim mesmo.
- **O dialogo passa a aparecer SEMPRE.** Antes ele tinha um atalho para zero conversas, com a
  justificativa de que "pergunta sem alternativa e so um clique a mais". Ela caiu quando passou a
  existir alternativa mesmo sem conversa nenhuma. Com `quantas === 0` o que sai e o **Retomar**.
- **Quem ja escolheu continua sem dialogo**, de proposito: a paleta e o botao "Nova sessao" chamam
  `abrirProjeto` direto. Parece inconsistencia e nao e.
- **O campo se chama `tipoPainel`, e o nome comprido e cicatriz.** `c.tipo` JA EXISTIA no card da
  lateral guardando o tipo da ESPERA que vem do hook (`permissao`/`ocioso`), e `definirStatus` o
  reescreve a cada diff do Canal 2 -- o painel de terminal virava sessao comum no primeiro status
  que chegasse, e a lateral voltava a dizer "trabalhando". Mesma familia do `ligacoesPendentes`.
  Foi o teste que pegou.
- **Sem a marca, a bolinha MENTE.** `index.js` marca todo painel novo como `rodando`/"shell aberto"
  e, sem hooks falando por ele, um shell fica **verde para sempre** dizendo "Claude trabalhando".
  Isso ja acontecia com o Painel avulso; a diferenca e que agora seria o caso comum. Dai o rotulo
  fixo **terminal**, a bolinha neutra, e ficar **fora da `filaAtencao()`** -- nao ha hook que o
  deixe amarelo, entao ele nunca deveria disputar o Ctrl+Enter.
- **Ele persiste**: `tipoPainel` entra no `retratoSessao()` e nas listas brancas de `sessao.js` e
  `layouts.js` (as duas normalizam e descartariam campo desconhecido). Sem isso o terminal voltava
  como sessao dormindo esperando `claude`.
- A fila de partida (Fase 6) ja o ignora de graca: sem `comandoInicial` nao ha o que reter.

## Cadastro de projetos

Lista de pastas salva em `~/.orquestrador/projetos.json` (a env `ORQ_DADOS` reaponta o arquivo — e o
que impede os testes de mexerem na lista real). Clicar num projeto abre painel na pasta e manda
`cls && claude` sozinho.

- **`cls && claude`, nao `cls; claude`.** O shell do app e o `cmd.exe`, onde `;` nao separa comandos
  (isso e PowerShell). O `cmd.exe` custa dezenas de ms para abrir contra centenas do PowerShell, e e
  o que segura a meta de abertura.
- **O nome da feature e sanitizado antes de virar comando** (`slugFeature`). Ele vai para dois
  destinos perigosos ao mesmo tempo: uma linha de comando de shell (`feat & shutdown -s` executaria
  o segundo comando) e um nome de branch do git (que rejeita espaco, `~`, `^`, `:`). Sobra so
  `[A-Za-z0-9._-]`.
- **Projeto sem `.git` nunca recebe `-w`** — `claude --worktree` falha fora de um repositorio e o
  usuario so veria um erro cru. A deteccao e refeita a cada leitura da lista, porque uma pasta pode
  virar repositorio depois de cadastrada.
- **`projetos:adicionar` recebe o caminho pronto**, sem abrir dialogo por dentro: separa a escolha da
  gravacao e e o que torna o fluxo testavel, ja que o CDP nao dirige dialogo nativo do Windows.
- **Importar em lote nao e `adicionar` num laco.** `adicionar` **lanca** quando a pasta nao existe, e
  um caminho torto derrubaria a importacao inteira; e `gravar()` reescreve o arquivo todo, entao N
  projetos seriam N ciclos de escrita atomica. `adicionarVarios` acumula, grava **uma vez**, e devolve
  `{ novos, jaExistiam, recusados }` — cada recusa com motivo, em vez de uma excecao. Um toast so com
  o resumo: o toast e um de cada vez, e N deles se atropelariam.
- **A faixa de portas do lote sai de `proximaFaixa()`**, o proximo bloco de 100 livre a partir de
  3100. As tres faixas fixas do modal servem para cadastrar um projeto; dez de uma vez nao cabem
  nelas.
- **`app:escolherPastas` e handler SEPARADO do `escolherPasta`**, e nao um parametro nele: o "Painel
  avulso" depende do contrato de string unica, e trocar o retorno para array quebraria aquele caminho
  em silencio.
- **Clicar num projeto com conversa anterior pergunta** antes de abrir: sessao nova, ou retomar. O
  "retomar" e `cls && claude -r`, que abre o **seletor do proprio Claude** dentro do painel — o app
  nao precisa saber id de sessao nenhum. A contagem sai de
  `~/.claude/projects/<caminho-codificado>/*.jsonl`, com a codificacao trocando `:`, `\`, `/` e `.`
  por `-` (conferida em 19 pastas reais). Isso e layout **interno** do CLI: se mudar, a contagem vira
  zero e o app so deixa de oferecer o retomar — degrada sem quebrar. Worktree tem pasta propria,
  entao a contagem de um projeto nao inclui as conversas das worktrees dele.

## A cor do projeto, e o tom da worktree

`tintaDe()` em `projetos.js` sorteia entre `--proj-1..10` (`estilo.css`), **paleta propria**. Antes a
lista era `['var(--acc)', 'var(--info)', 'var(--warn)', ...]`: um projeto podia nascer com a cor de
"rodando" e outro com a de "esperando", e cor que significa duas coisas nao significa nenhuma.

- **A faixa vai no FRAME do painel** (`.painel-tinto::before`), e nao dentro da pill: abaixo de 260px
  de largura o `@container` esconde a pill inteira — justamente quando ha muitos painéis e
  identificar e mais dificil.
- **Nao pode ser `border-color`**: a borda do painel ja carrega foco (`--acc`), esperando
  (`--warn-linha`) e alvo de arrasto.
- **Worktree e a mesma cor mais clara** (`color-mix` contra `--bg1`, em `tintaDaPasta`), e nao uma
  cor diferente: `api` e `api/auth-refresh` tem de se ler como parentes. Quem distingue os dois e o
  `dentro` que `projetoDe()` passou a devolver.
- **Sortear e estavel, mas nao distinto.** Com dez tons, duas pastas caem na mesma cor cedo ou tarde
  — foi relatado. Duas respostas: projeto novo nasce com a cor **menos usada** (`proximaCor()`, no
  processo principal, e o lote de importacao conta os que ele mesmo acabou de criar), e da para
  escolher a mao pelo "Cor e ícone…" do `⋯`/botao direito do projeto (`cor-projeto.js`; o
  icone em si abre sessao desde 17/12/2026 -- ver "As acoes da linha do projeto"). O que se guarda no
  `projetos.json` e o **indice** 1..10, nunca o valor: o token e quem decide o tom em cada tema, e um
  `#a78bfa` gravado ali ficaria errado no tema claro para sempre. Sem `cor` valida, volta ao sorteio.
- **Chip vazio nao e chip.** `.projeto-marca` e criada SEMPRE e so recebe texto em dois ramos
  (`sumiu`, `sem git`) — sem `else` e sem guarda no append. Com `border` e `padding`, o vazio virava
  uma pilula de ~12x4px na linha de **todo projeto saudavel**, mais os dois `gap: 9px` em volta.
  Resolvido com `.projeto-marca:empty { display: none }`, e nao com uma condicao no append: a regra
  vale para qualquer ramo futuro, e `:empty` (0,2,0) vence `.projeto-marca` (0,1,0), sobrevivendo a
  alguem acrescentar `display` ao bloco de cima — que e a armadilha n1 deste arquivo.
- **`.projeto-expandir` media ~14x11px**, contra os 24x24 da WCAG 2.2 — era o menor alvo de clique da
  lateral, e o relato foi "precisa clicar muito exatamente no icone". Hoje ele e uma caixa de 24x24
  dentro do `.projeto-acoes` (ver abaixo), que e absoluto: as margens negativas e o
  `visibility: hidden` que o mantinham no fluxo sem crescer a linha deixaram de ser necessarios. O
  `teste:projetos` continua medindo o 24x24 e a coluna do `.projeto-tinta` dos projetos com e sem git.

- Um botao de TEXTO nao pode ter id terminado em `-fechar`: existe uma regra generica
  `[id$="-fechar"]` para o `×` dos overlays (26x26 e `margin-left: auto`), e o botao sai deformado e
  fora da caixa. Aconteceu com o "Fechar" deste modal.
- **O cartao da lateral ganhou a cor** — ele nao tinha identidade de projeto nenhuma, so status.
- **`projetoDe()` passou a normalizar `\` e `/`.** Sem isso o mesmo caminho vindo por outra rota
  (o git imprime com barra normal; um dialogo devolve com barra invertida) deixava de casar, e o
  projeto sumia sem erro nenhum — o defeito aparecia como "a cor nao aplicou".
- `mostrarProjeto()` **limpa** o estilo quando nao ha projeto: antes o inline ficava para sempre, e
  descadastrar um projeto deixava a cor dele no painel.

### As acoes da linha do projeto (17/12/2026, testado antes numa janela a parte)

- **As acoes ficam POR CIMA do fim do nome** (`.projeto-acoes`, `position: absolute`, com degrade do
  fundo da linha). Antes o `+` e o `×` tinham `opacity: 0` em fluxo e, com a seta, reservavam
  ~88px invisiveis em toda linha: o nome era cortado num espaco vazio. O degrade termina em
  `--fundo-linha`, que acompanha o hover -- sem isso o grupo vira uma caixa visivel.
  Projeto expandido e parado mostra so o `▾`, para dar para fechar.
- **O icone do projeto abre sessao**, como o resto da linha (o clique sobe para ela; o `<button>`
  fica pelo foco de teclado no trilho). Ele abria "Cor e ícone", e no trilho recolhido era a unica
  coisa clicavel: pelo trilho nao havia como abrir sessao.
- **Cor, scripts, copiar caminho e remover moram no `⋯`** e no **botao direito** da linha (o mesmo
  `itensDoMenuDoProjeto`); o botao direito e o caminho que sobra no trilho. O `×` saiu da linha:
  remover ficava a um clique errado do `+`. A cor tambem esta na paleta e em Configuracoes.
- O `perigo` do `OrqMenu` nunca saia vermelho (a regra era `.menu-sessao`, e o menu e
  `.menu-acoes`); o "Fechar painel" do menu da sessao passou a sair vermelho junto.

## Ficar em dia com o remoto

`worktrees.situacaoRemoto/buscar/atualizar`. O caso que motivou: o merge acontece **no servidor**
enquanto a sessao trabalha isolada numa worktree, e o checkout principal envelhece sem nada avisar —
invisivel por construcao, porque `baseBranch` e sempre a ref local e nenhum comando do app tocava a
rede.

- **Git de rede tem caminho PROPRIO** (`gitDeRede`), e nao o `git()` de sempre: aquele e
  `execFileSync` e **bloqueia o processo principal** — um remoto lento congelaria a janela inteira.
- **Proibido perguntar.** `GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never`: o Git Credential Manager
  abre JANELA pedindo senha, e uma busca de fundo nao pode virar dialogo do nada nem esperar para
  sempre. Sem credencial, falha calado — mesma politica do updater.
- **Atualizar e sempre `merge --ff-only`**, por clique. Fast-forward nao cria merge nem conflito;
  quando nao da, o git recusa e a recusa vira uma linha (as cinco `hint:` dele nao cabem num toast).
- **O portao de arvore suja conta so arquivo RASTREADO** (`--untracked-files=no`): um `.env` ou um
  `dist/` parado na raiz nao impede fast-forward nenhum, e recusar por causa deles seria recusar
  quase sempre.
- A busca periodica fica em **10min, primeira depois de 20s, so com a janela visivel**, e nunca no
  ritmo do `metricas.js` — rede a cada 2s contraria a meta de consumo parado.
- `atrasDaBase` por worktree e o outro lado da mesma conta: a base andou e a worktree ficou.

### O relogio da busca mudou de processo, e nao foi encurtado

Relatado como "as vezes demora a aparecer o botao de pull". **Nao era o intervalo.** O relogio vivia
no RENDERER (`projetos.js`) e tinha tres defeitos somados:

1. `if (document.hidden) return;` **pulava o tique sem reagendar**, com o `setInterval` seguindo
   correndo — um tique perdido custava **dez minutos inteiros**, e abrir o app minimizado jogava fora
   o dos 20s: o primeiro fetch real so saia em **10min20s**;
2. nao havia gatilho nenhum alem do proprio relogio. Expandir um projeto **nao** buscava, e nao havia
   botao manual;
3. a rede era gasta com TODOS os projetos e **o resultado era jogado fora para os fechados** — o
   aviso so era desenhado no card expandido.

`src/main/remoto.js` e o `uso.js` aplicado a isso: `aoVoltar` em `show`/`restore`/`focus`, piso de
60s por projeto, coalescencia por caminho, retentativa unica, e **push** `git:estado` em vez de pull.

- **O relogio TEM de ficar no main**: o renderer nao tem os eventos da `BrowserWindow`, o aviso
  precisa chegar em projeto FECHADO (o que exige push de qualquer jeito), e recarregar o renderer
  zerava o relogio. Ele nao vai dentro do `worktrees.js` porque aquele e **Node puro sem Electron**,
  e e o que permite `teste:worktrees` rodar sem app.
- **Concorrencia 3 nao contraria "o git nao gosta de concorrencia"** — aquela regra e sobre o MESMO
  repositorio, e a coalescencia garante que um repo nunca tem dois `fetch` no ar. Pior caso por ciclo
  caiu de N x 20s (2min com 6 projetos e um remoto morto) para ~40s.
- **`MS_ENTRE` fica em 10 minutos.** Os dois casos reais sao "abri o app agora" e "voltei para a
  janela agora", e os gatilhos resolvem ambos em segundos. Encurtar multiplicaria os `fetch` de fundo
  sem tocar no que doia.
- **Expandir busca, mas FORA do `Promise.all`** — disparado e esquecido. A invariante continua
  valendo: desenhar o card nunca depende de internet; o push corrige a tela quando o fetch voltar.
- **O aviso de atraso saiu para a LINHA do projeto** (`.projeto-atras`, `↓ N`), ao lado da
  `.projeto-marca`. Clicar EXPANDE o card em vez de atualizar: `--ff-only` e seguro, mas um chip de
  20px rodando merge no checkout de alguem e surpresa, e o card aberto e onde a frase inteira
  explica o que vai acontecer.
- **Ganho colateral grande:** cada ciclo chamava `carregarDetalhes` por projeto aberto, e cada uma
  disparava um `worktreesListar` **sincrono**. Com 6 projetos e 1 expandido com 10 worktrees, o ciclo
  caiu de **83 spawns (77 sincronos, ~4,6s de main travado) para 24 (18 sincronos, ~1,1s)**.
- O `ehRepositorio` que abria o `buscar()` saiu: era um comando sincrono por projeto, a cada ciclo,
  para descobrir o que o proprio `fetch` responde de graca.

## Arrastar arquivo para dentro do terminal

`src/janela/anexos.js`. Soltar um arquivo em cima de um painel escreve o **caminho absoluto entre
aspas**, com um espaco no fim. **Nada e enviado** — o Enter continua sendo do usuario, entao da para
escrever a pergunta junto e um arrasto sem querer nao dispara execucao nem custo de token.

- **`preventDefault` no `dragover` E no `drop` da JANELA INTEIRA**, e nao so do painel: sem isso o
  Electron **navega o renderer para o arquivo solto** e o app vira a imagem que voce arrastou.
- **`file.path` nao existe mais desde o Electron 32** (aqui e o 43). Quem devolve o caminho e
  `webUtils.getPathForFile`, chamado no preload — funciona com `sandbox: true`, que e como a janela
  sobe.
- Soltar fora de um painel vira toast: sem isso o arquivo "some" e ninguem entende por que.
- O teste cobre a regra (aspas, e o buffer NAO crescer com resposta) e o `preventDefault`. O arrasto
  do sistema operacional em si nao da para simular: um `File` criado por script nao tem caminho no
  disco, que e justamente o que o `webUtils` devolve.
- Gravacao atomica (`.tmp` + `rename`): o app morrer no meio de um `writeFile` nao pode zerar a lista.
- Remover projeto tira **so o cadastro** — a pasta no disco nunca e tocada, e o dialogo diz isso.

## Invariantes — quebre uma e a meta correspondente cai junto

**Canal 1**
- Um envio de IPC **por quadro (~16ms) com todos os painéis no mesmo lote**. Nunca mande chunk na
  hora que chega.
- `encoding: null` no spawn e `Uint8Array` no IPC. Decodificar no main, serializar como string e
  re-decodificar na janela e trabalho triplicado.
- Ao montar o lote, **aloque exato e copie**: `Buffer.concat` pode devolver uma view de um pool de
  8 KB, e o structured clone serializa o ArrayBuffer inteiro — vazaria bytes de outros painéis.
- Corte de fila **por bytes** (64 KB por quadro), descartando chunks inteiros do inicio. Cortar por
  numero de chunks nao diz nada sobre memoria, e cortar no meio de um chunk parte sequencia UTF-8.
- **`useConptyDll: false`** — ConPTY do Windows, nao a dll empacotada no node-pty. Medido com 4
  painéis cuspindo log: a dll empacotada custa **26,7%** de CPU no processo principal contra
  **13,5%** da do sistema. E ela que decide a meta de CPU sob carga; o renderer fica em ~1% nos dois
  casos.
- **`fechar()` mata a arvore com `taskkill /T /F`.** Com `useConptyDll: false` o `kill()` do node-pty
  forka um `conpty_console_list_agent` que chama `AttachConsole` e estoura dentro do Electron — o
  PTY e os sockets sao liberados normalmente (isso e sincrono), mas a limpeza extra de processos de
  console se perde. E rede de seguranca assumida: `testes/arvore.js` passa mesmo sem ela, porque
  fechar o ConPTY ja derruba o que esta anexado ao console. Vale pelo caso que o node-pty documenta
  (servidores node que se destacam do console) — e este app existe para rodar sessoes que sobem
  servidor. O crash do agente aparece em `.dev-udata/app.log.err` ao fechar painel; e ruido, nao
  falha.
- `scrollback: 3000`; debounce de 100ms antes de `fit()` + `pty.resize()`.
- **Os marcadores de sessao do Claude sao removidos do env do PTY** (`ENV_SESSAO_PAI` em
  `terminais.js`: `CLAUDECODE`, `CLAUDE_CODE_CHILD_SESSION`, `CLAUDE_CODE_SESSION_ID`, …). Abrir o
  orquestrador de dentro de uma sessao — o que acontece o tempo todo em desenvolvimento — fazia cada
  painel nascer se achando sessao-filha daquela, com o sintoma visivel
  `Transcript saving is off - inherited CLAUDE_CODE_CHILD_SESSION`. Os painéis tem de hospedar
  sessoes de primeira classe. Config do usuario (`ANTHROPIC_*`, `CLAUDE_EFFORT`) nao e tocada.
- **Comando inicial so e enviado no primeiro byte de volta do PTY** (`painel.aoPrimeiroDado`, com
  fallback de 1,5s). Escrever assim que `abrirTerminal` resolve nao e seguro: o `pty.spawn` ja
  retornou, mas com ConPTY os bytes enviados antes de o shell anexar ao pseudoconsole podem se
  perder — bug intermitente, do tipo que so aparece na maquina lenta. O gancho e registrado **antes**
  do `await`, senao o primeiro byte pode chegar durante ele.

**Janela**
- **Uma unica `BrowserWindow`**, N instancias de xterm.
- Teto de **8 contextos WebGL** com queda para canvas, mais `onContextLoss`. O navegador mata o
  contexto mais antigo sem avisar e o painel fica preto.
- **Registre o painel em `painelPorId`/`ordemDeUso` ANTES de montar o terminal**: o renderizador e
  escolhido pela posicao em `ordemDeUso`, e um id ainda nao registrado da `indexOf === -1`, fazendo
  todo painel nascer em canvas.
- `Painel.destruir()` avisa a lateral por dentro. Destruir por codigo (nao pelo botao) tem de
  limpar o card do mesmo jeito, senao sobra card orfao.
- **`painel.js`, `grade.js` e `lateral.js` sao scripts classicos e dividem UM escopo lexico global.**
  Redeclarar um `const`/`let` de topo entre eles e `SyntaxError` e o arquivo inteiro nao carrega;
  redeclarar uma FUNCAO nao estoura — a ultima vence em silencio, que e pior. Referencie pelo
  namespace (`OrqP.Painel`) em vez de desestruturar. `npm run teste:ui` falha se dois arquivos
  declararem o mesmo nome. (`casca.js` foge disso por estar inteiro dentro de uma IIFE — e o caminho
  preferido para arquivo novo.)
- **O `root` do `IntersectionObserver` e o `#conteudo`**, que e quem rola. Ver a armadilha 3 acima.
- **Nada de re-renderizar painel.** O xterm e dono do DOM dele; a UI muta o cabecalho, nunca o
  reconstroi. Ordenar a grade tambem e por `style.order`, sem mover nos.
- **Um unico `setInterval` de 1s** para todos os cronometros.

**Canal 2**
- Emita **diffs** (`{ id, status, motivo, desde, pergunta, tipo }`), nunca a lista inteira.
- **O processo principal e o dono do status, e a janela nunca pinta status sem contar para ele.**
  Quem descobre algo pela tela (o farejador do `aprovacao.js`) manda `estado:farejado` — se pintar so
  no renderer, os dois ficam com verdades diferentes e o `aplicar()` seguinte descarta o evento como
  "nao mudou nada", deixando a bolinha presa. Ja aconteceu; ver a secao do farejador.
- O servidor responde 200 **antes** de qualquer processamento (o trabalho de estado vai para
  `setImmediate`). Consumir o corpo antes de responder e ok — e rapido; responder antes de consumir
  faz o curl esperar o proprio timeout.
- Escute so em `127.0.0.1`. Porta fixa 47615, gravada em `~/.orquestrador/porta`.

## O aviso de espera: o que foi medido DENTRO do CLI

Dois relatos de campo, opostos na aparencia e com a mesma raiz: *"estava esperando e nao avisou"* e
*"apareceu 'Esperando voce' numa sessao que ja tinha terminado"*. As respostas sairam de ler o
binario do CLI 2.1.220, nao de supor.

- **O hook de permissao nao pode chegar em menos de ~6 SEGUNDOS.** A funcao que emite a notificacao
  arma um temporizador de `Q3f = 6000` e so dispara se `Date.now() - lastInteractionTime >= 6000` --
  e zera esse relogio quando o dialogo monta:

  ```js
  function ADr(e,t){ useEffect(()=>{UNr()},[]);                    // UNr() zera lastInteractionTime
    Rc(()=>{ if(nkS(Q3f)) dAe({message:e,notificationType:t}) }, n?null:Q3f) }
  var Q3f=6000;  function nkS(e){return Date.now()-MN()>=e}
  async function bz(e){ ... await TL({hookInput:{hook_event_name:"Notification",...},matchQuery:o}) }
  ```

  **Isso corrige um numero desta documentacao.** A tabela de metas diz "permissao -> bolinha amarela,
  medido 71–79ms". O numero e honesto mas mede a perna hook -> bolinha; a perna CLI -> hook nunca
  tinha sido medida. **De ponta a ponta sao ~6s + 71ms.** O `idle_prompt` e pior: 60s
  (`messageIdleNotifThresholdMs: 60000`).
- **Sao OITO tipos de notificacao, e o app registrava dois.** A lista autoritativa esta no binario
  (`matcherMetadata:{fieldToMatch:"notification_type",values:[...]}`):
  `permission_prompt · idle_prompt · auth_success · elicitation_dialog · elicitation_complete ·
  elicitation_response · agent_needs_input · agent_completed`. **`elicitation_dialog` e literalmente
  "Claude Code needs your input"** — sem matcher, uma sessao travada nessa pergunta ficava verde
  para sempre. Hoje o app registra tambem `elicitation_dialog`, `agent_needs_input` e
  `agent_completed`.
- **`idle_prompt` NAO e espera, e virou status proprio (`parada`).** Ele significa "faz 60s que a
  sessao esta parada no prompt" — acabou, ninguem bloqueado. Enquanto ele e o `permission_prompt`
  viravam o mesmo `esperando`, uma sessao que terminava ficava amarela sozinha um minuto depois. O
  amarelo voltou a significar **uma coisa so**: tem pergunta te bloqueando. `parada` fica fora da
  fila e nao notifica.
- **O farejador do Canal 1** (`aprovacao.js`) cobre os 6 segundos: le as duas marcas que ja
  autorizam escrever no PTY e acende o amarelo na hora. So painel visivel, e lendo so a tela
  (`textoDaTela`), sem flush: painel fora da vista nao paga o custo nem perde a economia da Fase
  6.1. E a terceira excecao consciente a regra de nao deduzir status do Canal 1; as outras duas sao
  o `/add-dir` e a leitura da pergunta na faixa.

### O farejador passou a ter DUAS MAOS, e o amarelo deixou de ficar preso

O relato: painel marcado `esperando ha 43s` com o terminal mostrando `* Fluttering… (1m 8s · ↓ 3.9k
tokens)`. Duas causas somadas, e nenhuma se resolvia so acendendo mais cedo.

1. **Havia DOIS DONOS DA VERDADE.** `farejar()` acendia chamando `OrqLateral.definirStatus`, que e
   **so do renderer** — o `preload` nao expunha setter nenhum. O processo principal seguia achando
   `rodando`, entao quando o `PostToolUse` chegava, `estado.aplicar()` comparava com o que **ele**
   guardava, concluia `mudou: false` e **nao emitia diff**. O amarelo aceso pela janela nao tinha
   como ser apagado por hook nenhum: ficava ate um `Stop`. Dai o IPC **`estado:farejado`**, e o
   `estado.definirStatus` que passou a carregar `pergunta`/`tipo` (sem eles, o diff chegava sem os
   campos e `lateral.definirStatus` zerava a pergunta do card).
2. **Prompt RESPONDIDO continua rolando na tela.** Para quem so procura as duas marcas, ele e
   identico a um pendente — e o farejador reacendia a cada 1,5s por cima de uma sessao que ja
   voltara a trabalhar. O comentario antigo do arquivo chamava isso de recurso.

**A regra "so o Canal 2 apaga" foi revista de proposito**, e o que a torna segura e a marca nova:
`MARCA_TRABALHANDO` (`esc to interrupt`, e o rodape de tokens). Ela e **afirmativa** e some assim que
o CLI volta a esperar.

- **Acender:** pedido na tela **e** nenhum sinal de trabalho.
- **Apagar:** sinal de trabalho — **mesmo com o prompt ainda na tela**. Essa ultima parte e o caso da
  captura: exigir que o prompt tivesse sumido deixava o bug de pe. Quem desempata e o tempo verbal
  de cada marca: o prompt na tela e **historico** (pode ter sido respondido ha um minuto), o sinal de
  trabalho e sobre o **agora**.
- **Nunca se apaga pela AUSENCIA do prompt.** O custo de errar e assimetrico: acender a toa e ruido,
  apagar a toa esconde uma sessao bloqueada.

**`PreToolUse` NAO foi registrado, e isso foi MEDIDO** (`npm run spike:aprovacao`, um pedido real
contra o CLI). A ordem dos hooks em volta de um prompt de permissao, com o carimbo de cada um:

```
[  6827ms] PreToolUse
[  8736ms] PostToolUse
[ 11014ms] PreToolUse          <- a ferramenta seguinte, a que vai pedir permissao
[ 17571ms] Notification/permissao
```

Ou seja: `PreToolUse` roda **antes** do prompt — e o gancho que um hook usa para devolver
`permissionDecision` —, entao ele nao marca "permissao concedida". Registra-lo so somaria um hook
por uso de ferramenta (~310ms com o app fechado) sem trazer informacao de status. **Nao tente de
novo.**

O mesmo spike mediu o ganho do farejador: o amarelo acendeu aos **5s**, e o hook so chegou aos
**17,5s** — doze segundos de vantagem, bem mais que os ~6s do temporizador do CLI (aqui o pedido
veio depois de outra ferramenta rodar).

E mediu a separacao das marcas, que e o que torna o apagador seguro: em **14 capturas, ZERO** tinham
prompt e sinal de trabalho na mesma tela. As capturas cruas ficam em
`%TEMP%\orq-spike-aprovacao\capturas.json` — se o CLI mudar a forma do prompt, e ali que se compara.

### `pedidoNaTela` le a TELA, e nao o scrollback

Ela lia `textoDoBuffer()`, ou seja as **3000 linhas** de historico, e `MARCA_PERGUNTA.exec` devolve o
**primeiro** match: a trava que autoriza escrever no PTY podia estar conferindo uma pergunta de dez
minutos atras e liberando um `1` em cima do que estivesse na tela agora. E o mesmo defeito que
`esperarNovoNoBuffer` ja tinha consertado para o `/add-dir` — so que aqui o resultado e uma tecla no
terminal de alguem. Hoje le `textoDaTela({ flush: true })`.

### As FORMAS de pedido, e por que o plano nao ganha botao

Havia uma pergunta so e uma tecla fixa, e os dois viraram mentira quando apareceu o segundo formato:

```
Claude has written up a plan and is ready to execute. Would you like to proceed?
> 1. Yes, and use auto mode
  2. Yes, manually approve edits
  3. Tell Claude what to change
```

Isso nao casava com `Do you want to ...?`, entao a faixa ficava com a frase generica do hook
("Claude Code needs your approval for the plan") e o clique caia no toast **"Nao achei o pedido na
tela"**. Foi relatado com print.

**Ampliar so a regex teria sido pior que o bug**: ali a opcao 1 e `Yes, and use auto mode`, que liga
o modo automatico da sessao inteira. Aprovar por POSICAO ("e sempre a 1") escalaria permissao sem
ninguem pedir — a mesma coisa que o app ja recusa na opcao 2 do prompt de permissao e no "remember"
do `/add-dir`. Por isso o plano entra como forma **reconhecida e NAO aprovavel**: a faixa mostra a
pergunta certa, o amarelo fica correto, o toast de erro some, e o botao nao existe ali. Escolher
entre auto mode e aprovacao manual e decisao de quem trabalha.

O botao nasce presente (o caso comum E o prompt de permissao) e **sai** quando a leitura da tela
volta com uma forma nao aprovavel. Quem protege esse ~1s e a trava de sempre: `aprovar()` reconfere
no CLIQUE.
- **`jaAvisado` era marcado ANTES do teste de foco.** Uma sessao que comecava a esperar com a janela
  na frente queimava ali a unica chance de aviso: ao trocar de janela um minuto depois, nada. Agora
  o aviso fica **pendente** e sai no `blur`. `Stop` tambem passou a avisar (`terminou`), e um
  lembrete insiste uma vez apos 5min. `flashFrame` acompanha todo aviso, porque o toast do Windows
  pode ser descartado em silencio e ele e o unico sinal que sobra.
- **O botao de hooks mentia.** `estaInstalado()` devolvia `true` se **um** hook nosso sobrevivesse em
  qualquer evento — sumindo so as entradas de `Notification`, o verde e o azul seguiam mudando, o
  amarelo morria, e a lateral dizia "ligados". Agora `situacao()` confere o conjunto inteiro e diz
  **`desatualizados`** quando falta algo.

### Desligar os avisos: o portao vai no MAIN, e nao no `lateral.js`

`src/main/avisos.js` concentra os dois canais que incomodam fora da janela (o toast e o
`flashFrame`), com a preferencia `avisos: 'ligados' | 'desligados'` no `ui.json`. Quatro razoes para
ele nao ficar no renderer, e a primeira e a que decide:

1. **O portao no renderer corrompe a contabilidade.** `lateral.js` guarda `jaAvisado` (avisa uma vez
   por episodio) e o lembrete de 5min **exige `jaAvisado.has(id)`**. Desistir ANTES de marcar
   deixaria a sessao sem lembrete para sempre, **mesmo depois de religar**; desistir DEPOIS queimaria
   o slot sem ter avisado. Nao ha posicao boa dentro de `avisar()`. Com o portao no main, a
   contabilidade la continua correta e so o efeito e suprimido.
2. Invariante da casa: o processo principal e o dono da verdade.
3. **`flashFrame` so existe no main**, e e o unico sinal que sobra quando o Windows descarta o toast.
4. **O toast de atualizacao nao passa pelo `app:notificar`** — ele montava o proprio `Notification`.
   Num portao no renderer ele escaparia por construcao. Centralizar matou de quebra a duplicacao do
   handler de clique, que estava copiado no `index.js` e no `atualizacao.js`.

Dois estados, nao tres: o projeto padroniza pares (`aberta/fechada`, `barras/oculto`), e o
meio-termo obrigaria a explicar na ajuda dois canais que a pessoa nem sabe que existem. **O toast de
atualizacao obedece ao mesmo interruptor** — quem desliga esta dizendo "nao me interrompa", e manter
ligado justamente o menos urgente seria o pior resultado; e ali nao se perde nada, porque
atualizacao tem canal DURAVEL (o botao no rodape e a bolinha do `data-atualizacao`).

O `.switch` deixou de ser do `#btn-hooks`: as cores saem da classe `ligado` em
`#lateral-pe button.ligado` (1,2,1), que vence o `.mono` generico (1,1,1) e perde para as regras de
`hooks-parcial` (2,1,0) — que e o que se quer, porque "desatualizados" nao pode se pintar de verde.

**O CDP nao enxerga toast do sistema operacional.** Por isso a DECISAO mora em
`preferencias.avisosLigados()`, que o `teste:preferencias` cobra em Node puro, e o `teste:ui` cobra
so a fiacao da tela.

## O registro de sessoes do CLI: a terceira fonte de status

`~/.claude/sessions/<pid>.json`, lido por `claude-dados.sessoes()` e consumido por
`src/main/registro.js`. Veio da investigacao do **cross-session messaging** anunciado para macOS e
Linux: o recurso e bloqueado no Windows por um portao de plataforma dentro do binario
(`function PS(){ if(Yt()==="windows") return !1; ... }`, antes da flag de rollout e da env — ver
`docs/fase-9-extras.md`, e **nao tente de novo**). Mas o registro que ele usa continua sendo escrito
aqui.

**Medido no `npm run spike:aprovacao`** (que agora amostra o registro no mesmo instante de cada
captura de tela), com um pedido de permissao real contra o CLI 2.1.227:

| momento | tela | app | registro |
|---|---|---|---|
| prompt na tela, 3,7s | `pedido=permissao` | `rodando` | **`waiting`** |
| prompt na tela, 5,3s | `pedido=permissao` | `esperando` | **`waiting`** |
| respondido, 6,3s | `trabalhando=SIM` | `rodando` | `busy` |
| acabou, 7,3s | — | `terminou` | `idle` |

Existe um status **`waiting`**, e ele e **afirmativo**: o CLI dizendo "estou parado esperando a
pessoa", sem deduzir nada de texto de tela. Naquela corrida ele apareceu **1,5s antes do farejador**,
e o hook de permissao nem chegou a disparar antes da resposta (o CLI arma ~6s antes de notificar).

**As regras, e so estas:**
- **`waiting` ACENDE** `esperando` — mesma direcao do farejador, e o erro barato.
- **`busy` APAGA** um `esperando` preso — mesmo papel do `MARCA_TRABALHANDO`, e pela mesma razao: e
  sobre o AGORA. O spike mostrou `busy` so no instante em que a tela tinha sinal de trabalho, nunca
  com o prompt na tela.
- **`idle` nao faz nada.** Sessao ociosa pode ter acabado OU estar esperando voce digitar, e
  confundir os dois foi exatamente o bug do `idle_prompt` acendendo amarelo em sessao que terminou.

O que ele acrescenta ao farejador, que ja faz duas dessas coisas: funciona com **painel fora da
vista** (o farejador so le painel visivel), funciona **sem hooks instalados**, e nao depende de casar
texto de tela.

### A correlacao e pelo NOME, e isso nao e detalhe

Casar por `cwd` esta ERRADO, e o `teste:ui` denunciou na primeira corrida com dois testes de
ordenacao falhando do nada: o registro lista **todas** as sessoes da maquina, entao uma sessao aberta
a mao na pasta do projeto — o desenvolvimento deste proprio app — casava com qualquer painel dali e
passava a mandar no status dele.

O portao e o nome: `montarComando` lanca com **`--name <slug>`**, e esse slug e exatamente o
`feature` do painel. Sessao que o app nao nomeou nao tem como ser provada nossa, e entao **nao decide
nada**. O `cwd` fica como segunda confirmacao, nunca como chave. Consequencia honesta, e preferivel:
painel aberto sem nome de feature (`cls && claude` puro) nao recebe status por esta via.

**`-n, --name` foi medido**: e independente do `-w` (o `(requires --worktree)` que aparece perto no
`--help` e do **`--tmux`**), os dois convivem, e o registro passa a gravar o nome dado — sem ele vem
um `nameSource: "derived"` com um nome que o CLI inventa. De quebra, o titulo do terminal, a caixa de
prompt e o seletor do `/resume` passam a dizer a feature. **Nao confundir com o nome do BRANCH**, que
continua `worktree-<slug>` e nao tem como ser escolhido.

Como todo o `claude-dados.js`, isto e **layout interno e nao contrato**: se mudar, `sessoes()`
devolve vazio e o app volta a depender do Canal 2 e do farejador. Degrada sem quebrar.

### O intervalo de 5s foi medido, e comecou errado

Nasceu em 2s, no ritmo do `metricas.js`. Isso custou **um quarto do orcamento de CPU do app** — e o
`teste:fase2` pegou:

| `MS_ENTRE` | CPU parado, 8 painéis (meta: < 2%) |
|---|---|
| 2s | **1,86%** (1,88 e 1,84 em duas corridas) |
| 5s | **1,63%** |
| 60s | 1,42% |

O custo nao esta em ler tres arquivos de 1 KB: esta em **acordar o processo o tempo todo**, o que
impede o Windows de agrupar temporizadores e deixar a CPU dormir. A licao vale para qualquer relogio
novo aqui — meca antes de escolher a cadencia, e nao copie a do vizinho.

Cinco segundos e o ponto certo porque **so um dos tres ganhos depende da cadencia**: painel fora da
vista e ausencia de hooks valem igual em qualquer ritmo, e "chegar antes do hook" so precisa vencer
os ~6s do temporizador do CLI. Para painel visivel, o farejador ja acende em ~1,5s.

## Copiar e colar no terminal: o Ctrl+C do xterm nunca chegou a copiar

`src/janela/copiar.js`. O relato foi "no modo terminal nao da para copiar textos, provavelmente por
conta dos atalhos ja existentes". **Nao eram os atalhos** — nenhum dos ouvintes de teclado do renderer
toca em Ctrl+C, Ctrl+V ou Insert, e nada em `tipoPainel` muda o teclado. Medido no bundle do
`@xterm/xterm@5.5.0`:

```js
_keyDown(e){ if(this._customKeyEventHandler && !1===this._customKeyEventHandler(e)) return !1;
  ... const i=evaluateKeyboardEvent(e,...);          // Ctrl+C -> i.key = ETX (\x03)
  ... this.coreService.triggerDataEvent(i.key,!0), this.cancel(e,!0) }
```

`cancel(e, true)` e `preventDefault()` + `stopPropagation()`, e **nao ha checagem de `hasSelection()`
em lugar nenhum desse caminho**: Ctrl+C sempre vira SIGINT e sempre cancela o evento, entao o
navegador **nunca dispara o `copy`**. O xterm ate registra `element.addEventListener("copy", ...)`,
mas nada o aciona — este app nao tem menu do Electron (`Menu` nunca foi importado no main), e o botao
direito nao abria nada. Ou seja: **o app simplesmente nunca implementou copiar/colar**, e nao havia
uma linha com `clipboard` em todo o `src/`.

- **O gancho e a PRIMEIRA linha do `_keyDown`** (`attachCustomKeyEventHandler`), o unico ponto de
  entrada que existe antes do `preventDefault`. Ligado no `_montarTerminal`, que ja e o ponto unico de
  configuracao do xterm. **Chegar antes do cancelamento e o que nos deixa tratar a tecla, e e tambem
  o que nos OBRIGA a cancelar por conta propria** — `return false` num ouvinte de DOM nao cancela
  coisa nenhuma. Ver a subsecao da colagem dupla, que foi o preco de ler isso pela metade.
- **Ctrl+C copia so quando ha selecao**; sem selecao devolve `true` e segue virando `\x03`. Essa
  segunda metade e a que nao podia ser perdida no conserto — um handler que copiasse sempre mataria o
  interromper do Claude, e o sintoma so apareceria no meio de uma sessao presa. **Copiar limpa a
  selecao**, o que e ao mesmo tempo o retorno visual e o que devolve o Ctrl+C ao PTY na tecla seguinte.
- Sempre copiam: **Ctrl+Shift+C** e **Ctrl+Insert**. Sempre colam: **Ctrl+Shift+V** e **Shift+Insert**
  (mais ⌘+V no macOS, onde o modificador de atalho e o Command e o Ctrl+V continua sendo do programa).
- **O handler sai cedo se `ev.type !== 'keydown'`**: o xterm chama o MESMO handler no `keypress` e no
  `keyup`, e sem essa saida um Ctrl+C copiaria uma vez por evento.
- **O clipboard vai pelo MAIN, nao pelo `navigator.clipboard`.** A janela sobe com `sandbox: true` e e
  carregada por `loadFile`, entao a origem e `file://`: a API do navegador depende de contexto seguro e
  de ativacao transitoria, e o modo de falha dela e o pior — funciona no teste e devolve promessa
  rejeitada num clique qualquer, sem erro na tela. O modulo `clipboard` do Electron nao tem nenhuma
  dessas condicoes.
- **A selecao do xterm NAO e selecao de DOM** (`.xterm` tem `user-select: none` e o desenho sai no
  WebGL). Por isso `document.getSelection()` — e o `webContents.copy()` que depende dela — copiariam
  **vazio**. Quem tem o texto e o `term.getSelection()`.
- **Colar usa `term.paste()`, nunca `window.orq.escrever` direto.** Ele normaliza `\r\n` -> `\r` e
  embrulha em bracketed paste (`ESC[200~ … ESC[201~`) quando o programa pediu esse modo, que e o que
  faz a TUI do Claude receber texto multilinha como TEXTO em vez de uma rajada de Enters. Desemboca no
  `onData` que ja existe — mas isso responde para **onde** vai o byte, e nao **quantas vezes** ele sai.
  Foi essa a frase que produziu a colagem dupla; ver a subsecao abaixo.
- **O menu do botao direito nao e opcional.** Sem menu do Electron, o `rightClickHandler` do xterm so
  reposicionava o textarea esperando um menu nativo que nunca vinha — clicar com o direito nao fazia
  nada. Ele e tambem a rede do Ctrl+C: se um dia um acelerador de menu interceptar a tecla antes do
  renderer, este caminho continua de pe. O Esc dele vai em **captura com `stopPropagation`**, no molde
  do Ctrl+B — em bolha, o Esc fecharia o menu **e** chegaria ao PTY. Nao entra no `OrqOverlays`: aquilo
  e a pilha dos overlays de tela cheia, e um menu de contexto tem ciclo proprio.
- **Sem toast ao copiar.** O toast do app e um de cada vez e copiar e gesto repetido; a selecao sumindo
  ja diz que funcionou. O toast fica so para o "nada selecionado" do menu.

**Um comentario que estava errado foi junto:** `casca.js` afirmava que "o xterm captura o teclado no
proprio textarea, entao digitar dentro de um terminal ja nao chega aqui". Ele so faz `stopPropagation`
nas teclas que **consome**, e `1`–`4` puras ele nao consome — quem protege a densidade e a guarda de
`TEXTAREA` da linha anterior. O comportamento estava certo; a explicacao, nao, e e a explicacao que o
proximo leitor usaria para decidir se pode remover a guarda.

### Selecionar segura a saida do PTY

Relatado: com o terminal pequeno, arrastar a selecao alem da borda (o xterm rola sozinho) as vezes so
pegava o ultimo trecho visivel. **Nenhum codigo do app limpava selecao** — o unico `clearSelection`
e o de depois de copiar. O que mexia era a saida chegando NO MEIO do arrasto: a TUI do Claude
redesenha e rola o buffer debaixo da ancora. Num terminal pequeno o autoscroll comeca antes e anda
mais, dai o "as vezes".

- **`mousedown` (botao 0, em captura, no `elTerm` — nao no painel, para o cabecalho e o Aprovar
  ficarem de fora) liga `segurando`**, e `escreverBytes` desvia para o MESMO `pendentes` da Fase
  6.1. O `mouseup` e ouvido na JANELA (`soltarArrastos`, um ouvinte para todos), porque o
  autoscroll leva o ponteiro para fora do painel; `blur` conta como soltar.
- Soltou **sem** selecao: entrega na hora. **Com** selecao: segura ate ela sumir (copiar, clicar,
  digitar — `onSelectionChange`/`onData`) ou ate **10s**; o arrasto em si tem teto de 30s. Nunca
  para sempre: terminal congelado por selecao esquecida esconderia um pedido de permissao.
- **So retem quando a selecao e DO XTERM** (`term.modes.mouseTrackingMode === 'none'`, ou Shift —
  Alt no macOS — forcando a selecao dele). Com o Claude rodando, o TUI liga o rastreamento de
  mouse: o xterm repassa o arrasto ao PTY e e o **programa** que pinta o realce e rola — como
  saida. Reter ali foi a regressao relatada: a selecao e o scroll so apareciam ao soltar o botao.
- **Quem le a tela para DECIDIR fura a retencao** (`textoDoBuffer`, `textoDaTela({ flush })`): ali
  texto certo vale mais que selecao. O farejador (sem flush) nao fura — le a tela velha por ate 10s.
- Estourar os 200 KB durante a retencao **solta** em vez de descartar: perder saida de um painel a
  vista e pior que perder a selecao.
- O `rebalancearRenderizadores()` do primeiro clique num painel nao focado espera o fim do arrasto:
  trocar de addon no instante em que a ancora e fixada era a outra suspeita.
- O `teste:copiar` prova a mecanica (byte retido, solto nos dois finais, furado pelo flush). O
  arrasto real com autoscroll nao se simula por CDP de forma confiavel.

### Colar duas vezes: o gancho chega antes do cancelamento, e cancelar virou nosso

Relatado em 01/09/2026, um dia depois do commit que trouxe esta secao: com o Claude rodando,
**Ctrl+Shift+V colava o conteudo duas vezes**. Medido no mesmo bundle, e o defeito estava na frase
acima — "desemboca no `onData` que ja existe, entao nao ha caminho novo ate o PTY".

- **Devolver `false` do `attachCustomKeyEventHandler` NAO cancela nada.** Ele e a primeira linha do
  `_keyDown`, que sai dali antes de chegar ao `cancel()` — e o `preventDefault` mora exclusivamente
  dentro do `cancel()`. A tecla segue viva, e o Chromium executa a **acao padrao** dela.

  ```js
  _keyDown(e){ if(this._customKeyEventHandler && !1===this._customKeyEventHandler(e)) return !1;
    ... this.cancel(e,!0) }
  cancel(e,t){ if(this.options.cancelEvents||t) return e.preventDefault(),e.stopPropagation(),!1 }
  ```

- **E do outro lado o xterm tem ouvinte NATIVO de `paste`**, em dois elementos, ligado a MESMA
  funcao que o `term.paste()` chama (`t.paste=r` no bundle):

  ```js
  this.register(addDisposableDomListener(this.textarea,"paste",e)),
  this.register(addDisposableDomListener(this.element,"paste",e))
  ```

  Dois `triggerDataEvent`, dois `onData`, dois writes no PTY — **pelo mesmo caminho**, e e isso que
  fazia o defeito parecer impossivel a quem so olhava para onde o byte ia.
- **Os tres gestos que o app passou a tratar sao exatamente os tres que o xterm nunca cancelou.**
  `evaluateKeyboardEvent` nao produz `key` para Ctrl+Insert, Shift+Insert nem Ctrl+Shift+V
  (`case 45: e.shiftKey||e.ctrlKey||(o.key=ESC[2~)`, e o ramo de Ctrl+letra so trata Ctrl **sem**
  shift), entao o `_keyDown` sai por `!i.key` sem chamar `cancel`. Sao comandos de edicao do
  proprio Chromium (`Copy`, `Paste`, `PasteAndMatchStyle`): **ja funcionavam sozinhos**, e foi por
  isso que duplicaram. **Ctrl+V puro foi o unico que nao duplicou** — ali o xterm traduz para ``
  e ai sim cancela.
- **A invariante, e ela e a regra do arquivo: TRATOU, CANCELOU.** `cancelar(ev)` e o unico jeito de
  devolver `false` no `copiar.js`; nunca devolva `false` cru. O contrario e cobrado com a mesma
  forca: **quem nao trata nao cancela**, senao o `` do interromper e o teclado inteiro do
  terminal morrem junto — e o sintoma so apareceria no meio de uma sessao presa.
- **`preventDefault`, e nao `stopPropagation`.** Quem dispara a colagem e a acao padrao, e so o
  primeiro a cancela. Os ouvintes de janela deste app (Ctrl+B, F1, o Esc do menu) rodam em captura
  e ja passaram; cortar a bolha aqui nao resolveria nada.
- **Os ramos de COPIAR entraram junto, e o risco ali nao e teorico.** O `rightClickHandler` do xterm
  faz `t.value=s.selectionText, t.select()` e esta registrado no `this.element`, que e descendente
  do elemento onde o app registra o dele — logo roda **primeiro**. Depois de qualquer botao direito
  sobre uma selecao o textarea fica com texto E com range, o `CanCopy()` do Blink passa a ser
  verdadeiro, e o `Copy` nativo vira um segundo escritor correndo contra o nosso
  `ipcRenderer.send('clipboard:escrever')`, que e fire-and-forget. Pior: como `copiar()` ja limpou a
  selecao do xterm, os dois podem carregar **textos diferentes**.
- **O teste tem CANARIO, e sem ele nao provaria nada.** `teste:copiar` despacha um Ctrl+Shift+V de
  verdade por `Input.dispatchKeyEvent` (evento confiavel, que e a condicao para o Chromium executar
  o comando de edicao) e conta no **`onData`**, onde os dois caminhos desembocam — nao no buffer do
  shell, que dependeria de eco, de flush e de quebra de linha. O canario mede o caminho nativo
  **sozinho**, com o nosso handler fora: sem ele, o dia em que o evento sintetico parar de disparar
  o comando de edicao o teste mede 1, fica verde e nao prova coisa nenhuma. Medido nos dois
  sentidos: com o `preventDefault` desarmado a conta volta a **2**.

### No macOS o Cmd+C chega por outro caminho, e isso e correto

**Raciocinado, NAO medido** — esta maquina e Windows, e o teste nao alcanca este trecho. Escrito aqui
porque o desenho parece inconsistente de fora e convida a um "conserto" que quebraria as duas pontas.

No macOS o Electron **sempre** instala um menu de aplicacao (la ele e obrigatorio) quando ninguem
chama `Menu.setApplicationMenu` — e este app nunca chama. Esse menu traz um Edit com `role: 'copy'` e
`role: 'paste'`, e acelerador de menu e resolvido no processo principal **antes** de a tecla chegar ao
renderer. Consequencia: no Mac o `Cmd+C` provavelmente nunca chega ao nosso
`attachCustomKeyEventHandler`.

E ainda assim funciona, porque cai num caminho que tambem termina no xterm:

```
Cmd+C -> role:'copy' -> webContents.copy() -> comando Copy do Blink
      -> evento `copy` no elemento focado -> sobe ate o `.xterm`
      -> o copyHandler que o proprio xterm registra, guardado por hasSelection()
```

E o repartir de teclas sai **certo por acidente feliz**, que e o que interessa:

| tecla no Mac | quem trata | resultado |
|---|---|---|
| `Cmd+C` | menu do Electron | copia (e nao interrompe) |
| `Ctrl+C` | nao e acelerador de menu, chega ao xterm | `\x03`, interrompe |
| `Cmd+V` | `role: 'paste'` -> evento `paste` -> `handlePasteEvent` do xterm | cola |

Ou seja: no Mac o *interromper* e `Ctrl+C` e o *copiar* e `Cmd+C`, que e exatamente a convencao de la —
e as duas coisas deixam de disputar a mesma tecla, que era todo o problema no Windows.

**E o ramo `Cmd+V` do `tratarTecla` convive com isso sem duplicar**, porque os dois caminhos sao
mutuamente exclusivos por construcao: no macOS o acelerador de um `NSMenuItem` e resolvido por
`performKeyEquivalent:` **antes** de o evento ser entregue a web contents. Se o menu pega, o
renderer nao recebe keydown nenhum e o ramo nunca roda; se ha keydown aqui, e porque o menu nao
pegou e nos somos o unico caminho. Ou seja: ele e **ou codigo morto inofensivo, ou o unico
handler** — e o `preventDefault` dele nunca chega tarde, porque o cenario em que chegaria tarde e
o cenario em que ele nao executa. Apagar o ramo trocaria isso por um Mac que perde o Cmd+V em
silencio no dia em que alguem chamar `setApplicationMenu`. Continua **raciocinado, nao medido**; o
que resolveria e um comando num Mac com DevTools aberto:
`addEventListener('keydown', e => console.log(e.key, e.metaKey), true)` e um Cmd+V — se nao
imprimir nada, o ramo e morto como raciocinado.

**O que NAO fazer:** chamar `Menu.setApplicationMenu(null)` para "uniformizar". Isso levaria junto o
Cmd+C, o Cmd+V, o Cmd+Q e o recortar/colar dos campos de texto dos modais — e no Mac nao ha outro
lugar de onde eles venham. O `Cmd+Shift+C` e o menu do botao direito existem como caminho garantido
nos dois sistemas, e sao eles que devem ser usados se um dia isto se mostrar errado num Mac de
verdade.

### Colar IMAGEM: vira arquivo, e o painel recebe o caminho

Pedido: colar um print direto no terminal, em vez de salvar e arrastar. O Claude Code anexa uma
imagem pelo caminho dela no prompt -- exatamente o que o arrastar (`anexos.js`) ja fazia. Colar com
imagem na area de transferencia salva um PNG em `~/.orquestrador/imagens/` (`src/main/imagens.js`,
Node puro; poda de 30 dias no arranque) e cola `"<caminho>" ` pelo `term.paste`, sem Enter.

- **`clipboard:temImagem` e SINCRONO (`sendSync`), e tem de ser**: quem pergunta e o
  `attachCustomKeyEventHandler`, que precisa decidir NA HORA se cancela a tecla (tratou, cancelou).
- **Ctrl+V puro e Alt+V (a tecla de imagem do proprio Claude Code no Windows) so sao tratados COM
  imagem.** Sem imagem devolvem `true` e seguem para o PTY como antes (`\x16`). Os gestos de colar
  texto (Ctrl+Shift+V, Shift+Insert, Cmd+V, o menu) passam pelo `colar()`, que testa imagem antes.
- **"Tem imagem" exige NAO ter texto**: copiar celulas do Excel ou um trecho do Word poe um bitmap
  junto do texto, e ali quem cola quer o texto.
- **Nao verificado de ponta a ponta numa sessao do Claude Code** (a sessao que construiu isto nao
  tinha acesso a area de transferencia do Windows: ate o `Set-Clipboard` puro falhava). O
  `teste:copiar` cobre o caminho com uma imagem posta pelo `System.Windows.Forms.Clipboard` -- rode
  numa sessao interativa.

## Ler o buffer do terminal: `isWrapped` decide se funciona

`textoDoBuffer()` e `textoDaTela()` juntam as linhas **respeitando `isWrapped`**: continuacao de
quebra automatica cola na anterior, quebra de verdade vira `\n`. E `OrqPainel.achatar()` colapsa
espacos antes de qualquer comparacao.

Isso nao e polimento — e a diferenca entre achar e nao achar. Medido no spike do `/add-dir`: a
resposta de sucesso chegou partida (`...repo-alvo as` / `a working directory...`) e o
`.includes('as a working directory')` nunca via nada, **mesmo com a ligacao tendo funcionado**. Com
painel de 200px numa grade, isso deixa de ser caso raro e vira o caso normal. As marcas do
`aprovacao.js` tambem deixaram de ser ancoradas em `^...$` pelo mesmo motivo.

## O contrato do hook (medido contra o CLI 2.1.220, nao suposto)

```
curl -s --connect-timeout 0.2 -m 2 -H "X-Orq-Id: $ORQ_ID" --data-binary @- \
  http://127.0.0.1:47615/evento/<Evento>/<tipo> || exit 0
```

- **O Claude Code executa hooks num shell POSIX.** `$ORQ_ID` expande; `%ORQ_ID%` chega literal.
  (A spec sugeria a sintaxe do cmd — esta errada nesse ponto.)
- **Evento e tipo vao no PATH, nunca em query string.** Um `&` fora de aspas e separador de comando
  e o curl recebe duas URLs quebradas, perdendo o evento em silencio.
- **`--connect-timeout 0.2` nao e detalhe.** Com o app fechado, o Windows nao devolve RST na hora
  numa porta fechada do loopback: sem ele cada hook custa ~2s, com ele ~310ms. Sempre `exit 0`.
- **`curl.exe` do Windows, sem binario proprio.** ~6ms com o app aberto, contra os ~80ms de arranque
  do Node que a spec rejeita — e sem `.exe` desconhecido para empacotar e assinar.
- Um matcher por tipo de notificacao (`permission_prompt`, `idle_prompt`), para o proprio Claude
  separar e o app nao ter de adivinhar pelo corpo.

**Correlacao evento -> painel, nesta ordem:** `ORQ_ID` (env injetado no PTY, herdado pelos filhos)
-> `cwd` exato -> `cwd` descendente do cwd de spawn do painel. A spec manda usar so o `cwd`, e isso
nao basta aqui: `claude -w` move a sessao para `<projeto>/.claude/worktrees/<nome>`, entao o cwd do
hook nao e o do painel. A regra do descendente cobre esse caso; o `ORQ_ID` cobre o resto.

**Registre os hooks no nivel do USUARIO** (`~/.claude/settings.json`). Hooks de escopo de projeto
nao sobrevivem ao worktree — ele e um checkout limpo e o `.claude/settings.json` so vai junto se
estiver commitado. `instalar-hooks.js` faz merge preservando tudo, grava backup antes, e o app
**sempre pergunta** — o arquivo e do usuario.

## Medido nesta maquina (12 nucleos, RTX 2050)

| Meta da secao 2 | Medido | |
|---|---|---|
| CPU parado, 8 painéis (< 2%) | **0,06–0,1%** | ok |
| CPU, 4 painéis cuspindo log (< 25%) | **13,3%** | ok |
| RAM total, 8 painéis (< 700 MB) | **375–400 MB** | ok |
| RAM por painel (< 40 MB) | **11–14 MB marginal** | ok no marginal |
| Abertura ate o 1o terminal (< 1,5s) | **443ms** | ok |
| Permissao -> bolinha amarela (< 300ms) | **71–79ms** do hook; **~6s** do CLI | ver acima |
| Tecla -> tela (< 16ms) | **~30ms** ida e volta | ver abaixo |

Duas ressalvas honestas, ambas sobre a **metrica**, nao sobre o codigo:

- **RAM por painel.** A base fixa do Electron 43 e ~277 MB com zero painéis (~283 MB com a porta de
  depuracao). O custo marginal por painel e 11–20 MB. A metrica crua `total ÷ N` da ~50 MB com 8
  painéis porque amortiza essa base — so fecharia abaixo de 40 MB com 12+ painéis, independente da
  qualidade do codigo.
- **Tecla -> tela.** O custo proprio do app e ~5ms (write -> processado) mais ate 16ms do lote. Os
  ~30ms medidos sao a ida e volta completa incluindo o `cmd.exe` processar o echo — terminal nao
  faz eco local, entao esse piso nao e removivel sem quebrar a semantica do PTY.

A meta de CPU sob carga so fechou depois de trocar o backend de ConPTY. Vale registrar porque a
spec (6.6) manda procurar o gargalo em tres lugares — IPC sem lote, canvas onde devia ser WebGL,
re-render da lateral — e nenhum dos tres era: com 4 painéis cuspindo log o **renderer fica em 1,3%**
e o processo **principal** em 26,7%. O custo estava no caminho de leitura do PTY, nao no desenho.
Perfile por processo antes de mexer no pipeline de render.

## Ao medir qualquer coisa aqui

Tres formas de obter numero falso, todas ja encontradas:

1. **Janela em segundo plano — a armadilha que mais custa tempo.** O Chromium PAUSA os passos de
   renderizacao, e com eles:
   - `setTimeout`/rAF caem para ~1/s, entao **toda** latencia abaixo de 1s le exatamente ~1000ms;
   - **`IntersectionObserver` e `ResizeObserver` param de ser entregues** — painel rolado para fora
     nunca e marcado invisivel, resize nunca reflui, e o teste falha sem nada ter mudado no app.

   Use `aoFrente(cdp)` de `testes/cdp.js` em qualquer suite que dependa de layout (`fase1`, `fase6`,
   `metas` ja usam). Ele traz a janela para frente e **confirma** que os timers voltaram ao normal
   antes de seguir. Meca latencia por evento (`onWriteParsed`), nunca por polling.
2. **`spawnSync` mentindo sobre o custo do hook.** Com args em array (`['cmd.exe','/c',cmd]`) o Node
   reescapa a string e destroi as aspas do `-H` (o curl descarta o cabecalho calado); com o corpo em
   `input:` (stdin em pipe) o curl espera EOF ate estourar o `-m`. Use um `.cmd` com o corpo por
   redirecionamento de arquivo.
3. **`comando < arquivo` quando o comando termina em `|| exit 0`.** O redirecionamento cola no
   `exit`, e nao no `curl` — que le um stdin vazio e manda `content-length: 0`. O corpo do hook
   nunca chegava, **e nada denunciava**: evento e tipo vao na URL, entao o status mudava do mesmo
   jeito e so o `cwd` e a pergunta se perdiam. Agrupe: `sh -c '{ CMD ; } < arquivo'`.
   O teste que deveria ter pego isso (`resolucao por cwd descendente`) so contava *quantos* painéis
   estavam esperando, e passava com o amarelo que sobrou dos hooks anteriores. Um teste que nao zera
   o estado antes nao esta testando — esta torcendo.
3. **PowerShell aninhado em string.** `-Filter "Name='electron.exe'"` dentro de `powershell -Command`
   perde as aspas e devolve 0, e um teste de RAM passa vazio. Use `-File` com um `.ps1`.
4. **`sh` nao esta no PATH do PowerShell.** `spawnSync('sh', ...)` devolve `status: null` e o teste
   de hooks falha inteiro culpando o app. `testes/fase45.js` resolve o caminho do `sh.exe` do Git.
5. **Processo de medicao contando a si mesmo.** Filtrar processos por uma marca na linha de comando
   pega tambem o `powershell` que faz a contagem, porque a marca esta no comando dele.

Para somar CPU de varios processos, case as amostras **por pid**: somar tudo e subtrair da delta
negativa quando um processo morre entre as duas leituras.

6. **Comparar numero medido COM depurador contra base medida SEM.** O CDP conectado custa ~150 MB.
   Com a base tirada do `npm run perfil` (sem depurador) e o total tirado do teste (com), a conta
   dava 31 MB por painel em vez dos 15 reais — a diferenca era o proprio depurador dividido por
   oito. `fase2.js` agora **mede a base na hora**, com a grade vazia e nas mesmas condicoes: assim
   qualquer overhead comum aos dois lados se cancela, e o numero para de depender de quantas suites
   rodaram antes.
7. **Suite que deixa estado quebra a proxima.** Ja aconteceu duas vezes: `ui.js` deixando painéis no
   `sessao.json` (a `fase7` restaurava os dela mais o que sobrou) e o app deixado no modo mapa (onde
   `style.order` nao tem efeito visual e meia duzia de checagens de ordem falha por nada). Toda
   suite agora **fixa o estado no comeco**, e nao so limpa no fim.

### O que mudou nos numeros com o redesenho

| | Fase 2 | agora |
|---|---|---|
| Base do app, 0 painéis, sem depurador | 283 MB | **330 MB** |
| RAM marginal por painel | 11–20 MB | **15–28 MB** |
| CPU parado, 8 painéis | 0,06–0,1% | **~1,6%** |

Os ~47 MB a mais na base sao DOM e scripts dos overlays (paleta, modais, historico, diff, mapa), nao
custo de painel. O CPU parado subiu porque agora ele e medido com a **janela em primeiro plano**
(`aoFrente` no `fase2`), e quase tudo dele esta no **processo de GPU** compondo as animacoes de
pulso — com a janela oculta o Chromium pausa a renderizacao e o mesmo app le 0,02%. O numero maior e
o honesto: e o caso real, com alguem olhando a tela.

**O orcamento de CPU parado ja esta apertado, e todo relogio novo cobra dele.** Medido: o poller do
`registro.js` a cada 2s levava os 1,6% para **1,86%** — 0,25pp por um modulo que le tres arquivos de
1 KB. O custo nao e o trabalho, e **acordar o processo**: temporizador frequente impede o Windows de
agrupar timers e deixar a CPU dormir. Antes de escolher a cadencia de qualquer relogio novo, rode o
`teste:fase2` com dois valores e compare — copiar o intervalo do modulo vizinho e como este passou
perto de estourar a meta.
