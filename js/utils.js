const $ = (seletor, raiz = document) => raiz.querySelector(seletor);

const NOMES_MESES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

// Escapa texto antes de o inserir em HTML (evita injeção de HTML/JS)
function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function moeda(valor) {
    return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(Number(valor) || 0);
}

function numero(valor) {
    return new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 }).format(Number(valor) || 0);
}

function dataHora(texto) {
    if (!texto) return '—';
    const data = new Date(String(texto).replace(' ', 'T'));
    return isNaN(data) ? texto : data.toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });
}

function parametroUrl(nome) {
    return new URLSearchParams(window.location.search).get(nome);
}

function toast(texto, tipo = 'ok') {
    const t = document.createElement('div');
    t.className = 'toast ' + tipo;
    t.textContent = texto;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('visivel'));
    setTimeout(() => {
        t.classList.remove('visivel');
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

function mostrarErroDlg(dlg, texto) {
    const erro = dlg.querySelector('.erro-dlg') || document.createElement('div');
    erro.className = 'erro-dlg';
    erro.textContent = texto;
    if (!dlg.querySelector('.erro-dlg')) dlg.prepend(erro);
}

function limparErroDlg(dlg) {
    const erro = dlg.querySelector('.erro-dlg');
    if (erro) erro.remove();
}

function preencherSelect(select, lista, campoValor, campoTexto, textoVazio = null) {
    select.innerHTML = (textoVazio ? `<option value="">${textoVazio}</option>` : '') +
        lista.map((item) => `<option value="${item[campoValor]}">${item[campoTexto]}</option>`).join('');
}

function ligarTipoArtigo(selTipo, selArtigo, tipos, artigos) {
    preencherSelect(selTipo, tipos, 'Id', 'NomeParaSelect', 'Escolha o tipo...');

    selTipo.addEventListener('change', () => {
        const idTipo = Number(selTipo.value);
        if (!idTipo) {
            preencherSelect(selArtigo, [], 'Id', 'Nome', 'Escolha o artigo...');
            return;
        }
        const filtrados = artigos.filter((a) => Number(a.IdTipoArtigo) === idTipo);
        preencherSelect(selArtigo, filtrados, 'Id', 'Nome', 'Escolha o artigo...');
    });

    if (selTipo.value) selTipo.dispatchEvent(new Event('change'));
}

// Pedido genérico à API (POST JSON)
async function pedirApi(url, dados) {
    const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados),
        credentials: 'same-origin'
    });
    const json = await resp.json();
    if (!resp.ok) return { ok: false, erro: json.erro || 'Erro no servidor.' };
    return json;
}

// Inicialização comum a páginas dentro de um plano
async function iniciarPagina(paginaAtual, comMenu = true) {
    const r = await pedirApi('../php/api/sessao.php');
    if (!r.ok) {
        window.location.href = 'login.html';
        return false;
    }
    const nome = r.nome || r.utilizador || 'Utilizador';

    // A conta administrativa tem uma área própria e não deve tentar abrir
    // páginas de planos, que pertencem exclusivamente aos utilizadores normais.
    if (r.tipoConta === 'admin') {
        montarCabecalho(paginaAtual, nome, false, 'admin');
        if (paginaAtual !== 'utilizadores' && paginaAtual !== 'admin') {
            window.location.replace('utilizadores.html');
            return false;
        }
        return r;
    }

    if (!comMenu) {
        montarCabecalho(paginaAtual, nome, false, r.tipoConta || 'utilizador');
        return r;
    }

    const rPlano = await pedirApi('../php/api/planos.php', { acao: 'listar' });
    if (!rPlano.ok || !rPlano.idSelecionado) {
        if (!rPlano.ok) toast(rPlano.erro, 'erro');
        window.location.href = 'inicio.html';
        return false;
    }

    const plano = rPlano.dados.find((p) => Number(p.Id) === Number(rPlano.idSelecionado));
    montarCabecalho(
        paginaAtual,
        nome,
        true,
        r.tipoConta || 'utilizador',
        plano ? plano.Nome : ''
    );
    return r;
}

// Inicialização para páginas sem plano (login, registo, inicio, opcoes, conta)
async function iniciarPaginaSemPlano(paginaAtual) {
    const r = await pedirApi('../php/api/sessao.php');
    if (!r.ok) {
        window.location.href = 'login.html';
        return false;
    }
    const nome = r.nome || r.utilizador || 'Utilizador';

    // Impede que a conta administrativa visualize o conteúdo normal da app.
    if (r.tipoConta === 'admin') {
        window.location.replace('utilizadores.html');
        return false;
    }

    montarCabecalho(paginaAtual, nome, false, r.tipoConta || 'utilizador');
    return r;
}
