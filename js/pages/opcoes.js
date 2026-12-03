const API_PLANOS = '../php/api/planos.php';
const formPlano = document.getElementById('formPlano');
const campoMembro = document.getElementById('campoMembro');
const pesquisaMembro = document.getElementById('pesquisaMembro');
const resultadosMembros = document.getElementById('resultadosMembros');
const membroEscolhido = document.getElementById('membroEscolhido');
let utilizadoresDisponiveis = [];
let membroSelecionadoId = null;
const erroPlano = document.getElementById('erroPlano');
const btnCriarPlano = document.getElementById('btnCriarPlano');

function mostrarTipoPlano() {
    const tipo = formPlano.querySelector('input[name="tipoPlano"]:checked').value;
    campoMembro.hidden = tipo !== 'familiar';
}

function desenharResultadosMembros() {
    if (membroSelecionadoId !== null) {
        resultadosMembros.hidden = true;
        membroEscolhido.hidden = false;
        return;
    }

    membroEscolhido.hidden = true;
    resultadosMembros.hidden = false;
    const termo = pesquisaMembro.value.trim().toLocaleLowerCase('pt-PT');
    if (!termo) {
        resultadosMembros.innerHTML = '<p class="meta">Escreve um nome ou username para pesquisar.</p>';
        return;
    }

    const encontrados = utilizadoresDisponiveis.filter((u) =>
        `${u.Nome} ${u.Username}`.toLocaleLowerCase('pt-PT').includes(termo)
    );
    resultadosMembros.innerHTML = encontrados.length
        ? encontrados.map((u) => `
            <button type="button" class="resultado-membro" role="option" aria-selected="false"
                    data-membro="${Number(u.Id)}">
                <strong>${esc(u.Nome)}</strong><span>@${esc(u.Username)}</span>
            </button>
        `).join('')
        : '<p class="meta">Não encontrámos utilizadores com essa pesquisa.</p>';
}

function mostrarDadosPlano(dados) {
    const atual = document.getElementById('planoAtual');
    atual.innerHTML = dados.plano
        ? `<p><strong>${esc(dados.plano.Nome)}</strong>
            <span class="badge ${Number(dados.plano.Partilhado) === 1 ? 'badge-ok' : 'badge-cinza'}">
                ${Number(dados.plano.Partilhado) === 1 ? 'Familiar' : 'Solitário'}
            </span></p>
            ${Number(dados.plano.PodeApagar) === 1
                ? `<p class="meta">És o criador deste plano.</p>
                   <button type="button" class="btn btn-perigo" id="btnApagarPlano"
                           data-id-plano="${Number(dados.plano.Id)}">Apagar este plano</button>`
                : '<p class="meta">Só o criador do plano o pode apagar.</p>'}`
        : '<p>Ainda não tens um plano associado. Cria um nesta página.</p>';

    utilizadoresDisponiveis = dados.utilizadores;
    desenharResultadosMembros();
}

document.getElementById('planoAtual').addEventListener('click', async (evento) => {
    const botao = evento.target.closest('#btnApagarPlano');
    if (!botao) return;

    if (!confirm('Apagar este plano para todos os membros? O plano deixa de aparecer, mas os dados históricos serão preservados.')) {
        return;
    }

    botao.disabled = true;
    botao.textContent = 'A apagar...';
    const resposta = await pedirApi(API_PLANOS, {
        acao: 'eliminar',
        idPlano: Number(botao.dataset.idPlano)
    });
    if (!resposta.ok) {
        toast(resposta.erro || 'Não foi possível apagar o plano.', 'erro');
        botao.disabled = false;
        botao.textContent = 'Apagar este plano';
        return;
    }

    toast('Plano apagado. Os dados históricos foram preservados.');
    await carregarOpcoes();
});

async function carregarOpcoes() {
    const resposta = await pedirApi(API_PLANOS, { acao: 'dados' });
    if (!resposta.ok) {
        toast(resposta.erro, 'erro');
        return;
    }
    mostrarDadosPlano(resposta);
}

formPlano.querySelectorAll('input[name="tipoPlano"]').forEach((radio) => {
    radio.addEventListener('change', mostrarTipoPlano);
});

pesquisaMembro.addEventListener('input', desenharResultadosMembros);

resultadosMembros.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-membro]');
    if (!botao) return;
    membroSelecionadoId = Number(botao.dataset.membro);
    const utilizador = utilizadoresDisponiveis.find((u) => Number(u.Id) === membroSelecionadoId);
    if (!utilizador) return;
    pesquisaMembro.value = `${utilizador.Nome} (@${utilizador.Username})`;
    pesquisaMembro.disabled = true;
    membroEscolhido.innerHTML = `<span>Selecionado: <strong>${esc(utilizador.Nome)}</strong> (@${esc(utilizador.Username)})</span>
        <button type="button" class="btn btn-secundario" id="alterarMembro">Alterar</button>`;
    desenharResultadosMembros();
    document.getElementById('alterarMembro').addEventListener('click', () => {
        membroSelecionadoId = null;
        pesquisaMembro.value = '';
        pesquisaMembro.disabled = false;
        desenharResultadosMembros();
        pesquisaMembro.focus();
    });
});

formPlano.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    erroPlano.hidden = true;

    const tipo = formPlano.querySelector('input[name="tipoPlano"]:checked').value;
    const payload = {
        acao: 'criar',
        nome: document.getElementById('nomePlano').value.trim(),
        tipo,
        idMembro: tipo === 'familiar' ? membroSelecionadoId : null
    };

    if (!payload.nome) {
        erroPlano.textContent = 'Indica um nome para o plano.';
        erroPlano.hidden = false;
        return;
    }
    if (tipo === 'familiar' && !payload.idMembro) {
        erroPlano.textContent = 'Pesquisa e seleciona o utilizador que vai partilhar o plano.';
        erroPlano.hidden = false;
        return;
    }

    btnCriarPlano.disabled = true;
    btnCriarPlano.textContent = 'A criar...';
    const resposta = await pedirApi(API_PLANOS, payload);
    btnCriarPlano.disabled = false;
    btnCriarPlano.textContent = 'Criar plano';

    if (!resposta.ok) {
        erroPlano.textContent = resposta.erro || 'Não foi possível criar o plano.';
        erroPlano.hidden = false;
        return;
    }

    formPlano.reset();
    membroSelecionadoId = null;
    pesquisaMembro.value = '';
    pesquisaMembro.disabled = false;
    membroEscolhido.hidden = true;
    desenharResultadosMembros();
    mostrarTipoPlano();
    toast(resposta.conviteEnviado
        ? 'Plano criado. Foi enviado um convite para o utilizador escolhido.'
        : 'Plano criado com sucesso.');
    await carregarOpcoes();
});

(async () => {
    if (!await iniciarPagina('opcoes', false)) return;
    mostrarTipoPlano();
    await carregarOpcoes();
})();
