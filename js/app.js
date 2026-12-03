// Interface partilhada: cabeçalho/menu e caixa do orçamento

const MENU_PLANO = [
    ['painel', 'Visão geral'],
    ['planeamento', 'Planeamento'],
    ['tipos-artigo', 'Tipos de Artigo'],
    ['artigos', 'Artigos'],
    ['orcamentos', 'Orçamentos'],
    ['estatisticas', 'Estatísticas']
];

function montarCabecalhoAntigo(paginaAtual, nomeUtilizador) {
    const el = document.getElementById('cabecalho');
    el.innerHTML = `
        <div class="cabecalho-topo">
            <a class="marca" href="inicio.html">iShopping</a>
            <label class="seletor-plano-wrap" for="seletorPlano">
                <span>Plano</span>
                <select id="seletorPlano" aria-label="Escolher plano">
                    <option value="">A carregar planos...</option>
                </select>
            </label>
            <a class="perfil-link" href="conta.html" aria-label="Definições da conta" title="Definições da conta">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <circle cx="12" cy="8" r="3.5"></circle>
                    <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5"></path>
                </svg>
            </a>
            <button id="btnSair" class="btn btn-secundario">Sair</button>
        </div>
        <button id="btnMenu" class="menu-toggle" type="button"
                aria-expanded="false" aria-controls="menuPrincipal">
            <span aria-hidden="true">☰</span> Menu
        </button>
        <nav id="menuPrincipal" class="menu" hidden>
            <div class="menu-grupo">
                <span class="menu-titulo">Plano ativo</span>
                ${MENU_PLANO.map(([ficheiro, texto]) =>
                    `<a href="${ficheiro}.html" class="${ficheiro === paginaAtual ? 'ativo' : ''}">${texto}</a>`
                ).join('')}
            </div>
        </nav>`;

    const btnMenu = document.getElementById('btnMenu');
    const menu = document.getElementById('menuPrincipal');
    btnMenu.addEventListener('click', () => {
        const abrir = btnMenu.getAttribute('aria-expanded') !== 'true';
        btnMenu.setAttribute('aria-expanded', String(abrir));
        menu.hidden = !abrir;
    });

    document.getElementById('seletorPlano').addEventListener('change', async (evento) => {
        const resposta = await pedirApi('../php/api/planos.php', {
            acao: 'selecionar',
            idPlano: Number(evento.target.value)
        });
        if (!resposta.ok) {
            toast(resposta.erro, 'erro');
            return;
        }
        window.location.reload();
    });

    document.getElementById('btnSair').addEventListener('click', async () => {
        await pedirApi('../php/api/logout.php');
        window.location.href = 'login.html';
    });
}

async function inicializarNavegacaoPlanoAntiga() {
    const resposta = await pedirApi('../php/api/planos.php', { acao: 'listar' });
    const seletor = document.getElementById('seletorPlano');
    if (!resposta.ok) {
        seletor.innerHTML = '<option value="">Planos indisponíveis</option>';
        return;
    }

    if (!resposta.dados.length) {
        seletor.innerHTML = '<option value="">Sem planos</option>';
        return;
    }

    seletor.innerHTML = resposta.dados.map((plano) =>
        `<option value="${Number(plano.Id)}">${esc(plano.Nome)}${Number(plano.Partilhado) ? ' · Familiar' : ' · Solitário'}</option>`
    ).join('');
    seletor.value = String(resposta.idSelecionado);
}

async function inicializarNavegacaoPlano() {
    const resposta = await pedirApi('../php/api/planos.php', { acao: 'listar' });
    if (!resposta.ok) {
        toast(resposta.erro || 'Não foi possível carregar os planos.', 'erro');
        return false;
    }
    if (!resposta.dados.length || !resposta.idSelecionado) {
        window.location.href = 'inicio.html';
        return false;
    }
    const plano = resposta.dados.find((p) => Number(p.Id) === Number(resposta.idSelecionado));
    const contexto = document.getElementById('planoAtivo');
    if (contexto && plano) contexto.textContent = plano.Nome;
    const contextoMenu = document.getElementById('planoAtivoMenu');
    if (contextoMenu && plano) contextoMenu.textContent = `– ${plano.Nome}`;
    return true;
}

function montarCabecalho(
    paginaAtual,
    nomeUtilizador,
    comMenu = true,
    tipoConta = 'utilizador',
    nomePlano = ''
) {
    const el = document.getElementById('cabecalho');
    const eAdmin = tipoConta === 'admin';
    if (eAdmin) document.body.classList.add('pagina-admin');
    const linksPlano = MENU_PLANO.map(([ficheiro, texto]) =>
        `<a href="${ficheiro}.html" class="${ficheiro === paginaAtual ? 'ativo' : ''}">${texto}</a>`
    ).join('');

    el.innerHTML = `
        <div class="cabecalho-topo">
            <a class="marca" href="${eAdmin ? 'utilizadores.html' : 'inicio.html'}">iShopping</a>
            ${eAdmin
                ? '<span class="etiqueta-admin">Gestão de utilizadores</span>'
                : '<nav class="nav-cabecalho" aria-label="Navegação principal"><a href="inicio.html">Página inicial</a><a href="inicio.html#listaPlanos">Os meus planos</a></nav>'}
            ${comMenu && !eAdmin ? '<button id="btnMenu" class="menu-toggle" type="button" aria-expanded="false" aria-controls="menuLateral" aria-label="Abrir menu"><span aria-hidden="true">☰</span></button>' : ''}
            ${comMenu && !eAdmin ? '<span id="planoAtivo" class="plano-atual"></span>' : ''}
            <span class="utilizador">${esc(nomeUtilizador)}</span>
            ${eAdmin ? '' : `<div class="notificacoes-wrap">
                <button id="btnNotificacoes" class="notificacoes-botao" type="button"
                        aria-label="Notificações" aria-expanded="false" aria-controls="painelNotificacoes">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path>
                        <path d="M10 21h4"></path>
                    </svg>
                    <span id="badgeNotificacoes" class="notificacoes-badge" hidden></span>
                </button>
                <section id="painelNotificacoes" class="notificacoes-painel"
                         aria-label="Notificações" hidden>
                    <h2>Notificações</h2>
                    <div id="conteudoNotificacoes">
                        <p class="meta">A carregar notificações...</p>
                    </div>
                </section>
            </div>`}
            <button id="btnSair" class="btn btn-secundario">Sair</button>
        </div>
        ${comMenu && !eAdmin ? `
            <div id="menuOverlay" class="menu-overlay" hidden></div>
            <nav id="menuLateral" class="menu-lateral" aria-hidden="true">
                <div class="menu-lateral-topo">
                    <strong>iShopping</strong>
                    <button id="btnFecharMenu" type="button" aria-label="Fechar menu">×</button>
                </div>
                <p class="menu-titulo">${eAdmin ? 'Administração' : 'Plano ativo'}</p>
                ${eAdmin ? '' : `<p id="planoAtivoMenu" class="menu-plano-ativo">${nomePlano ? `– ${esc(nomePlano)}` : ''}</p>`}
                <a class="link-trocar-plano" href="inicio.html">‹ Escolher outro plano</a>
                ${linksPlano}
            </nav>` : ''}`;

    // O backdrop-filter do cabeçalho cria um containing block para elementos
    // fixed. Coloca o overlay e o menu diretamente no body para cobrirem a página toda.
    if (comMenu) {
        document.body.append(
            document.getElementById('menuOverlay'),
            document.getElementById('menuLateral')
        );
    }

    document.getElementById('btnSair').addEventListener('click', async () => {
        await pedirApi('../php/api/logout.php');
        window.location.href = 'login.html';
    });

    const btnNotificacoes = document.getElementById('btnNotificacoes');
    if (btnNotificacoes) {
    const painelNotificacoes = document.getElementById('painelNotificacoes');
    btnNotificacoes.addEventListener('click', async () => {
        const abrir = painelNotificacoes.hidden;
        painelNotificacoes.hidden = !abrir;
        btnNotificacoes.setAttribute('aria-expanded', String(abrir));
        if (abrir) await window.atualizarNotificacoesCabecalho();
    });

    document.addEventListener('click', (evento) => {
        if (evento.target.closest('.notificacoes-wrap')) return;
        painelNotificacoes.hidden = true;
        btnNotificacoes.setAttribute('aria-expanded', 'false');
    });

    painelNotificacoes.addEventListener('click', (evento) => {
        const link = evento.target.closest('a.notificacao-item');
        if (!link || !window.location.pathname.endsWith('/inicio.html')) return;
        evento.preventDefault();
        painelNotificacoes.hidden = true;
        btnNotificacoes.setAttribute('aria-expanded', 'false');
        if (typeof window.abrirConvitePendente === 'function') {
            window.abrirConvitePendente(Number(link.dataset.convite));
        }
    });

    window.atualizarNotificacoesCabecalho = async () => {
        const conteudo = document.getElementById('conteudoNotificacoes');
        const badge = document.getElementById('badgeNotificacoes');
        const resposta = await pedirApi('../php/api/planos.php', { acao: 'listar' });
        if (!resposta.ok) {
            badge.hidden = true;
            conteudo.innerHTML = `<p class="meta">${esc(resposta.erro || 'Não foi possível carregar as notificações.')}</p>`;
            return;
        }

        const convites = resposta.convites || [];
        badge.hidden = convites.length === 0;
        badge.textContent = convites.length > 9 ? '9+' : String(convites.length);
        btnNotificacoes.setAttribute(
            'aria-label',
            convites.length ? `Notificações: ${convites.length} convite(s) pendente(s)` : 'Notificações'
        );

        conteudo.innerHTML = convites.length
            ? `<ul class="notificacoes-lista">${convites.map((convite) => `
                <li>
                    <a class="notificacao-item" href="inicio.html?notificacoes=1&amp;convite=${Number(convite.IdConvite)}"
                       data-convite="${Number(convite.IdConvite)}">
                        <span class="notificacao-simbolo" aria-hidden="true">✦</span>
                        <span class="notificacao-texto">
                            <strong>${esc(convite.NomePlano)}</strong>
                            <small>Criado por ${esc(convite.CriadoPor || 'um membro da família')}</small>
                            ${convite.ConvidadoPor && convite.ConvidadoPor !== convite.CriadoPor
                                ? `<small>Convite enviado por ${esc(convite.ConvidadoPor)}</small>`
                                : ''}
                        </span>
                        <span class="notificacao-abrir">Ver</span>
                    </a>
                </li>`).join('')}</ul>`
            : '<p class="meta notificacoes-vazias">Não tens notificações pendentes.</p>';
    };

    window.atualizarNotificacoesCabecalho();

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            painelNotificacoes.hidden = true;
            btnNotificacoes.setAttribute('aria-expanded', 'false');
        }
    });
    }

    if (!comMenu) return;
    const menu = document.getElementById('menuLateral');
    const overlay = document.getElementById('menuOverlay');
    const fechar = () => {
        menu.classList.remove('aberto');
        menu.setAttribute('aria-hidden', 'true');
        overlay.hidden = true;
        document.body.classList.remove('menu-aberto');
        document.getElementById('btnMenu').setAttribute('aria-expanded', 'false');
    };
    const abrir = () => {
        overlay.hidden = false;
        menu.classList.add('aberto');
        menu.setAttribute('aria-hidden', 'false');
        document.body.classList.add('menu-aberto');
        document.getElementById('btnMenu').setAttribute('aria-expanded', 'true');
    };
    document.getElementById('btnMenu').addEventListener('click', abrir);
    document.getElementById('btnFecharMenu').addEventListener('click', fechar);
    overlay.addEventListener('click', fechar);
    menu.addEventListener('click', (evento) => {
        if (evento.target.closest('a')) fechar();
    });
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') fechar();
    });
}

function mostrarOrcamento(elemento, o) {
    const mes = `${NOMES_MESES[o.mes - 1]} ${o.ano}`;

    if (o.orcamento === null) {
        elemento.className = 'orcamento sem-orcamento';
        elemento.innerHTML = `<div class="orcamento-sem">
            <div class="orcamento-sem-titulo">⌝ Sem orçamento</div>
            <div class="orcamento-sem-texto">Não existe orçamento definido para ${esc(mes)}.</div>
            <a class="btn btn-secundario" href="orcamentos.html">Criar orçamento</a>
        </div>`;
        return;
    }

    const excedido = o.disponivel < 0;
    elemento.className = 'orcamento' + (excedido ? ' excedido' : '');
    elemento.innerHTML = `
        ${excedido ? `<div class="alerta-grande" role="alert">
            ⚠ ORÇAMENTO ULTRAPASSADO em ${moeda(Math.abs(o.disponivel))}!</div>` : ''}
        <div><div class="meta">Orçamento de ${esc(mes)}</div><div class="valor">${moeda(o.orcamento)}</div></div>
        <div><div class="meta">Gasto</div><div class="valor">${moeda(o.gasto)}</div></div>
        <div><div class="meta">Disponível</div><div class="valor">${moeda(o.disponivel)}</div></div>`;
}

// Rodapé em colunas, igual em todas as páginas da app
(function () {
    function criarRodape() {
        if (document.querySelector('.rodape') || document.querySelector('.pagina-login')) return;
        if (document.body.classList.contains('pagina-admin')) return;

        const paginaAtual = window.location.pathname.split('/').pop();
        const paginasGerais = ['inicio.html', 'opcoes.html', 'conta.html'];
        const estaNoPlano = !paginasGerais.includes(paginaAtual);
        const listaLinks = (links) => links
            .filter(([url]) => url !== 'utilizadores.html')
            .map(([url, texto]) => `<li><a href="${url}">${texto}</a></li>`)
            .join('');
        const linksGerais = [
            ['inicio.html', 'Página inicial'],
            ['inicio.html#listaPlanos', 'Os meus planos'],
            ['opcoes.html', 'Gerir planos'],
            ['conta.html', 'Definições da conta']
        ];
        const linksPlano = [
            ...MENU_PLANO.map(([pagina, texto]) => [`${pagina}.html`, texto]),
            ['utilizadores.html', 'Gestão de utilizadores']
        ];

        const rodape = document.createElement('footer');
        rodape.className = 'rodape';
        rodape.innerHTML = `
            <div class="rodape-colunas${estaNoPlano ? '' : ' rodape-colunas-geral'}">
                <div>
                    <h4>iShopping</h4>
                    <p>Organiza os planos, prepara listas de compras e acompanha o orçamento e as despesas.</p>
                </div>
                <div>
                    <h4>Navegação</h4>
                    <ul>${listaLinks(linksGerais)}</ul>
                </div>
                ${estaNoPlano ? `<div>
                    <h4>Neste plano</h4>
                    <ul>${listaLinks(linksPlano)}</ul>
                </div>` : ''}
                <div>
                    <h4>Projeto</h4>
                    <p>Laboratório de Desenvolvimento II<br>ISTEC · 2026/2027</p>
                </div>
            </div>
            <div class="rodape-fim">
                <span>© 2026 iShopping</span>
                <span>Projeto académico · Protótipo para validar o conceito</span>
            </div>`;
        document.body.appendChild(rodape);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', criarRodape);
    else criarRodape();
})();

// Ícone de utilizador (leva às Opções) e menu lateral sem a entrada "Opções"
(function () {
    const ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';

    function ajustar() {
        if (document.body.classList.contains('pagina-admin')) return;
        const nome = document.querySelector('.cabecalho-topo .utilizador');
        const existente = document.querySelector('.cabecalho-topo .perfil-link');
        if (existente) {
            existente.href = 'conta.html';
            existente.title = 'Definições da conta';
            existente.setAttribute('aria-label', 'Definições da conta');
            if (nome) nome.remove();
        } else if (nome) {
            const a = document.createElement('a');
            a.className = 'perfil-link';
            a.href = 'conta.html';
            a.title = 'Definições da conta';
            a.setAttribute('aria-label', 'Definições da conta');
            a.innerHTML = ICONE;
                nome.replaceWith(a);
        }
    }

    ajustar();
    // O cabeçalho e o menu são criados depois de a página carregar: voltar a ajustar quando mudarem
    new MutationObserver(ajustar).observe(document.body, { childList: true, subtree: true });
})();
