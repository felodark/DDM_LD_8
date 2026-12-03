async function carregarOrcamento() {
    const r = await pedirApi('../php/api/orcamentos.php', { acao: 'atual' });
    if (r.ok) mostrarOrcamento($('#caixaOrcamento'), r);
}

async function carregarPlano() {
    const r = await pedirApi('../php/api/planos.php', { acao: 'dados' });
    const caixa = $('#resumoPlano');
    if (!r.ok) {
        caixa.innerHTML = `<p class="mensagem-erro">${esc(r.erro)}</p>`;
        return;
    }

    if (!r.plano) {
        caixa.innerHTML = `
            <div>
                <h3>Ainda não tens um plano</h3>
                <p class="meta">Cria um plano solitário ou familiar para começar a organizar as tuas compras.</p>
            </div>
            <a class="btn btn-principal" href="opcoes.html">Criar plano</a>`;
        return;
    }

    const partilhado = Number(r.plano.Partilhado) === 1;
    const nomesMembros = (r.membros || []).map((u) => esc(u.Nome)).join(', ');
    caixa.innerHTML = `
        <div class="dashboard-plano-identidade">
            <span class="dashboard-icone" aria-hidden="true">${partilhado ? '↗' : '◉'}</span>
            <div>
                <div class="dashboard-plano-titulo">
                    <h3>${esc(r.plano.Nome)}</h3>
                    <span class="badge ${partilhado ? 'badge-ok' : 'badge-cinza'}">
                        ${partilhado ? 'Familiar' : 'Solitário'}
                    </span>
                </div>
                <p class="meta">${partilhado
                    ? `Partilhado com ${nomesMembros || 'os membros do plano'}`
                    : 'Este plano é só teu.'}</p>
            </div>
        </div>
        <p class="meta">A entrada de novos membros é feita por convite e requer aceitação.</p>`;
}

async function carregarAbertas() {
    const r = await pedirApi('../php/api/compras.php', { acao: 'listar', estado: 'abertas' });
    if (!r.ok) return toast(r.erro, 'erro');

    $('#listaAbertas').innerHTML = r.dados.length
        ? r.dados.map((c) => `
            <div class="cartao">
                <h3>${esc(c.Nome)}</h3>
                <p class="meta">Criada por ${esc(c.CriadoPor)} em ${dataHora(c.DataCriacao)}</p>
                <p class="meta">${c.TotalItens} artigo(s) · gasto até agora ${moeda(c.Gasto)}</p>
                <div class="cartao-acoes">
                    <a class="btn btn-principal" href="modo-compra.html?id=${c.Id}">Modo Compra</a>
                    <a class="btn btn-secundario" href="compra-edicao.html?id=${c.Id}">Editar lista</a>
                </div>
            </div>`).join('')
        : '<p class="vazio">Não há compras em aberto. Crie uma em "Planear compras".</p>';
}

(async () => {
    if (!await iniciarPagina('principal')) return;
    carregarPlano();
    carregarOrcamento();
    carregarAbertas();
})();
