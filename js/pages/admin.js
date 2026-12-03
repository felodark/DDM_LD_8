function cartaoResumoAdmin(titulo, valor) {
    return `<article class="cartao">
        <p class="meta">${esc(titulo)}</p>
        <p class="valor">${Number(valor)}</p>
    </article>`;
}

(async () => {
    if (!await iniciarPagina('admin', false)) return;
    const r = await pedirApi('../php/api/admin.php', { acao: 'resumo' });
    const caixa = $('#resumoAdmin');
    if (!r.ok) {
        caixa.innerHTML = `<p class="mensagem-erro" role="alert">${esc(r.erro || 'Não foi possível carregar o resumo.')}</p>`;
        return;
    }

    const s = r.resumo;
    caixa.innerHTML = [
        cartaoResumoAdmin('Utilizadores ativos', s.utilizadoresAtivos),
        cartaoResumoAdmin('Planos ativos', s.planosAtivos),
        cartaoResumoAdmin('Compras em aberto', s.comprasAbertas),
        cartaoResumoAdmin('Convites pendentes', s.convitesPendentes),
    ].join('');
})();
