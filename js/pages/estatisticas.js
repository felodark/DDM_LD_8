const API_ESTAT = '../php/api/estatisticas.php';
const API_SUGESTOES = '../php/api/sugestoes.php';

async function carregarMensal() {
    const r = await pedirApi(API_ESTAT, { acao: 'mensal' });
    if (!r.ok) return toast(r.erro, 'erro');

    $('#corpoMensal').innerHTML = r.dados.length
        ? r.dados.map((m) => `
            <tr>
                <td>${esc(NOMES_MESES[m.Mes - 1])} ${m.Ano}</td>
                <td class="num">${m.Orcamento === null ? 'Sem orçamento' : moeda(m.Orcamento)}</td>
                <td class="num">${moeda(m.Gasto)}</td>
                <td class="num" style="${m.Restante !== null && Number(m.Restante) < 0 ? 'color:#b3261e;font-weight:700' : ''}">
                    ${m.Restante === null ? '—' : moeda(m.Restante)}
                </td>
            </tr>`).join('')
        : '<tr><td colspan="4" class="vazio">Ainda não existem orçamentos.</td></tr>';
}

async function carregarFechadas() {
    const r = await pedirApi(API_ESTAT, { acao: 'compras' });
    if (!r.ok) return toast(r.erro, 'erro');

    // Resumo com as percentagens agregadas do plano (logo no topo do separador)
    const resumo = $('#resumoFechadas');
    if (r.dados.length) {
        let itens = 0;
        let previstos = 0;
        let naoPrevistos = 0;
        r.dados.forEach((c) => {
            itens += Number(c.TotalItens) || 0;
            previstos += Number(c.Previstos) || 0;
            naoPrevistos += Number(c.NaoPrevistos) || 0;
        });
        const pctPrev = itens ? (previstos * 100 / itens) : 0;
        const pctNao = itens ? (naoPrevistos * 100 / itens) : 0;
        resumo.innerHTML = `
            <h3>Resumo das compras fechadas</h3>
            <div class="grelha-estatisticas">
                <div><span class="meta">Compras fechadas</span><strong>${r.dados.length}</strong></div>
                <div><span class="meta">Itens analisados</span><strong>${itens}</strong></div>
                <div><span class="meta">% Previstos</span><strong>${numero(pctPrev)} %</strong></div>
                <div><span class="meta">% Não previstos</span><strong>${numero(pctNao)} %</strong></div>
            </div>`;
    } else {
        resumo.innerHTML = '<h3>Resumo das compras fechadas</h3>'
            + '<p class="meta">Ainda não existem compras fechadas para analisar.</p>';
    }

    $('#corpoFechadas').innerHTML = r.dados.length
        ? r.dados.map((c) => `
            <tr>
                <td>${esc(c.Nome)}</td>
                <td>${dataHora(c.DataFechada)}</td>
                <td class="num">${c.TotalItens}</td>
                <td class="num">${numero(c.PercPrevistos)} %</td>
                <td class="num">${numero(c.PercNaoPrevistos)} %</td>
            </tr>`).join('')
        : '<tr><td colspan="5" class="vazio">Ainda não existem compras fechadas.</td></tr>';
}

// Separadores
document.querySelectorAll('.aba').forEach((aba) => {
    aba.addEventListener('click', () => {
        document.querySelectorAll('.aba').forEach((a) => a.classList.toggle('ativa', a === aba));
        $('#painelEstatisticas').hidden = aba.dataset.painel !== 'painelEstatisticas';
        $('#painelDecisao').hidden = aba.dataset.painel !== 'painelDecisao';
    });
});

$('#btnSugerirOrcamento').addEventListener('click', async () => {
    const r = await pedirApi(API_SUGESTOES, { acao: 'orcamento' });
    if (!r.ok) return toast(r.erro, 'erro');

    const caixa = $('#resultadoOrcamento');
    if (r.sugestao === null) {
        caixa.innerHTML = '<p class="meta">Ainda não existem orçamentos anteriores para basear a sugestão.</p>';
        return;
    }
    caixa.innerHTML = `
        <p>Orçamento sugerido para <strong>${esc(NOMES_MESES[r.mes - 1])} ${r.ano}</strong>:
           <strong style="font-size:1.3rem">${moeda(r.sugestao)}</strong></p>
        <p class="meta">Média dos orçamentos de: ${r.base.map((o) =>
            `${esc(NOMES_MESES[o.Mes - 1])} ${o.Ano} (${moeda(o.Valor)})`).join(', ')}.</p>`;
});

$('#btnSugerirLista').addEventListener('click', async () => {
    const r = await pedirApi(API_SUGESTOES, { acao: 'lista' });
    if (!r.ok) return toast(r.erro, 'erro');

    const caixa = $('#resultadoLista');
    if (r.totalCompras === 0) {
        caixa.innerHTML = `<p class="meta">Estamos na ${r.semana}.ª semana do mês, mas ainda não há compras
            feitas nessa semana em meses anteriores.</p>`;
        return;
    }
    if (!r.dados.length) {
        caixa.innerHTML = `<p class="meta">Nas ${r.totalCompras} compra(s) feitas na ${r.semana}.ª semana de meses
            anteriores não há artigos que se repitam o suficiente para sugerir.</p>`;
        return;
    }

    caixa.innerHTML = `
        <p class="meta">${r.semana}.ª semana do mês · baseado em ${r.totalCompras} compra(s) de meses anteriores.</p>
        <div class="tabela-wrap"><table>
            <thead><tr><th>Artigo</th><th>Tipo</th><th class="num">Qtd. sugerida</th><th class="num">Presente em</th></tr></thead>
            <tbody>${r.dados.map((a) => `
                <tr>
                    <td>${esc(a.Artigo)}</td>
                    <td>${esc(a.TipoArtigo)}</td>
                    <td class="num">${numero(a.Quantidade)}</td>
                    <td class="num">${a.Vezes} de ${r.totalCompras}</td>
                </tr>`).join('')}
            </tbody>
        </table></div>`;
});

(async () => {
    if (!await iniciarPagina('estatisticas')) return;
    carregarMensal();
    carregarFechadas();
})();
