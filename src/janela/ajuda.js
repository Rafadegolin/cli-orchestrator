'use strict';

// A ajuda dentro do app: como usar tudo, sem sair para o navegador.
//
// O conteudo e uma estrutura de dados, nao HTML solto, por dois motivos: o
// indice se monta sozinho a partir das secoes (nao ha como um sumiu do outro),
// e os NUMEROS vem das constantes reais do app (`{portaBase}` e afins), em vez
// de digitados no texto -- documentacao que repete constante a mao vira mentira
// na primeira mudanca de codigo.

const elAjuda = document.getElementById('ajuda');
const elAjudaIndice = document.getElementById('ajuda-indice');
const elAjudaCorpo = document.getElementById('ajuda-corpo');
const btnAjuda = document.getElementById('btn-ajuda');
const btnAjudaFechar = document.getElementById('ajuda-fechar');

let constantes = {
  portaBase: 3100,
  portasPorPainel: 5,
  portaEventos: 47615,
  pastaDados: '~/.orquestrador',
  arquivoHooks: '~/.claude/settings.json',
  minutosUso: 5,
  minutosBusca: 10,
  // O modificador dos atalhos tambem vem do codigo, e nao digitado no texto:
  // e a mesma regra dos numeros. No Mac isto vira ⌘ e ⌥, e sem o marcador a
  // ajuda inteira mentiria uma tecla que nao existe la.
  mod: 'Ctrl',
  alt: 'Alt',
  ajudaTecla: 'F1',
  porta: '%PORT%',
  origemFlow: 'https://flow.pronixhub.com.br',
  descricaoFlow: 4000,
  segundosInbox: 60,
  esperarOrq: 90,
  maxFilhosOrq: 6,
  maxPromptOrq: 5000,
  arquivoSkill: '~/.claude/skills/orquestrador/SKILL.md',
  arquivoNotas: '~/.orquestrador/notas.json',
};

const p = (texto) => ({ tipo: 'p', texto });
const aviso = (texto) => ({ tipo: 'aviso', texto });
const passos = (itens) => ({ tipo: 'passos', itens });
const lista = (itens) => ({ tipo: 'lista', itens });
const tabela = (cabecalho, linhas) => ({ tipo: 'tabela', cabecalho, linhas });
// O bloco `key` do doc 04: tecla em caixa mono e a descricao ao lado. So para
// atalhos -- os outros assuntos continuam em tabela, que carrega duas colunas
// de significado e viraria lista sem sentido.
const teclas = (pares) => ({ tipo: 'teclas', pares });

// `soEm` limita a secao a uma plataforma. O filtro roda UMA vez e o que sai
// daqui e a lista ja filtrada: indice, corpo e teste leem a mesma fonte, entao
// a contagem deles continua batendo (testes/ajuda.js compara os tres).
const TODAS_SECOES = [
  {
    id: 'oque',
    titulo: 'O que este app faz',
    blocos: [
      p('Ele mostra várias sessões do Claude Code ao mesmo tempo, numa grade, cada uma identificada '
        + 'pela feature, misturando projetos diferentes.'),
      lista([
        '<b>Ver todos os terminais de uma vez</b>, em vez de uma sessão por vez com lista lateral.',
        '<b>Saber na hora quem parou te esperando</b>, e há quanto tempo, pela bolinha de status.',
        '<b>Ordenar por urgência</b>, e não por repositório: quem espera há mais tempo aparece em cima.',
      ]),
      p('Cada sessão roda no próprio worktree, com a própria faixa de portas. Duas features do mesmo '
        + 'projeto não brigam pelos arquivos nem pela porta 3000.'),
    ],
  },
  {
    id: 'comecar',
    titulo: 'Primeiros passos',
    blocos: [
      passos([
        '<b>Instale os hooks</b> no botão "Hooks: instalar", no rodapé desta barra lateral. '
          + 'É o que faz as bolinhas mudarem sozinhas.',
        '<b>Cadastre um projeto</b> no ícone de pasta da seção PROJETOS: escolha a pasta do repositório. '
          + 'Se você tem vários, <b>Várias…</b> aceita escolher tudo de uma vez, e cada um já sai '
          + 'com sua própria faixa de portas.',
        '<b>Clique no projeto</b>, dê um nome à sessão e confirme. '
          + 'O painel abre e o Claude sobe sozinho.',
      ]),
      aviso('Sem os hooks o app funciona, mas os status ficam parados — e é o status que faz a grade '
        + 'valer a pena. O app pergunta antes de editar o <code>{arquivoHooks}</code>, faz backup e '
        + 'preserva o que já estiver lá. Se o botão disser <b>desatualizados</b>, é porque o app '
        + 'passou a registrar mais eventos do que os que estão lá: clique para registrar de novo.'),
    ],
  },
  {
    id: 'sessoes',
    titulo: 'Abrir sessões',
    blocos: [
      p('Clicar num projeto abre a pergunta de como abrir. Em <b>Sessão nova</b>, o que roda depende '
        + 'do nome que você digita ali:'),
      tabela(['Campo do nome', 'O que acontece'], [
        ['com nome', 'Roda <code>claude -w nome</code>: cria um worktree isolado. O nome é limpo '
          + 'automaticamente (acento e símbolo viram tracinho), porque ele vira nome de branch. '
          + 'A dica embaixo do campo mostra o nome exato do worktree e do branch antes de você confirmar.'],
        ['vazio', 'Roda <code>claude</code> na pasta do projeto, sem worktree.'],
      ]),
      aviso('O <b>branch</b> criado se chama <code>worktree-&lt;nome&gt;</code>. Esse prefixo é do '
        + 'próprio Claude Code — a flag <code>-w</code> aceita só o nome, e não o nome do branch. '
        + 'O app mostra o resultado na dica em vez de esconder.'),
      p('Pela <b>paleta</b> ({mod}+K) dá para abrir sessão nova em qualquer projeto, e '
        + '<b>Abrir pasta qualquer…</b> abre um painel numa pasta sem cadastrar projeto.'),
      p('Projeto que não é repositório git aparece com a etiqueta <b>sem git</b> e nunca recebe '
        + '<code>-w</code> — worktree exige git.'),
      p('<b>Clicar num projeto pergunta o que você quer</b>: <b>Sessão nova</b>, <b>Retomar uma '
        + 'anterior</b> ou <b>Abrir terminal</b>. Retomar roda <code>claude -r</code>, que abre o '
        + 'seletor de conversas do próprio Claude dentro do painel — quem escolhe qual é você —, e '
        + 'só aparece quando existe conversa guardada.'),
      p('<b>Abrir terminal</b> abre um painel na pasta do projeto e <b>não inicia o Claude</b>: '
        + 'serve para rodar o dev server, um <code>git log</code>, o que for, sem gastar token. Ele '
        + 'ganha a própria faixa de portas, como qualquer painel — então o <code>PORT</code> dele '
        + 'não é o mesmo do painel do Claude da mesma feature. Na lateral ele aparece como '
        + '<b>terminal</b> e fica fora da fila de atenção: não há sessão ali para pedir nada.'),
      p('<b>Enter</b> no campo do nome abre a sessão nova.'),
      p('<b>Arrastar um arquivo para cima de um terminal</b> escreve o caminho dele na caixa de '
        + 'entrada do Claude, entre aspas. Serve para documento, print, o que for. <b>Nada é '
        + 'enviado</b>: o Enter continua sendo seu, então dá para escrever a pergunta junto e um '
        + 'arrasto sem querer não custa nada.'),
    ],
  },
  {
    id: 'status',
    titulo: 'As bolinhas de status',
    blocos: [
      p('Vêm dos hooks do Claude Code, não de ler o texto do terminal. Por isso são confiáveis e '
        + 'mudam em menos de um décimo de segundo, mesmo com o painel fora da tela.'),
      tabela(['Cor', 'Significa'], [
        ['<span class="ajuda-bolinha bolinha-esperando"></span> amarela', '<b>Tem uma pergunta te bloqueando</b>: permissão ou uma resposta. Só isso é amarelo, e é o único estado que entra na fila e notifica.'],
        ['<span class="ajuda-bolinha bolinha-rodando"></span> verde', 'Trabalhando.'],
        ['<span class="ajuda-bolinha bolinha-terminou"></span> azul', 'Terminou; pronto para você revisar.'],
        ['<span class="ajuda-bolinha bolinha-parada"></span> apagada', 'Acabou e ficou parada, sem nada pendente. Não te chama.'],
        ['<span class="ajuda-bolinha bolinha-encerrada"></span> cinza', 'Sessão encerrada.'],
        ['<span class="ajuda-bolinha bolinha-dormindo"></span> vazada', 'Sessão salva da última vez que você fechou o app, esperando você retomar.'],
      ]),
      p('Ao lado da bolinha vem sempre o texto — <b>trabalhando</b>, <b>esperando há 12min</b>, '
        + '<b>pronto para revisar</b>, <b>parada há 40min</b>, <b>sessão salva</b>. A cor acelera '
        + 'quem já conhece; o texto ensina quem está chegando. O motivo exato do Claude fica no '
        + 'balão ao passar o mouse.'),
      aviso('<b>Amarelo significa uma coisa só: alguém travado te esperando.</b> Uma sessão que '
        + 'apenas terminou e ficou parada não fica amarela — ela era, e isso enchia a fila de '
        + 'sessões que não pediam nada. Quando aparece amarelo, é porque tem pergunta.'),
    ],
  },
  {
    id: 'lateral',
    titulo: 'A barra lateral e a fila de atenção',
    blocos: [
      p('Cada projeto lista as <b>próprias sessões</b>, com o branch embaixo do nome; o que não '
        + 'pertence a projeto cadastrado vai para <b>Outras pastas</b>, e os workers ficam logo '
        + 'abaixo da sessão que os criou. Não há bloco separado de espera: a <b>linha da sessão '
        + 'que espera você acende em âmbar</b>, sobe para o topo do projeto e diz há quanto tempo — '
        + 'a fila de atenção é essa.'),
      lista([
        'A fila é sempre por <b>quem espera há mais tempo</b>, e a grade segue a mesma urgência.',
        '<b>{mod}+Enter</b> pula direto para a mais antiga e já põe o cursor lá.',
        'Clicar numa sessão foca o painel dela. O <b>⋯</b> da linha liga a outro repositório, '
          + 'copia o branch ou o caminho e fecha o painel.',
        'PR, CI, "pronto para revisar" (terminou com commits fora da base) e workers aparecem '
          + 'num <b>selo</b> na própria linha.',
        '<b>{mod}+B</b> recolhe a lateral para um trilho estreito, com a navegação, a cor de cada '
          + 'projeto e quem espera; em Configurações dá para deixá-la <b>compacta</b>, sem o branch.',
        'Quando o app não está em primeiro plano, uma <b>notificação do sistema</b> avisa, e a '
          + 'janela chama pela barra de tarefas ou pelo Dock, conforme o sistema — um toast '
          + 'pode ser descartado em silêncio, e esse piscar é o sinal que sobra.',
        'Dá para desligar os dois no botão <b>Avisos</b>, no rodapé da lateral (ou por '
          + '<b>{mod}+K</b> → avisos). A bolinha amarela, a fila e o <b>{mod}+Enter</b> continuam '
          + 'iguais: o que sai é a interrupção fora da janela.',
      ]),
      p('O placar, no rodapé da lateral, mostra quantas sessões estão vivas e quanto do processador '
        + 'o app está usando.'),
      p('Clicar no placar abre as <b>métricas do histórico</b>. No topo fica a linha de base dos últimos '
        + '{diasMetricas} dias: quanto tempo as sessões ficaram <b>esperando você</b>, quanto você '
        + 'leva para <b>responder</b> (a mediana; fechar o painel com a sessão esperando não conta '
        + 'como resposta) e quantas features foram <b>integradas</b>, com o tempo do último '
        + '<b>terminou</b> até o arquivar. Integrada é a worktree arquivada pelo app, que só '
        + 'arquiva o que já está na base. Embaixo vem o tempo de cada feature.'),
    ],
  },
  {
    id: 'aprovar',
    titulo: 'Aprovar sem entrar no terminal',
    blocos: [
      p('Quando o Claude pede permissão para alguma coisa, a pergunta aparece no <b>rodapé do '
        + 'painel</b>, com os botões <b>Aprovar</b> e <b>Ver</b>. O caso mais comum de interação '
        + 'deixa de exigir que você entre no terminal e digite.'),
      lista([
        '<b>Aprovar</b> responde <code>1. Yes</code> ao pedido que está na tela — nunca a opção de '
          + '"não perguntar mais", que mudaria o comportamento da sessão inteira.',
        '<b>Ver</b> só leva o cursor até o terminal, sem responder nada.',
        'Sessão que parou apenas <b>ociosa</b> aparece sem o botão: ali não há o que aprovar, ela '
          + 'está esperando você digitar.',
        'O pedido para <b>executar um plano</b> aparece na faixa, mas também sem o botão: ali a '
          + 'primeira opção liga o modo automático da sessão, e essa escolha é sua, no terminal.',
      ]),
      aviso('O app confere o pedido na tela do terminal antes de responder. Se ele não achar — '
        + 'porque você já respondeu por lá, por exemplo — <b>não escreve nada</b>: leva você ao '
        + 'painel e avisa. Aprovar nunca acontece às cegas.'),
      p('O amarelo pode acender <b>antes</b> do aviso oficial do Claude, que demora cerca de seis '
        + 'segundos, e apaga sozinho quando o painel volta a mostrar trabalho em curso — mesmo que a '
        + 'pergunta já respondida ainda esteja visível na tela.'),
    ],
  },
  {
    id: 'worktrees',
    titulo: 'Worktrees: retomar e arquivar',
    blocos: [
      p('A seta ao lado de cada projeto abre a lista dos worktrees existentes — o trabalho de ontem.'),
      lista([
        '<b>Clicar</b> abre um painel dentro do worktree continuando a última conversa dali.',
        'O <b>×</b> arquiva: remove a pasta do worktree e o branch.',
        '<b>limpar…</b> abre a lista com o tamanho em disco e a idade de cada uma, para arquivar '
          + 'várias de uma vez. Também está na paleta ({mod}+K).',
      ]),
      aviso('<b>Fechar o painel não apaga nada.</b> A pasta do worktree e o branch continuam no '
        + 'disco, e cada worktree é um checkout inteiro do projeto — com <code>node_modules</code> '
        + 'próprio. É por isso que a faxina existe: sem ela, elas só se acumulam.'),
      p('A etiqueta de cada worktree diz o que impede arquivá-la:'),
      tabela(['Etiqueta', 'Por que não dá para arquivar'], [
        ['aberto agora', 'Há uma sessão do Claude viva nele.'],
        ['N alterados', 'Há arquivo modificado sem commit.'],
        ['N commits', 'Há commit que ainda não foi para o branch base.'],
        ['(sem etiqueta)', 'Está limpo: pode arquivar.'],
      ]),
      aviso('Arquivar não tem desfazer, então o app confere tudo de novo na hora de arquivar — e '
        + 'também se recusa se houver um painel deste app aberto naquela pasta.'),
    ],
  },
  {
    id: 'diff',
    titulo: 'Comentar o diff para o agente',
    blocos: [
      p('Clicar na etiqueta de uma worktree mostra o diff: o que a sessão mudou desde que saiu da '
        + 'base, um arquivo por vez.'),
      lista([
        '<b>Clicar numa linha</b> abre uma caixa de comentário; <b>Shift+clique</b> em outra linha '
          + 'do mesmo arquivo pega o intervalo. <b>Enter</b> salva, <b>Shift+Enter</b> quebra a '
          + 'linha e <b>Esc</b> cancela só o comentário.',
        'Os comentários se acumulam num rascunho daquela worktree, que sobrevive a fechar e reabrir '
          + 'o diff. Clicar num comentário edita ou remove.',
        '<b>Colar no agente</b> junta tudo num pedido só — arquivo, linha e o trecho citado — e cola '
          + 'na caixa do Claude daquela worktree <b>sem enviar</b>. O Enter continua sendo seu.',
        'Sem sessão aberta na worktree, o app abre uma continuando a última conversa dali, já com '
          + 'o pedido na caixa.',
      ]),
      aviso('O rascunho não é guardado: fechar o app com comentário não colado pede confirmação. '
        + 'E o app não cola numa sessão esperando uma resposta, nem num painel onde o Claude não '
        + 'está aberto — ali cada linha do pedido viraria um comando do shell.'),
    ],
  },
  {
    id: 'scripts',
    titulo: 'Scripts do projeto: setup, run e arquivar',
    blocos: [
      p('Cada projeto pode ter três comandos de uma linha, configurados em <b>scripts…</b> no card '
        + 'expandido do projeto ou pela paleta. Eles ficam só nesta máquina: um repositório clonado '
        + 'nunca executa comando sozinho.'),
      lista([
        '<b>setup</b> roda no painel, antes do Claude, quando a worktree <b>acabou de ser criada</b> '
          + '(nova sessão com nome, implementação dupla, pedido do Pronix Flow). Reabrir ou retomar '
          + 'uma worktree que já existe não roda de novo.',
        '<b>run</b> vira o botão <b>▶</b> no cabeçalho: abre um terminal na mesma pasta com as '
          + '<b>mesmas portas</b> da sessão, então o dev server sobe no <code>PORT</code> que o '
          + 'Claude daquela sessão conhece.',
        '<b>arquivar</b> roda antes de apagar a worktree. Se ele falhar ou passar de um minuto, '
          + 'nada é apagado.',
      ]),
      p('Os scripts recebem <code>ORQ_RAIZ</code> (a pasta do projeto, para copiar o que não está '
        + 'no git), <code>ORQ_WORKTREE</code> e as portas (<code>PORT</code>, <code>ORQ_PORTAS</code>).'),
      aviso('Se o setup falhar, o Claude sobe assim mesmo e o erro fica na tela. Com setup '
        + 'configurado, quem cria a worktree da nova sessão passa a ser o app, e não o '
        + '<code>claude -w</code>. Na implementação dupla roda só o setup do repositório onde o '
        + 'painel abre; o do outro lado é avisado para você rodar.'),
    ],
  },
  {
    id: 'branch',
    titulo: 'Branch, PR e CI no painel',
    blocos: [
      p('Um chip no cabeçalho do painel diz em que pé está a branch da sessão: '
        + '<code>3 à frente · push</code> (commits que a base não tem, e que ainda não subiram), '
        + '<code>PR #12 · CI ✓</code> ou <code>PR #12 · CI ✗ 2</code>. Ele some no branch base e '
        + 'em painel de terminal.'),
      lista([
        'Clicar no chip abre o <b>painel Git</b> desta sessão, à direita (veja a seção seguinte).',
        'O push pergunta antes e nunca usa <code>--force</code>: se o remoto tem algo que a '
          + 'branch não tem, ele é recusado.',
        'PR e CI vêm do GitHub com o login que o git desta máquina já tem, lido na hora e '
          + 'descartado. Nada é guardado, e nenhuma janela de senha abre. Sem login, repositório '
          + 'público ainda responde; privado mostra só o que é local.',
        'O chip é atualizado quando a sessão termina, quando você volta para a janela e pelo '
          + '<b>Atualizar</b>. Não há consulta periódica.',
      ]),
      p('Na lateral, o <b>selo</b> da linha mostra as sessões que terminaram com commits na '
        + 'branch ainda não integrados. É o que procurar no fim do dia.'),
      aviso('CI vermelho não deixa a sessão amarela, e "pronto para revisar" não entra na fila de '
        + 'atenção nem no {mod}+Enter: o amarelo continua querendo dizer só uma coisa — tem '
        + 'pergunta te bloqueando.'),
    ],
  },
  {
    id: 'painel-git',
    titulo: 'O painel Git: do commit ao PR mesclado',
    blocos: [
      p('<b>{mod}+Shift+G</b>, o botão ao lado das Configurações na barra de título ou o chip de '
        + 'branch do painel abrem, à direita, o git da <b>sessão focada</b>. Ele nasce fechado e '
        + 'lembra se você o deixou aberto.'),
      lista([
        '<b>Alterações</b>: os arquivos mudados, cada um com uma caixa de marcar. Escreva a '
          + 'mensagem e faça o commit — só os marcados entram, e o app nunca usa '
          + '<code>--amend</code>, <code>--no-verify</code> nem <code>-a</code>. Se um hook de '
          + 'pre-commit recusar, o motivo aparece e nada fica no índice.',
        '<b>Gerar</b> escreve a mensagem (ou o título e a descrição do PR) com o Claude Code em '
          + 'segundo plano, a partir do diff. Custa alguns centavos de tokens por clique e não '
          + 'mexe na sessão do painel.',
        '<b>Git e novo PR</b>: os commits à frente da base, o push e o formulário do pull request '
          + '(título, descrição, base e rascunho). "Push e criar PR" sobe a branch antes, com a '
          + 'pergunta de sempre. Sem permissão de escrita no GitHub, abre a página do GitHub.',
        '<b>PR e CI</b>: os checks por nome, o fim do log de quem falhou, as revisões e os '
          + 'conflitos. <b>Pedir correção à sessão</b> cola os erros na caixa do Claude, sem Enter. '
          + '<b>Mesclar</b> pergunta antes, recusa com checks falhando e confere que ninguém subiu '
          + 'commit novo desde que a tela foi lida.',
      ]),
      aviso('A credencial do GitHub é a do git desta máquina, lida na hora e descartada. Os padrões '
        + 'do PR (branch base e rascunho) ficam em Configurações → Git e projetos.'),
    ],
  },
  {
    id: 'env',
    titulo: 'Arquivos que o worktree não leva',
    blocos: [
      p('Um worktree é um checkout limpo: arquivos ignorados pelo git, como o <code>.env</code>, não '
        + 'vão junto. Sem eles a aplicação não sobe lá dentro, e a feature nova parece quebrada sem motivo.'),
      p('Quando o app detecta essa situação, aparece um aviso na lista de worktrees com o botão de criar '
        + 'um <code>.worktreeinclude</code> listando o que copiar para cada worktree novo.'),
    ],
  },
  {
    id: 'portas',
    titulo: 'Portas: rodar dois servidores ao mesmo tempo',
    blocos: [
      p('Cada painel reserva <b>{portasPorPainel} portas livres</b>, e a primeira aparece no '
        + 'cabeçalho do painel. Isso é o que permite subir o dev de duas features do mesmo projeto '
        + 'sem uma derrubar a outra.'),
      p('A faixa é <b>escolhida por projeto</b> na hora de cadastrar, e vale também para os '
        + 'worktrees dele. Assim dois projetos rodando ao mesmo tempo nem chegam perto um do outro. '
        + 'Projeto cadastrado sem escolher faixa usa a padrão, a partir da <b>{portaBase}</b>.'),
      p('As portas chegam ao terminal como variáveis de ambiente:'),
      tabela(['Variável', 'Para que serve'], [
        ['<code>PORT</code>', 'A convenção que Next, Nest e Express já leem sozinhos.'],
        ['<code>ORQ_PORTA</code>', 'A mesma porta, com nome explícito.'],
        ['<code>ORQ_PORTAS</code>', 'As {portasPorPainel} separadas por vírgula, para monorepo que sobe vários apps.'],
      ]),
      aviso('Metade do trabalho fica no seu projeto: ele precisa LER a variável. Veja a tabela abaixo.'),
      tabela(['Stack', 'O que fazer no projeto'], [
        ['Next', 'O <code>next dev</code> já respeita <code>PORT</code>. Um <code>-p 3001</code> fixo no script <b>vence</b> a variável e precisa sair.'],
        ['Vite', 'Ignora <code>PORT</code>. Use <code>vite --port {porta}</code> no script, ou leia <code>process.env.PORT</code> no vite.config — que funciona igual nos dois sistemas.'],
        ['Nest / Express', 'Garanta <code>app.listen(process.env.PORT ?? 3000)</code>.'],
        ['Turborepo', 'Cada app pega uma posição de <code>ORQ_PORTAS</code>.'],
      ]),
    ],
  },
  {
    id: 'ligacoes',
    titulo: 'Ligar sessões de repositórios diferentes',
    blocos: [
      p('Para uma feature que mexe no backend e no frontend ao mesmo tempo, em repositórios separados: '
        + '<b>Ligar a outro repositório…</b>, no <b>⋯</b> do painel ou da linha na lateral, dá a esta sessão acesso ao código da outra. '
        + 'Elas param de reexplicar o contrato da API uma para a outra.'),
      lista([
        'Ligar a <b>outro painel aberto</b> é <b>mútuo</b>: cada lado enxerga o repositório do outro.',
        'Ligar a um <b>projeto cadastrado sem painel</b> é <b>só de ida</b>, porque não há sessão do outro lado.',
        'Numa sessão já rodando o app usa <code>/add-dir</code>, e você vê o comando e a confirmação acontecerem no terminal.',
      ]),
      aviso('Desligar tira o registro dos dois lados, mas a sessão que já está rodando só perde o acesso '
        + 'ao ser reiniciada — não existe comando para remover um diretório de uma sessão viva.'),
      p('<b>Quando o repositório fica para trás:</b> se o merge acontece no servidor enquanto você '
        + 'trabalha numa worktree, o checkout principal envelhece sem avisar — e as worktrees novas '
        + 'nascem a partir dele. O app busca do remoto <b>ao expandir um projeto</b>, <b>quando você '
        + 'volta para a janela</b> e a cada {minutosBusca} minutos. Havendo atraso, a linha do '
        + 'projeto ganha uma marca <b>↓</b> mesmo com o card fechado; abrir o card mostra '
        + '<b>&lt;branch&gt; está N commits atrás</b>, com um botão para atualizar. A atualização é '
        + 'sempre <b>fast-forward</b>: se não der, ela recusa em vez de criar merge ou conflito no '
        + 'seu checkout.'),
      p('Para conferir na hora, procure <b>remoto</b> na paleta (<b>{mod}+K</b>) — é o único caminho '
        + 'que ignora o intervalo mínimo entre duas buscas do mesmo projeto.'),
    ],
  },
  {
    id: 'dupla',
    titulo: 'Implementação dupla: uma sessão, dois repositórios',
    blocos: [
      p('O botão <b>Implementação dupla</b> na barra de cima resolve o caso em que ligar duas '
        + 'sessões ainda dá trabalho demais: a feature nasce nos dois repositórios ao mesmo tempo, '
        + 'e você quer <b>uma</b> conversa só. Escolha os dois projetos, dê a <b>cada um</b> o nome '
        + 'do branch dele, e o app cria as duas worktrees e abre uma sessão que enxerga as duas.'),
      lista([
        '<b>Um nome por repositório</b>, porque cada um tem a sua issue: o backend pode ir para <code>worktree-api-pix</code> e o frontend para <code>worktree-issue-42</code>. A linha embaixo de cada campo mostra o nome real do branch antes de você confirmar.',
        'Os dois campos são independentes — para usar o mesmo nome nos dois, digite o mesmo nos dois.',
        'Worktree que já existe é <b>reaproveitada</b>, nunca recriada: para voltar amanhã à mesma dupla, basta redigitar os nomes. A prévia diz <b>criar</b> ou <b>reaproveitar</b> para cada lado.',
        'Você escolhe em qual dos dois o terminal abre. O outro entra por <code>--add-dir</code>, que dá acesso de <b>ferramenta</b> — o Claude lê <b>e escreve</b> nos dois.',
        'A sessão se chama como o branch do repositório onde o terminal abriu. O do outro lado aparece no chip <b>1 ligado</b> do cabeçalho.',
        'Se o segundo repositório falhar, o primeiro é desfeito: não fica meia dupla no disco.',
        'O botão <b>Revisão</b> do cabeçalho cola na caixa do Claude o pedido de revisar tudo e dar push — numa sessão ligada, “nas respectivas branchs”; numa sessão só, “na respectiva branch”. Ele <b>não envia</b>: você lê e aperta Enter.',
      ]),
      aviso('As duas worktrees aparecem na lista de cada projeto como qualquer outra, e são arquivadas '
        + 'pelo mesmo caminho. Como não foi o <code>claude -w</code> que as criou, elas não ficam '
        + 'trancadas com o PID da sessão — quem impede de arquivar a que está em uso é o painel aberto '
        + 'na pasta.'),
    ],
  },
  {
    id: 'flow',
    titulo: 'Abrir uma sessão a partir do Pronix Flow',
    blocos: [
      p('No Flow, o botão <b>Abrir no Claude</b> de uma issue abre a sessão aqui: o app cria a '
        + 'worktree no branch da issue, sobe o Claude nela e deixa a <b>descrição da issue digitada '
        + 'na caixa de entrada</b> — só ela, sem cabeçalho nem link. Você lê e aperta Enter: nada é '
        + 'enviado sozinho. Issue sem descrição abre com a caixa vazia. O caminho contrário — '
        + 'escolher a issue aqui, sem abrir o navegador — está na próxima seção, '
        + '<b>Minhas issues</b>.'),
      passos([
        '<b>Cadastre o projeto</b> aqui, apontando para a pasta do clone. É por ele que o app '
          + 'descobre onde o repositório mora: o Flow manda <code>owner/repo</code>, e nunca um '
          + 'caminho de disco.',
        '<b>Defina o repositório na issue</b>, no painel lateral do detalhe dela, dentro do Flow.',
        '<b>Clique em Abrir no Claude.</b> Com o app fechado, o link <code>{protocolo}://</code> '
          + 'abre ele primeiro.',
      ]),
      p('O branch é o que o Flow manda (<code>feature/TECH-1120</code>), e é esse mesmo que vai '
        + 'para o git — é o que faz a PR e as regras de CI do time baterem. A pasta da worktree '
        + 'usa a versão sem barra (<code>feature-TECH-1120</code>), porque barra não vira nome '
        + 'de pasta.'),
      lista([
        'Clicar de novo na mesma issue <b>foca</b> a sessão que já existe, em vez de abrir outra.',
        'Worktree que já existe é reaproveitada, então dá para voltar amanhã à mesma issue.',
        'O número da issue vira um chip no cabeçalho do painel: clicar abre a issue no navegador.',
        'Se o repositório da issue não estiver cadastrado aqui, o Flow copia o nome da branch '
          + 'para a área de transferência e este app avisa qual repositório faltou.',
        'O app <b>não</b> mexe na issue: atribuir, mover de coluna e comentar na PR continuam '
          + 'sendo do Flow.',
      ]),
      aviso('O app escuta em <code>127.0.0.1:{portaEventos}</code>, a mesma porta dos hooks, e só '
        + 'aceita pedido de site que esteja na lista de origens. Para fechar essa porta de '
        + 'entrada inteira, ponha <code>"externo": "desligado"</code> '
        + 'no <code>ui.json</code> da pasta <code>{pastaDados}</code> — o link '
        + '<code>{protocolo}://</code> para junto. A lista <b>Minhas issues</b> continua '
        + 'funcionando: ela é um botão deste app, e não um pedido vindo de fora.'),
    ],
  },
  {
    id: 'inbox',
    titulo: 'Minhas issues: a próxima tarefa sem ir ao navegador',
    blocos: [
      p('A página <b>Issues</b>, na navegação da lateral (ou <b>{mod}+Shift+I</b>), '
        + 'lista em tabela as issues do Pronix Flow <b>abertas e atribuídas a você</b> — as em '
        + 'progresso primeiro, depois as a fazer e o backlog — e abre a sessão de qualquer uma '
        + 'com um clique. A aba <b>Ciclo atual</b> mostra todas as issues do ciclo dos times, de '
        + 'qualquer pessoa, com responsáveis e labels. É o mesmo resultado do <b>Abrir no Claude</b>, sem trocar de janela.'),
      passos([
        '<b>Crie um token pessoal no Flow</b>, em Configurações → <b>Tokens de API</b>. Ele '
          + 'aparece uma vez só: copie na hora. O botão <b>Criar um token no Flow</b> do '
          + 'formulário abre essa página.',
        '<b>Abra Minhas issues aqui</b> e cole o token. O endereço já vem preenchido com '
          + '<code>{origemFlow}</code>; troque só se o seu Flow for outro.',
        '<b>Conectar</b> confere o token com o Flow antes de guardar. Se ele for recusado, '
          + 'nada é gravado, e o motivo aparece embaixo do campo.',
        '<b>Clique em Abrir</b> na issue. Daí em diante é exatamente o caminho da seção '
          + 'anterior: worktree no branch da issue, descrição na caixa do Claude e nada '
          + 'enviado sozinho.',
      ]),
      tabela(['A linha diz', 'O que fazer'], [
        ['<code>→ nome-do-projeto</code>', 'Nada: é nesse projeto cadastrado que a sessão vai abrir.'],
        ['a issue não tem repositório no Flow', 'Escolha o repositório no painel lateral da issue, dentro do Flow, e clique em <b>Atualizar</b>.'],
        ['repositório não cadastrado aqui', 'Cadastre o projeto apontando para o clone daquele repositório.'],
        ['mais de um projeto aponta para este repositório', 'Há dois clones do mesmo repositório cadastrados, e a lista não escolhe por você. Remova um, ou abra pelo projeto.'],
      ]),
      lista([
        'Filtre pelo seletor de projeto, ou digite parte do identificador ou do título. '
          + '<b>Sem projeto cadastrado</b> junta as issues que não abrem aqui.',
        '<b>Abrir</b> numa issue que já tem sessão <b>foca</b> a sessão, em vez de abrir outra.',
        'O <b>↗</b> da linha abre a issue no Flow, no navegador.',
        'Uma descrição com mais de {descricaoFlow} caracteres entra cortada, com uma marca '
          + 'avisando o corte — o mesmo teto do <b>Abrir no Claude</b>.',
        'A lista é lida ao abrir, no botão <b>Atualizar</b> e ao voltar para a janela com ela '
          + 'aberta, no máximo uma vez a cada {segundosInbox} segundos. Nada fica consultando '
          + 'o Flow em segundo plano.',
        'A lista só <b>lê</b>: não atribui, não muda a issue de coluna e não comenta. Isso '
          + 'continua sendo do Flow.',
      ]),
      aviso('O token só lê as issues de quem o criou: não cria, não altera e não dá acesso ao '
        + 'resto da conta. Aqui ele fica <b>cifrado pelo sistema</b> na pasta '
        + '<code>{pastaDados}</code> e nunca volta para a tela. <b>Desconectar</b> apaga o '
        + 'arquivo; para cortar o acesso de vez, revogue o token no Flow, em Configurações → '
        + 'Tokens de API.'),
    ],
  },
  {
    id: 'orquestracao',
    titulo: 'Workers: uma sessão dividindo o trabalho com outras',
    blocos: [
      p('Uma sessão do Claude aberta aqui pode <b>criar workers</b>: outras sessões, cada uma num '
        + 'painel novo, numa worktree e num branch próprios, que você vê trabalhando na grade como '
        + 'qualquer outra. A sessão que pediu, a <b>coordenadora</b>, acompanha cada worker até o fim, '
        + 'lê o que ele mudou e mescla o branch dele no dela.'),
      passos([
        '<b>Ligue a orquestração</b> em <b>{mod}+K</b> → ligar a orquestração de workers. O app '
          + 'pergunta antes, porque grava uma skill em <code>{arquivoSkill}</code>.',
        '<b>Commite</b>, na sessão coordenadora, o que os workers precisam enxergar: cada um nasce '
          + 'do commit atual dela.',
        '<b>Peça a divisão</b>: "divida isto em três partes e entregue cada uma a um worker". A '
          + 'sessão usa a skill sozinha.',
        'Os workers <b>começam sozinhos</b>, alguns segundos depois de o painel abrir. Pedidos de '
          + 'permissão continuam com você, na faixa de cada painel, como sempre.',
      ]),
      lista([
        'O painel do worker mostra <b>↳ coordenadora</b> no cabeçalho (clique para ir até ela), o '
          + 'card dela na lateral conta os workers, e no mapa uma linha liga os dois.',
        'No máximo <b>{maxFilhosOrq} workers vivos</b> por coordenadora, e todos passam pela fila de '
          + 'partida. Cada worker gasta tokens como uma sessão sua.',
        'O pedido de cada worker tem até {maxPromptOrq} caracteres. A coordenadora espera um worker '
          + 'em chamadas de até {esperarOrq} segundos, repetidas até ele terminar.',
        'Um worker não cria outros workers, e uma coordenadora só enxerga os próprios.',
        'Fechar a coordenadora não fecha os workers: eles seguem como sessões comuns, e o chip passa '
          + 'a dizer que ela foi fechada. Ao reiniciar o app, a relação entre os dois não volta.',
      ]),
      aviso('As rotas só atendem sessões abertas neste app, em 127.0.0.1:{portaEventos}, e '
        + '<b>recusam qualquer página web</b>. <b>Desligar</b> a orquestração pela mesma paleta remove '
        + 'a skill; uma sessão que já estava aberta pode lembrar dela até reiniciar, mas o app passa a '
        + 'recusar os pedidos.'),
    ],
  },
  {
    id: 'notas',
    titulo: 'Bloco de notas: texto que não se perde',
    blocos: [
      p('<b>Bloco de notas</b>, na navegação da lateral, <b>{mod}+Shift+N</b> (que também fecha, '
        + 'com o foco no bloco) ou <b>{mod}+K</b> → bloco de notas '
        + 'abre na grade um painel de texto livre, com abas, para rascunho de prompt, lista de '
        + 'tarefas ou um log colado. <b>O texto é guardado sozinho</b> enquanto você escreve, e volta '
        + 'inteiro quando você reabre o bloco, depois de fechar o painel ou o app.'),
      tabela(['Para', 'Faça'], [
        ['Nova aba', 'O <b>+</b> na barra de abas.'],
        ['Renomear uma aba', 'Duplo clique no nome. Sem nome, a aba se chama pela primeira linha do texto.'],
        ['Fechar uma aba', 'O <b>×</b> da aba. Com texto, o app pergunta antes; a última aba é esvaziada, e não fechada.'],
        ['Formatar', 'A barra acima do texto: negrito, itálico, sublinhado, tachado, código, título e listas. <b>{mod}+B</b>, <b>{mod}+I</b> e <b>{mod}+U</b> também (no bloco, o {mod}+B é negrito, e não a lateral).'],
        ['Buscar', '<b>{mod}+F</b>. Os achados ficam marcados; Enter vai para o próximo, Shift+Enter para o anterior, Esc fecha e seleciona o atual.'],
        ['Mandar para uma sessão', '<b>▸ sessão</b> (ou {mod}+Shift+Enter): cola a seleção, ou a aba inteira, na caixa da sessão escolhida, <b>sem enviar</b>, em Markdown (**negrito**, listas com -).'],
      ]),
      lista([
        'Fechar o painel pelo <b>×</b> não apaga nada: só fecha a vista. Há um bloco de notas só, e '
          + 'abrir de novo foca o que já está aberto.',
        'Tab escreve uma tabulação, {mod}+Z desfaz, e soltar um arquivo em cima do bloco escreve o '
          + 'caminho dele no texto. Colar entra como texto puro: a formatação de uma página ou do Word '
          + 'não vem junto.',
        'O texto fica em <code>{arquivoNotas}</code>, com uma cópia <code>.bak</code> feita a cada vez '
          + 'que o app abre. Se o arquivo um dia vier estragado, ele é guardado ao lado com o nome '
          + '<code>.ilegivel-&lt;data&gt;</code> em vez de ser sobrescrito.',
        'O limite é de 50 abas e 1 MB por aba. Acima disso o app avisa e deixa de gravar, sem cortar '
          + 'o que já estava guardado.',
      ]),
    ],
  },
  {
    id: 'grade',
    titulo: 'A grade: densidade e tema',
    blocos: [
      p('A grade é sempre ordenada por <b>urgência</b>: quem espera você vem primeiro. À direita '
        + 'da barra de cima fica a densidade, lembrada entre execuções:'),
      tabela(['Controle', 'O que faz'], [
        ['1 · 2 · 3', 'Quantas colunas. Cada linha de painéis ocupa a <b>altura visível inteira</b> '
          + 'da janela; o que não cabe numa linha rola para baixo. Na 3 o rótulo de status some e a '
          + 'bolinha assume.'],
        ['P', 'O slot personalizado: aqui cada painel pode ter um tamanho diferente. Arraste a '
          + '<b>alça do canto inferior direito</b> e ele cresce em colunas e linhas da grade — por '
          + 'exemplo dois terminais grandes lado a lado e dois pequenos dividindo a terceira coluna.'],
      ]),
      aviso('O personalizado é um <b>molde por posição</b>, e não um tamanho preso a uma sessão: ele '
        + 'guarda "o primeiro painel é grande, o terceiro é pequeno". Como a grade é ordenada por '
        + 'urgência, a forma da tela fica parada, mas quem ocupa o slot grande muda conforme os '
        + 'status mudam. Para redefinir, procure <b>layout</b> na paleta.'),
      p('O botão de tema fica na barra de título, ao lado da busca. O <b>terminal continua escuro '
        + 'nos dois temas</b>: código monoespaçado sobre fundo claro atrapalha a leitura.'),
      p('A <b>cor de destaque</b> (foco, botões principais, a bolinha de sessão rodando e o cursor '
        + 'do terminal) não precisa ser verde: procure <b>Cor de destaque</b> na paleta ({mod}+K) e '
        + 'escolha uma das prontas ou qualquer outra. O tom é ajustado sozinho em cada tema para o '
        + 'texto continuar legível, e o seletor avisa se a cor ficar parecida com a de "esperando". '
        + 'Ela vale para o app todo e não entra nos layouts salvos.'),
      p('A <b>fonte</b> também é sua: procure <b>Fonte</b> na paleta e escreva o nome de qualquer '
        + 'fonte instalada na máquina, uma para a interface e outra para o terminal (que vale também '
        + 'para os textos de código da tela), mais o tamanho do terminal. Nada é baixado; se o nome '
        + 'não existir na máquina, o seletor avisa e a tela segue com a padrão. Em branco, volta à do app.'),
      p('No canto esquerdo da barra de título, o primeiro botão <b>recolhe a barra lateral</b> '
        + '(<b>{mod}+B</b>), e a grade ocupa o espaço dela — os terminais refluem sozinhos. A escolha '
        + 'é lembrada. Com ela recolhida, a fila de atenção continua alcançável por <b>{mod}+Enter</b> '
        + 'e o resto pela paleta; se sair versão nova, uma bolinha acende no próprio botão, porque '
        + 'o aviso de atualização mora lá dentro.'),
      p('Cada painel tem uma <b>faixa colorida no topo</b> com a cor do projeto — worktrees do mesmo '
        + 'projeto usam um tom mais claro da mesma cor, para se lerem como parentes. A mesma cor '
        + 'aparece à esquerda de cada item na lista de sessões. Para trocar, use o <b>⋯</b> do projeto '
        + '(ou o <b>botão direito</b> sobre ele) e <b>Cor e ícone…</b>: os tons já usados por outro '
        + 'projeto vêm marcados. Clicar no ícone do projeto abre uma sessão nova, como o resto da linha.'),
      lista([
        'Com muitos painéis a grade <b>rola</b> em vez de espremer todo mundo.',
        '<b>Alt+setas</b> pulam para o terminal ao lado, acima ou abaixo — sem tirar a mão do teclado.',
        'O painel em que você está <b>não muda de lugar</b> quando outra sessão passa a esperar.',
        'Painel fora da área visível <b>para de desenhar</b> e guarda a saída, escrevendo tudo de uma vez quando volta. Nada se perde.',
        'Clicar num painel dá foco; só o painel focado recebe o teclado. O <b>×</b> fecha e mata o processo de verdade.',
      ]),
    ],
  },
  {
    id: 'mapa',
    titulo: 'O mapa: painéis onde você quiser',
    blocos: [
      p('<b>Mapa</b>, ao lado de <b>Grade</b> na barra de cima, troca a grade por uma superfície onde '
        + 'cada painel tem lugar e tamanho próprios — e as <b>ligações entre sessões viram linhas</b> '
        + 'desenhadas entre elas. São os mesmos painéis: trocar de modo não reinicia nada.'),
      tabela(['Gesto', 'O que faz'], [
        ['Arrastar o cabeçalho', 'Move o painel. O corpo não move nada: ali é o terminal, e arrastar '
          + 'dali roubaria a seleção de texto.'],
        ['Arrastar a alça do canto', 'Redimensiona, como uma janela. O terminal <b>reflui</b> — ganha '
          + 'ou perde colunas de verdade, em vez de esticar a imagem.'],
        ['Visão geral', 'Troca os painéis por cartões para você ver o conjunto. O terminal não é '
          + 'encolhido, é trocado: escalar borraria o texto.'],
      ]),
      p('Posição e tamanho <b>encaixam de 20 em 20 pixels</b>, na mesma malha das bolinhas do fundo — '
        + 'por isso os painéis ficam alinhados entre si sem você mirar. Tudo é lembrado junto com o '
        + 'arranjo: fechar e reabrir o app devolve o mapa como você deixou.'),
      p('No mapa somem a densidade e a ordenação: nenhuma das duas tem efeito sobre painel posicionado '
        + 'à mão, e controle que não faz nada é pior que controle ausente.'),
    ],
  },
  {
    id: 'paleta',
    titulo: 'A paleta de comandos',
    blocos: [
      p('<b>{mod}+K</b> (ou o campo de busca na barra de título) abre a paleta: um lugar só para '
        + 'chegar a qualquer sessão, projeto ou ação, sem procurar na tela.'),
      lista([
        'Digite parte do nome de uma sessão para pular direto para ela.',
        'A busca <b>ignora acento</b>: procurar por <code>sessao</code> acha "sessão".',
        'Setas para navegar, <b>Enter</b> para executar o primeiro, <b>Esc</b> para fechar.',
      ]),
    ],
  },
  {
    id: 'uso',
    titulo: 'Quanto do seu Claude já foi',
    blocos: [
      p('O medidor no topo mostra duas coisas: <b>5h</b> é a janela da sessão atual e <b>7d</b> é a '
        + 'semana. São da <b>conta inteira</b> — incluem o que você gastou fora deste app. É o mesmo '
        + 'que o <code>/usage</code> responde dentro de um painel, sem você precisar entrar em um.'),
      p('<b>Clique nele</b> (ou procure "uso" na paleta) para ver as duas barras grandes com a hora '
        + 'do reset de cada uma.'),
      aviso('Se aparecer <b>—</b> no lugar da porcentagem, é porque a consulta não foi: sem internet, '
        + 'ou com a credencial do Claude vencida — abrir uma sessão renova. O app <b>não estima</b> '
        + 'esse número por conta própria. Ele consulta a cada {minutosUso} minutos, e só com a '
        + 'janela à vista.'),
    ],
  },
  {
    id: 'fila',
    titulo: 'A fila de partida',
    blocos: [
      p('Várias sessões do Claude partindo ao mesmo tempo saturam a máquina. Quando já há <b>{tetoFila} '
        + 'sessões rodando</b>, a próxima fica retida e o painel mostra <b>na fila</b>; ela parte sozinha '
        + 'quando abrir vaga.'),
      p('Você nunca fica preso atrás disso: <b>clicar na etiqueta</b> começa na hora, e uma espera longa '
        + 'demais parte por conta própria.'),
    ],
  },
  {
    id: 'fechar',
    titulo: 'Fechar, reabrir e atualizar',
    blocos: [
      p('O arranjo de painéis é salvo. Ao reabrir, eles voltam <b>adormecidos</b>, com um botão de '
        + 'retomar em cada um e um <b>Retomar todas</b> na lateral — nada sobe sozinho sem você pedir.'),
      p('Cada painel volta com a <b>saída da vez anterior</b>, com cores: as últimas ~500 linhas, e um '
        + 'separador dizendo quando foram salvas. Ao retomar, a sessão nova desenha por baixo e o '
        + 'texto anterior fica logo acima, a uma rolagem.'),
      aviso('Saída de terminal pode ter segredo. Ela fica só nesta máquina, em '
        + '<code>{pastaDados}</code>, numa pasta de telas com nomes embaralhados, e some quando você '
        + 'fecha o painel. Para não guardar nada: {mod}+K → "Não guardar mais a saída dos terminais" '
        + '— o que já estava salvo é apagado na hora.'),
      p('Fechar o app com sessão rodando pede confirmação, dizendo quantas serão interrompidas.'),
      // A promessa muda de plataforma: no Windows o botao aplica e reinicia
      // sozinho; fora dele a troca depende do cmd.exe, entao o botao leva a
      // pagina da release. Prometer o reinicio nos dois seria mentira em um.
      ...(window.OrqShell.EH_WIN ? [
        p('Quando sai versão nova, o aviso aparece no rodapé da lateral, e o botão <b>aplica e '
          + 'reinicia</b> — inclusive nos pacotes em pasta, que não têm instalador: ali o app baixa '
          + 'só o próprio código (alguns MB, não o pacote inteiro), confere a integridade e troca ao '
          + 'reiniciar.'),
      ] : [
        p('Quando sai versão nova, o aviso aparece no rodapé da lateral e o botão <b>abre a página '
          + 'da release</b> para você baixar o pacote novo. Neste sistema o app não se troca '
          + 'sozinho: substituir o app enquanto ele roda exigiria mexer por dentro do pacote, o '
          + 'que aqui quebraria a assinatura dele.'),
      ]),
      p('A checagem acontece de tempos em tempos e <b>também quando você volta para a janela</b> — '
        + 'não é preciso fechar e reabrir o app para o aviso aparecer. Para conferir na hora, '
        + 'procure <b>versão</b> na paleta (<b>{mod}+K</b>).'),
      ...(window.OrqShell.EH_WIN ? [
        p('Quando a versão nova muda algo além do nosso código — o Electron, por exemplo —, a troca '
          + 'leve não serve, e aí o botão volta a levar você para a página da release dizendo por quê.'),
      ] : []),
      p('Seus dados ficam em <code>{pastaDados}</code>, fora da pasta do app: projetos, arranjo de '
        + 'painéis e a porta do servidor de eventos. Trocar a pasta do app não perde nada.'),
    ],
  },
  {
    id: 'atalhos',
    titulo: 'Atalhos',
    blocos: [
      teclas([
        ['{mod}+Enter', 'Pula para a sessão que espera há mais tempo'],
        ['{mod}+K', 'Abre a paleta de comandos'],
        ['{mod}+B', 'Recolhe ou mostra a barra lateral'],
        ['{mod}+Shift+N', 'Abre o bloco de notas; com o foco nele, fecha'],
        ['{mod}+Shift+G', 'Abre ou fecha o painel Git da sessão focada'],
        ['{mod}+,', 'Configurações'],
        ['{mod}+Shift+I', 'A página de Issues'],
        ['{mod}+Shift+H', 'A página de Histórico'],
        ['{alt}+setas', 'Pula para o terminal ao lado, acima ou abaixo'],
        ['{mod}+C', 'Copia a seleção do terminal; <b>sem</b> seleção, interrompe como sempre'],
        ['{mod}+Shift+C', 'Copia a seleção, sempre'],
        ['{mod}+Shift+V', 'Cola no terminal'],
        ['{ajudaTecla}', 'Abre esta ajuda'],
        ['Esc', 'Fecha o que estiver aberto por cima'],
        ['1 2 3', 'Densidade da grade: 1, 2 ou 3 colunas'],
        ['4', 'O slot personalizado (a quarta pílula da barra)'],
        ['Enter', 'No campo do nome da sessão, abre a sessão nova'],
      ]),
      p('As teclas <b>1</b> a <b>4</b> são ignoradas enquanto você digita num campo de '
        + 'texto ou dentro de um terminal — só valem quando o teclado não está em uso.'),
      p('No terminal, o <b>botão direito</b> abre Copiar / Colar / Selecionar tudo. '
        + 'O {mod}+C só copia quando há texto selecionado: sem seleção ele continua sendo '
        + 'o interromper de sempre, e copiar limpa a seleção justamente para o próximo '
        + '{mod}+C voltar a interromper.'),
      p('Enquanto você <b>seleciona</b> num terminal, a saída da sessão espera: arrastar além da '
        + 'borda rola o terminal, e texto novo chegando no meio disso fazia a seleção perder o '
        + 'começo. A saída retida aparece assim que você copia, clica, digita — ou em alguns '
        + 'segundos, para um pedido de permissão nunca ficar escondido atrás de uma seleção esquecida.'),
    ],
  },
  {
    id: 'macos',
    titulo: 'No macOS',
    // So o que MUDA. Repetir aqui o que funciona igual nos dois sistemas
    // transformaria a secao em ruido para quem ja conhece o app.
    soEm: 'darwin',
    blocos: [
      p('O app funciona igual aqui: hooks, worktrees, faixas de portas, ligações entre '
        + 'repositórios e o botão de aprovar são os mesmos. O que muda é isto.'),
      tabela(['Assunto', 'Como é aqui'], [
        ['<b>A primeira abertura</b>', 'O app não é assinado, então o Gatekeeper barra o duplo clique. Clique com o <b>botão direito → Abrir</b> e confirme: vale uma vez, e depois abre normalmente.'],
        ['<b>Atualizar</b>', 'O aviso aparece no rodapé da lateral e o botão abre a página da release. Não há reinício automático — trocar o app por dentro quebraria a assinatura do pacote.'],
        ['<b>Avisos</b>', 'Precisam ser autorizados em <b>Ajustes do Sistema → Notificações</b>. Fora da janela, o sinal é o ícone <b>quicando no Dock</b>, no lugar do piscar da barra de tarefas.'],
        ['<b>As barras de uso</b>', 'A credencial do Claude fica no <b>Chaveiro</b>, e não num arquivo. O sistema pede autorização na primeira leitura; um <b>Sempre Permitir</b> resolve. Recusar deixa só o medidor sem número.'],
        ['<b>Teclas</b>', '<b>⌘</b> no lugar do Ctrl e <b>⌥</b> nas setas. A ajuda abre por <b>⌘+/</b>, porque a fileira F é de mídia por padrão e o F1 mexe no brilho.'],
      ]),
      aviso('<b>Abrir pelo Finder é diferente de abrir pelo Terminal.</b> Aberto pelo ícone, o app '
        + 'não herda o <code>PATH</code> do seu shell — e é dele que vêm o <code>claude</code> e o '
        + '<code>git</code>. O app corrige isso sozinho no arranque, lendo o PATH do seu shell de '
        + 'login. Se mesmo assim um painel disser que não achou um comando, confira se ele roda '
        + 'num Terminal comum: o que valer lá é o que o app vai enxergar.'),
    ],
  },
  {
    id: 'problemas',
    titulo: 'Quando algo não funciona',
    blocos: [
      tabela(['Sintoma', 'Causa provável'], [
        ['As bolinhas não mudam de cor', 'Os hooks não estão instalados. Use o botão no rodapé da lateral, ou Configurações → Integrações.'],
        ['O dev server subiu na porta errada', 'O projeto não lê a variável <code>PORT</code>. Veja a seção de portas.'],
        ['A aplicação não sobe dentro do worktree', 'Falta o <code>.worktreeinclude</code> com o <code>.env</code>.'],
        ['Não consigo arquivar um worktree', 'A etiqueta dele diz o motivo: sessão viva, alteração sem commit ou commit fora da base.'],
        ['O painel abriu mas o comando não rodou', 'Pode estar na fila de partida. A etiqueta <b>na fila</b> aparece no cabeçalho; clique nela para começar agora.'],
        ['Cliquei em Aprovar e nada aconteceu', 'O pedido não estava mais na tela do terminal — provavelmente já foi respondido. O app avisa e leva você até lá em vez de responder às cegas.'],
        ['Minhas issues diz que o Flow recusou o token', 'O token foi revogado no Flow, ou foi colado pela metade. Crie outro em Configurações → Tokens de API e conecte de novo.'],
        ['A sessão diz que a orquestração está desligada', 'Ligue em {mod}+K → ligar a orquestração de workers. Desligada, o app recusa os pedidos mesmo com a skill instalada.'],
        ['Um worker abriu mas ficou parado com o pedido na caixa', 'O Claude não ficou pronto a tempo (fila cheia, ou o CLI demorou a subir). O app avisa; aperte Enter no painel do worker.'],
        ['Minhas issues diz que este Flow ainda não tem a inbox', 'O servidor do Flow é de uma versão anterior à que serve esta lista. O <b>Abrir no Claude</b> do navegador continua funcionando.'],
        // Sintomas que so existem em UMA plataforma. Espalhar a lista inteira nos
        // dois lados seria mandar a pessoa procurar o problema dela no meio de
        // coisas que nao podem acontecer na maquina dela.
        ...(window.OrqShell.EH_WIN ? [
          ['Fixei na barra de tarefas e virou o ícone do Electron', 'Fixar guarda um atalho para o executável, e no pacote compatível com o SAC o executável é o do próprio Electron. Use <b>{mod}+K → Criar atalho no menu Iniciar</b> e fixe a partir dele.'],
        ] : [
          ['Diz que o app está danificado e não abre', 'É o Gatekeeper: o app não é assinado. Clique nele com o <b>botão direito → Abrir</b> uma vez, e confirme. Depois disso abre normal.'],
          ['O painel abre mas não acha o <code>claude</code> ou o <code>git</code>', 'Acontece quando o app é aberto pelo Finder, que não carrega o PATH do seu shell. O app tenta corrigir sozinho no arranque; se ainda faltar, confira se o comando funciona num Terminal comum.'],
          ['As barras de uso mostram —', 'A credencial do Claude fica no <b>Chaveiro</b> aqui, e o app precisa de autorização para lê-la. Se você recusou a caixa que apareceu, o medidor fica sem número; o resto do app não muda.'],
        ]),
      ]),
      p('O servidor que recebe os avisos do Claude Code escuta em <code>127.0.0.1:{portaEventos}</code>, '
        + 'só nesta máquina. Com o app fechado, os hooks falham em silêncio e não atrapalham suas sessões.'),
    ],
  },
];

const SECOES = TODAS_SECOES.filter(
  (s) => !s.soEm || s.soEm === (window.OrqShell.EH_MAC ? 'darwin' : 'win32'),
);

// ------------------------------------------------------------ renderizacao

function preencher(texto) {
  return String(texto).replace(/\{(\w+)\}/g, (_, chave) =>
    (constantes[chave] !== undefined ? constantes[chave] : `{${chave}}`));
}

function montarBloco(b) {
  if (b.tipo === 'p') {
    const el = document.createElement('p');
    el.innerHTML = preencher(b.texto);
    return el;
  }
  if (b.tipo === 'aviso') {
    const el = document.createElement('p');
    el.className = 'ajuda-aviso';
    el.innerHTML = preencher(b.texto);
    return el;
  }
  if (b.tipo === 'lista' || b.tipo === 'passos') {
    const el = document.createElement(b.tipo === 'passos' ? 'ol' : 'ul');
    el.className = b.tipo === 'passos' ? 'ajuda-passos' : 'ajuda-lista';
    for (const item of b.itens) {
      const li = document.createElement('li');
      li.innerHTML = preencher(item);
      el.append(li);
    }
    return el;
  }
  if (b.tipo === 'teclas') {
    const el = document.createElement('div');
    el.className = 'ajuda-teclas';
    for (const [k, texto] of b.pares) {
      const linha = document.createElement('div');
      linha.className = 'ajuda-tecla';
      const caixa = document.createElement('span');
      caixa.className = 'ajuda-tecla-caixa mono';
      // Passa pelo `preencher` como o resto: a propria TECLA e uma constante do
      // codigo agora ({mod} vira Ctrl ou ⌘), e nao um texto digitado aqui.
      caixa.textContent = preencher(k);
      const desc = document.createElement('span');
      desc.innerHTML = preencher(texto);
      linha.append(caixa, desc);
      el.append(linha);
    }
    return el;
  }
  if (b.tipo === 'tabela') {
    const el = document.createElement('table');
    el.className = 'ajuda-tabela';
    const thead = document.createElement('thead');
    const tr = document.createElement('tr');
    for (const c of b.cabecalho) {
      const th = document.createElement('th');
      th.textContent = c;
      tr.append(th);
    }
    thead.append(tr);
    const tbody = document.createElement('tbody');
    for (const linha of b.linhas) {
      const l = document.createElement('tr');
      for (const celula of linha) {
        const td = document.createElement('td');
        td.innerHTML = preencher(celula);
        l.append(td);
      }
      tbody.append(l);
    }
    el.append(thead, tbody);
    return el;
  }
  return document.createElement('span');
}

function desenharAjuda() {
  // O indice sai das MESMAS secoes que o corpo: nao ha como um ficar sem o outro.
  elAjudaIndice.replaceChildren(...SECOES.map((s) => {
    const li = document.createElement('li');
    const a = document.createElement('button');
    a.textContent = s.titulo;
    a.dataset.para = s.id;
    a.addEventListener('click', () => {
      document.getElementById(`ajuda-sec-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      marcarAtivo(s.id);
    });
    li.append(a);
    return li;
  }));

  elAjudaCorpo.replaceChildren(...SECOES.map((s) => {
    const sec = document.createElement('section');
    sec.id = `ajuda-sec-${s.id}`;
    sec.className = 'ajuda-secao';
    const h = document.createElement('h3');
    h.textContent = s.titulo;
    sec.append(h, ...s.blocos.map(montarBloco));
    return sec;
  }));
}

function marcarAtivo(id) {
  for (const b of elAjudaIndice.querySelectorAll('button')) {
    b.classList.toggle('ativo', b.dataset.para === id);
  }
}

async function abrirAjuda(secao) {
  try {
    const c = await window.orq.constantes();
    constantes = { ...constantes, ...c };
  } catch { /* usa os padroes */ }
  constantes.tetoFila = window.OrqFila?.TETO_RODANDO ?? 4;
  // O piso da inbox mora no renderer (e o `focus` da janela que o usa), entao
  // vem do modulo dela, como o teto da fila.
  constantes.segundosInbox = Math.round((window.OrqInbox?.MS_PISO ?? 60000) / 1000);

  desenharAjuda();
  elAjuda.hidden = false;
  elAjudaCorpo.scrollTop = 0;
  marcarAtivo(secao || SECOES[0].id);
  if (secao) document.getElementById(`ajuda-sec-${secao}`)?.scrollIntoView({ block: 'start' });
}

function fecharAjuda() {
  elAjuda.hidden = true;
}

btnAjuda?.addEventListener('click', () => abrirAjuda());
btnAjudaFechar?.addEventListener('click', fecharAjuda);

// Esc e clique-fora vem do registro unico (casca.js), que fecha so o overlay
// do topo -- com a paleta aberta por cima da ajuda, um Esc nao pode fechar as
// duas de uma vez.
window.OrqOverlays?.registrar(elAjuda, fecharAjuda);

// F1 no Windows; ⌘+/ no Mac, onde a fileira F e tecla de MIDIA por padrao e o
// F1 mexe no brilho da tela em vez de abrir a ajuda.
//
// Em CAPTURA com stopPropagation, no molde do Ctrl+B: o xterm escuta no proprio
// textarea, que e mais fundo que a window, e em fase de bolha a tecla chegaria
// ao PTY ALEM de abrir a ajuda.
window.addEventListener('keydown', (ev) => {
  const ehAtalho = ev.key === 'F1'
    || (window.OrqShell.EH_MAC && ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.key === '/');
  if (!ehAtalho) return;
  ev.preventDefault();
  ev.stopPropagation();
  if (elAjuda.hidden) abrirAjuda(); else fecharAjuda();
}, true);

// Quem chega numa grade vazia precisa saber por onde comecar.
document.getElementById('vazio-ajuda')?.addEventListener('click', (ev) => {
  ev.preventDefault();
  abrirAjuda('comecar');
});

// `SECOES` e a lista JA FILTRADA por plataforma -- e o que o indice, o corpo e o
// teste consomem, e por isso a contagem dos tres bate nos dois sistemas.
// `TODAS_SECOES` sai junto so para o teste poder conferir a secao que nao
// aparece na plataforma onde ele esta rodando.
window.OrqAjuda = {
  abrir: abrirAjuda, fechar: fecharAjuda, SECOES, TODAS_SECOES, constantes: () => constantes,
};
