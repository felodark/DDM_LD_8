const API = "../php/api/compras.php";
const dlg = $("#dlg");
const dlgAviso = $("#dlgAvisoOrcamento");

// Estado do orçamento do mês atual do plano (usado para avisar antes de criar).
let orcamentoAtual = { disponivel: null, orcamento: null, mes: null };

async function carregarAvisoOrcamento() {
    const caixa = $("#avisoOrcamento");
    const r = await pedirApi("../php/api/orcamentos.php", { acao: "atual" });
    if (!r.ok) {
        caixa.hidden = true;
        orcamentoAtual = { disponivel: null, orcamento: null, mes: null };
        return;
    }

    orcamentoAtual = r;

    const mes = NOMES_MESES[r.mes - 1];
    if (r.orcamento === null) {
        caixa.hidden = false;
        caixa.className = "alerta-orcamento";
        caixa.innerHTML = `
            <strong>Sem orçamento para ${esc(mes)}.</strong>
            <span>Não é possível criar ou fechar compras sem um orçamento definido para o mês atual.
            <a href="orcamentos.html">Criar orçamento</a></span>`;
        return;
    }

    if (r.disponivel < 0) {
        caixa.hidden = false;
        caixa.className = "alerta-orcamento alerta-orcamento-excedido";
        caixa.innerHTML = `
            <strong>Orçamento de ${esc(mes)} ultrapassado em ${moeda(Math.abs(r.disponivel))}.</strong>
            <span>Não é possível fechar compras até o gasto estar dentro do orçamento.
            <a href="orcamentos.html">Ver orçamentos</a></span>`;
        return;
    }

    caixa.hidden = true;
}

async function carregar() {
    const r = await pedirApi(API, { acao: "listar", estado: $("#filtroEstado").value });
    if (!r.ok) return toast(r.erro, "erro");

    $("#corpoTabela").innerHTML = r.dados.length
        ? r.dados.map((c) => {
            const aberta = Number(c.Fechada) === 0;
            return `
            <tr>
                <td>${esc(c.Nome)}<div class="meta">por ${esc(c.CriadoPor)}</div></td>
                <td>${dataHora(c.DataCriacao)}</td>
                <td>${aberta
                    ? '<span class="badge badge-aviso">Em aberto</span>'
                    : `<span class="badge badge-ok">Fechada</span><div class="meta">${dataHora(c.DataFechada)} por ${esc(c.FechadaPor)}</div>`}</td>
                <td class="num">${c.TotalItens}</td>
                <td class="num">${moeda(c.Gasto)}</td>
                <td class="acoes">
                    ${aberta
                        ? `<a class="btn btn-secundario" href="compra-edicao.html?id=${c.Id}">Editar</a>
                           <a class="btn btn-principal" href="modo-compra.html?id=${c.Id}">Comprar</a>
                           <button class="btn btn-perigo" data-apagar="${c.Id}">Apagar</button>`
                        : `<a class="btn btn-secundario" href="compra-edicao.html?id=${c.Id}">Ver</a>`}
                </td>
            </tr>`;
        }).join("")
        : '<tr><td colspan="6" class="vazio">Sem compras para mostrar.</td></tr>';
}

$("#filtroEstado").addEventListener("change", carregar);
$("#btnCancelar").addEventListener("click", () => dlg.close());
$("#btnFecharAviso").addEventListener("click", () => dlgAviso.close());

$("#btnNovo").addEventListener("click", async () => {
    // Aviso: sem orçamento definido para o mês atual não é possível criar compras.
    const atual = await pedirApi("../php/api/orcamentos.php", { acao: "atual" });
    if (!atual.ok) return toast(atual.erro, "erro");

    if (atual.orcamento === null) {
        const mes = NOMES_MESES[(atual.mes || new Date().getMonth() + 1) - 1];
        $("#txtAvisoOrcamento").innerHTML =
            `Este plano não tem orçamento definido para <strong>${esc(mes)}</strong>. `
            + `Não é possível criar uma compra sem um orçamento para o mês atual.`;
        dlgAviso.showModal();
        return;
    }

    $("#nome").value = "";
    limparErroDlg(dlg);
    dlg.showModal();
    $("#nome").focus();
});

// Cria a compra e abre logo o formulário de edição para adicionar os itens
$("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = $("#nome").value.trim();
    if (!nome) return mostrarErroDlg(dlg, "Indique o nome da compra.");

    const r = await pedirApi(API, { acao: "criar", nome });
    if (!r.ok) return mostrarErroDlg(dlg, r.erro);
    window.location.href = `compra-edicao.html?id=${r.id}`;
});

$("#corpoTabela").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-apagar]");
    if (!btn || !confirm("Apagar esta compra e todos os seus itens?")) return;

    const r = await pedirApi(API, { acao: "apagar", id: Number(btn.dataset.apagar) });
    if (!r.ok) return toast(r.erro, "erro");
    toast("Compra apagada.");
    carregar();
});

(async () => {
    if (!await iniciarPagina("planeamento")) return;
    carregarAvisoOrcamento();
    carregar();
})();
