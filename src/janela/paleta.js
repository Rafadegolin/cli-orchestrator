'use strict';

// A paleta de comandos (Ctrl+K).
//
// NAO TEM LOGICA PROPRIA: e uma porta para o que ja existe. Todo item chama uma
// funcao que ja estava la e ja tem teste. Se um comando precisar de codigo novo,
// ele nao pertence a paleta -- pertence ao modulo dono do assunto.
//
// Dentro de uma IIFE, como casca.js e aprovacao.js: os scripts da janela dividem
// um escopo global e `npm run teste:ui` reprova nome de topo repetido.

(() => {
  const elPaleta = document.getElementById('paleta');
  const elBusca = document.getElementById('paleta-busca');
  const elLista = document.getElementById('paleta-lista');
  const btnBusca = document.getElementById('btn-busca');

  // A cor da tag por categoria, como no doc 04.
  const COR = {
    ir: 'var(--warn)',
    nova: 'var(--acc)',
    todas: 'var(--acc)',
    tema: 'var(--info)',
    layout: 'var(--info)',
    ajuda: 'var(--info)',
  };

  // Construido a partir de string, e nao com os caracteres literais: marcas
  // combinantes sao invisiveis no editor e se perdem em qualquer edicao futura.
  const ACENTOS = new RegExp('[\u0300-\u036f]', 'g');

  // A tela e acentuada desde a fatia 2. Obrigar a digitar "sessão" para achar
  // "sessão" seria hostil -- e ninguem digita acento numa caixa de busca.
  function achatar(texto) {
    return String(texto || '').normalize('NFD').replace(ACENTOS, '').toLowerCase();
  }

  let selecionado = 0;
  let itensVisiveis = [];

  // Monta a lista TODA VEZ que abre: sessoes e projetos mudam o tempo todo, e
  // uma paleta que mostra a sessao que voce fechou ha um minuto e pior que nao
  // ter paleta.
  function comandos() {
    const lista = [];
    const escuro = window.OrqCasca?.tema() !== 'claro';

    lista.push({
      tag: 'ir',
      rotulo: 'Pular para quem espera há mais tempo',
      dica: 'ctrl+enter',
      correr: () => window.OrqLateral?.pularParaMaisAntigo(),
    });

    for (const c of window.OrqLateral?.ordenadas?.() || []) {
      lista.push({
        tag: 'ir',
        rotulo: `Ir para ${c.feature}`,
        dica: window.OrqLateral.rotuloDe(c),
        correr: () => window.OrqGrade.focarPainel(c.id),
      });
    }

    lista.push({
      tag: 'nova',
      rotulo: 'Nova sessão no último projeto',
      dica: '',
      correr: () => window.OrqProjetos?.abrirUltimo(),
    });

    for (const p of window.OrqProjetos?.lista?.() || []) {
      if (!p.existe) continue;
      lista.push({
        tag: 'nova',
        rotulo: `Nova sessão em ${p.nome}`,
        dica: p.git ? 'worktree' : 'sem git',
        // Pelo dialogo, e nao direto: e nele que se da o nome da sessao
        // desde que o campo saiu da barra (redesign R1).
        correr: () => (window.OrqEscolhaSessao
          ? window.OrqEscolhaSessao.abrir(p.id)
          : window.OrqProjetos.abrirProjeto(p.id)),
      });
    }

    lista.push({
      tag: 'nova',
      rotulo: 'Abrir pasta qualquer…',
      dica: 'painel sem projeto',
      correr: () => window.OrqGrade?.abrirPastaQualquer(),
    });

    for (const p of window.OrqProjetos?.lista?.() || []) {
      lista.push({
        tag: 'projeto',
        rotulo: `Scripts de ${p.nome}…`,
        dica: Object.keys(p.scripts || {}).join(', ') || 'setup, run, arquivar',
        correr: () => window.OrqScriptsProjeto?.abrir(p.id),
      });
      // O icone da lateral passou a abrir sessao; a cor mora no "⋯", no botao
      // direito, em Configuracoes -- e aqui.
      lista.push({
        tag: 'projeto',
        rotulo: `Cor e ícone de ${p.nome}…`,
        dica: 'aparência',
        correr: () => window.OrqCorProjeto?.abrir(p.id),
      });
    }

    // Copiar e colar no painel focado. So chamam OrqCopia, que e a regra deste
    // arquivo: comando de paleta nao tem logica propria. Ficam de fora quando
    // nao ha painel focado -- oferecer o que so sabe falhar e pior que nao
    // oferecer.
    const termFocado = window.OrqCopia?.termFocado?.();
    if (termFocado) {
      if (termFocado.hasSelection()) {
        lista.push({
          tag: 'terminal',
          rotulo: 'Copiar a seleção do painel focado',
          dica: 'ctrl+shift+c',
          correr: () => window.OrqCopia.copiar(termFocado),
        });
      }
      lista.push({
        tag: 'terminal',
        rotulo: 'Colar no painel focado',
        dica: 'ctrl+shift+v',
        correr: () => window.OrqCopia.colar(termFocado),
      });
    }

    const vivas = window.OrqEnviarVarias?.candidatas().length || 0;
    if (vivas > 1) {
      lista.push({
        tag: 'todas',
        rotulo: `Enviar um prompt para várias sessões (${vivas} vivas)`,
        dica: '',
        correr: () => window.OrqEnviarVarias.abrir(),
      });
    }

    lista.push({
      tag: 'nova',
      rotulo: 'Implementação dupla (dois repositórios)',
      dica: 'uma sessão enxergando as duas worktrees',
      correr: () => window.OrqDupla?.abrir(),
    });

    lista.push({
      tag: 'nova',
      rotulo: 'Bloco de notas',
      dica: 'ctrl+shift+n',
      correr: () => window.OrqNotas?.abrir(),
    });

    lista.push({
      tag: 'nova',
      rotulo: 'Minhas issues do Flow',
      dica: 'abrir a próxima tarefa sem ir ao navegador',
      correr: () => window.OrqInbox?.abrir(),
    });

    // Uma entrada por projeto com git: a faxina e sempre DE um repositorio, e
    // nao ha uma lista global de worktrees para limpar de uma vez.
    for (const p of window.OrqProjetos?.lista?.() || []) {
      if (!p.existe || !p.git) continue;
      lista.push({
        tag: 'worktree',
        rotulo: `Limpar worktrees de ${p.nome}`,
        dica: 'espaço em disco',
        correr: () => window.OrqLimpeza?.abrir(p.caminho, p.nome),
      });
    }

    // Buscar do remoto acontece sozinho (ao expandir um projeto, ao voltar para
    // a janela, e de tempos em tempos), mas o caso "sei que acabaram de mesclar
    // e quero ver agora" nao e resolvido por nenhum dos tres: o piso de tempo
    // barra. Este e o unico caminho que dispensa o piso.
    lista.push({
      tag: 'git',
      rotulo: 'Buscar novidades no remoto',
      dica: 'todos os projetos',
      correr: () => window.OrqProjetos?.buscarAgora?.(),
    });

    const dormindo = window.OrqGrade?.dormindos?.().length || 0;
    if (dormindo) {
      lista.push({
        tag: 'todas',
        rotulo: `Retomar todas as sessões salvas (${dormindo})`,
        dica: '',
        correr: () => window.OrqGrade.retomarTodas(),
      });
    }

    lista.push({
      tag: 'tema',
      rotulo: escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro',
      dica: '',
      correr: () => window.OrqCasca.mudar({ tema: escuro ? 'claro' : 'escuro' }),
    });

    lista.push({
      tag: 'app',
      rotulo: 'Configurações',
      dica: `${window.OrqShell.MOD || 'Ctrl'}+,`,
      correr: () => window.OrqConfig?.abrir(),
    });

    lista.push({
      tag: 'tema',
      rotulo: 'Cor de destaque…',
      dica: '',
      correr: () => window.OrqAcento?.abrir(),
    });

    lista.push({
      tag: 'tema',
      rotulo: 'Fonte…',
      dica: 'interface, terminal e tamanho',
      correr: () => window.OrqFontes?.abrir(),
    });

    lista.push({
      tag: 'tema',
      rotulo: window.OrqCasca?.lateral() === 'fechada'
        ? 'Mostrar a barra lateral'
        : 'Ocultar a barra lateral',
      dica: 'ctrl+b',
      correr: () => window.OrqCasca.alternarLateral(),
    });

    lista.push({
      tag: 'tema',
      rotulo: window.OrqCasca?.lateral() === 'compacta'
        ? 'Lateral com o branch embaixo de cada sessão'
        : 'Lateral compacta (uma linha por sessão)',
      dica: 'lateral',
      correr: () => window.OrqCasca.mudar({
        lateral: window.OrqCasca.lateral() === 'compacta' ? 'aberta' : 'compacta',
      }),
    });

    // Com a lateral recolhida, o interruptor de hooks fica fora de alcance -- e
    // sem hooks nao ha bolinha de status nenhuma. A paleta passa a ser o outro
    // caminho para ele.
    lista.push({
      tag: 'app',
      rotulo: 'Ligar ou desligar os hooks de status',
      dica: '',
      correr: () => document.getElementById('btn-hooks')?.click(),
    });

    // O rodape da lateral some com Ctrl+B, e "recolher nao pode esconder o unico
    // caminho para nada" -- a mesma razao pela qual o interruptor de hooks ja
    // esta aqui.
    lista.push({
      tag: 'app',
      rotulo: window.OrqLateral?.avisosLigados()
        ? 'Desligar as notificações do sistema'
        : 'Ligar as notificações do sistema',
      dica: 'sessão esperando',
      correr: () => window.OrqLateral?.alternarAvisos(),
    });

    // A orquestracao de workers (Fase 10.6). Ligar pergunta antes, no dialogo
    // nativo: instala uma skill no ~/.claude.
    lista.push({
      tag: 'app',
      rotulo: window.OrqOrquestrar?.ligada()
        ? 'Desligar a orquestração de workers'
        : 'Ligar a orquestração de workers',
      dica: 'uma sessão cria outras',
      correr: () => window.OrqOrquestrar?.alternar(),
    });

    // A saida dos terminais guardada ao fechar (Fase 10.5). Desligar apaga o que
    // ja estava no disco.
    lista.push({
      tag: 'app',
      rotulo: window.OrqGrade?.telasLigadas()
        ? 'Não guardar mais a saída dos terminais ao fechar'
        : 'Guardar a saída dos terminais ao fechar',
      dica: 'privacidade',
      correr: () => window.OrqGrade?.alternarTelas(),
    });

    // Atualizacao nunca vira dialogo neste app, entao o unico canal era o rodape
    // da lateral -- que some com Ctrl+B. E a checagem so acontecia de tempos em
    // tempos: este e o caminho para "acabou de sair uma release, quero agora".
    lista.push({
      tag: 'app',
      rotulo: 'Verificar se há versão nova',
      dica: 'atualização',
      correr: () => window.OrqLateral?.verificarAtualizacao(),
    });

    for (const l of window.OrqLayouts?.listar() || []) {
      lista.push({
        tag: 'layout',
        rotulo: `Aplicar layout ${l.nome}`,
        dica: `${l.paineis.length} ${l.paineis.length === 1 ? 'painel' : 'painéis'}`,
        correr: () => window.OrqLayouts.aplicar(l.nome),
      });
    }

    lista.push({
      tag: 'layout',
      rotulo: 'Salvar este arranjo como layout',
      dica: '',
      correr: () => {
        const nome = window.prompt('Nome do layout:', '');
        if (nome) window.OrqLayouts.salvarAtual(nome);
      },
    });

    lista.push({
      tag: 'layout',
      rotulo: 'Redefinir o layout personalizado',
      dica: 'todos do mesmo tamanho',
      correr: () => window.OrqPersonalizado?.redefinir(),
    });

    lista.push({
      tag: 'nova',
      rotulo: 'Cadastrar projeto',
      dica: '',
      correr: () => window.OrqModalProjeto?.abrir(),
    });

    // So no Windows: `.lnk` e AppUserModelID nao existem em outro lugar, e
    // `atalho.js` ja recusa. Oferecer um comando que so sabe falhar e pior do
    // que nao oferecer.
    if (window.OrqShell.EH_WIN) lista.push({
      tag: 'app',
      rotulo: 'Criar atalho no menu Iniciar',
      dica: 'para fixar com o icone certo',
      correr: async () => {
        const r = await window.orq.atalhoCriar();
        window.OrqToast?.mostrar(r.erro
          ? `Não deu para criar o atalho: ${r.erro}`
          : 'Atalho criado no menu Iniciar — fixe a partir dali');
      },
    });

    lista.push({
      tag: 'ajuda',
      rotulo: 'Ver tempo por feature',
      dica: '',
      correr: () => window.OrqHistorico?.abrir(),
    });

    lista.push({
      tag: 'ajuda',
      rotulo: 'Ver uso do Claude Code',
      dica: 'sessão de 5h e semana',
      correr: () => window.OrqUso?.abrir(),
    });

    // O medidor pode ser escondido, e ai este item e o unico caminho de volta --
    // o proprio botao que se alternaria some junto.
    lista.push({
      tag: 'tema',
      rotulo: window.OrqCasca?.ui().uso === 'oculto'
        ? 'Mostrar o medidor de uso no topo'
        : 'Ocultar o medidor de uso no topo',
      dica: '',
      correr: () => window.OrqUso?.alternar(),
    });

    lista.push({
      tag: 'ajuda',
      rotulo: 'Abrir Como usar',
      dica: window.OrqShell.EH_MAC ? `${window.OrqShell.MOD}+/` : 'F1',
      correr: () => window.OrqAjuda.abrir(),
    });

    return lista;
  }

  // Redesign R9: os comandos aparecem em GRUPOS, com um cabecalho por grupo.
  // A ordem dentro de cada grupo e a de sempre; a dos grupos, esta.
  const GRUPOS = [
    ['Sessões', ['ir', 'todas']],
    ['Abrir', ['nova', 'projeto', 'terminal']],
    ['Issues', ['flow', 'issue']],
    ['Git e worktrees', ['git', 'worktree']],
    ['Aparência e layout', ['tema', 'layout']],
    ['Aplicativo', ['app']],
    ['Ajuda', ['ajuda']],
  ];
  function grupoDe(tag) {
    const i = GRUPOS.findIndex(([, tags]) => tags.includes(tag));
    return i < 0 ? GRUPOS.length : i;
  }

  function desenhar() {
    const busca = achatar(elBusca.value);
    itensVisiveis = comandos().filter((c) => !busca || achatar(`${c.tag} ${c.rotulo}`).includes(busca))
      .map((c, i) => ({ c, i, g: grupoDe(c.tag) }))
      .sort((a, b) => (a.g - b.g) || (a.i - b.i))
      .map((x) => x.c);
    if (selecionado >= itensVisiveis.length) selecionado = Math.max(0, itensVisiveis.length - 1);

    if (!itensVisiveis.length) {
      const vazio = document.createElement('li');
      vazio.className = 'paleta-vazio';
      vazio.textContent = 'Nada encontrado';
      elLista.replaceChildren(vazio);
      return;
    }

    let grupoAtual = -1;
    elLista.replaceChildren(...itensVisiveis.flatMap((c, i) => {
      const saida = [];
      const g = grupoDe(c.tag);
      if (g !== grupoAtual) {
        grupoAtual = g;
        const cab = document.createElement('li');
        cab.className = 'paleta-grupo';
        cab.setAttribute('aria-hidden', 'true');
        cab.textContent = GRUPOS[g] ? GRUPOS[g][0] : 'Outros';
        saida.push(cab);
      }
      const li = document.createElement('li');
      li.className = 'paleta-item' + (i === selecionado ? ' selecionado' : '');
      li.dataset.indice = String(i);

      const tag = document.createElement('span');
      tag.className = 'paleta-tag mono';
      tag.textContent = c.tag;
      tag.style.color = COR[c.tag] || 'var(--fg3)';

      const rotulo = document.createElement('span');
      rotulo.className = 'paleta-rotulo';
      rotulo.textContent = c.rotulo;

      const dica = document.createElement('span');
      dica.className = 'paleta-dica mono';
      dica.textContent = c.dica || '';

      li.append(tag, rotulo, dica);
      li.addEventListener('click', () => executar(i));
      saida.push(li);
      return saida;
    }));
  }

  function executar(i) {
    const alvo = itensVisiveis[i];
    if (!alvo) return false;
    // Fecha ANTES de correr: varios comandos abrem outro overlay (ajuda, modal)
    // ou mexem no foco, e a paleta ainda aberta por cima atrapalharia os dois.
    fechar();
    try {
      alvo.correr();
    } catch (err) {
      console.error('[paleta] comando falhou:', err);
    }
    return true;
  }

  function abrir() {
    elPaleta.hidden = false;
    elBusca.value = '';
    selecionado = 0;
    desenhar();
    elBusca.focus();
  }

  function fechar() {
    elPaleta.hidden = true;
    // Devolve o teclado para o painel focado, senao a proxima tecla se perde.
    // So na grade: `focarPainel` volta para a vista de sessoes, e fechar a
    // paleta numa pagina (Issues, Historico, Configuracoes) a jogaria fora.
    const id = window.OrqGrade?.focado?.();
    const naGrade = !window.OrqVistas || window.OrqVistas.atual() === 'sessoes';
    if (id && naGrade) window.OrqGrade.focarPainel(id);
  }

  function alternar() {
    if (elPaleta.hidden) abrir();
    else fechar();
  }

  elBusca.addEventListener('input', () => { selecionado = 0; desenhar(); });

  elBusca.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      selecionado = Math.min(selecionado + 1, itensVisiveis.length - 1);
      desenhar();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      selecionado = Math.max(selecionado - 1, 0);
      desenhar();
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      executar(selecionado);
    }
  });

  btnBusca?.addEventListener('click', abrir);

  window.addEventListener('keydown', (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'k') return;
    ev.preventDefault();
    alternar();
  });

  window.OrqOverlays?.registrar(elPaleta, fechar);

  // A paleta so aparece na barra de titulo agora que faz alguma coisa.
  if (btnBusca) btnBusca.hidden = false;

  window.OrqPaleta = { abrir, fechar, alternar, comandos, itens: () => itensVisiveis, executar };
})();
