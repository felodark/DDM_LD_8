const API = "../php/api/orcamentos.php";
const dlg = $("#dlg");
let idEdicao = null;
let lista = [];

async function carregar() {
    const r = await pedirApi(API, { acao: "listar" });
    if (!r.ok) return toast(r.erro, "erro");
    lista = r.dados;
    const agora = new Date();
    const mesAtual = agora.getFullYear() * 12 + agora.getMonth() + 1;

    $("#corpoTabela").innerHTML = lista.length
        ? lista.map((o) => {
            const chaveMes = Number(o.Ano) * 12 + Number(o.Mes);
            const estado = chaveMes === mesAtual
                ? '<span class="badge badge-ok">Mês atual</span>'
                : chaveMes > mesAtual
                    ? '<span class="badge badge-aviso">Futuro</span>'
                    : '<span class="badge badge-cinza">Histórico</span>';
            return `
                <tr>
                    <td>${esc(NOMES_MESES[o.Mes - 1])} ${esc(o.Ano)}<div>${estado}</div></td>
                    <td class="num">${moeda(o.Valor)}</td>
                    <td>${esc(o.CriadoPor)}<div class="meta">${dataHora(o.DataCriacao)}</div></td>
                    <td>${o.AlteradoPor ? `${esc(o.AlteradoPor)}<div class="meta">${dataHora(o.DataAlterado)}</div>` : "—"}</td>
                    <td class="acoes">
                        <button class="btn btn-secundario" data-editar="${o.Id}">Editar</button>
                        <button class="btn btn-perigo" data-apagar="${o.Id}">Apagar</button>
                    </td>
                </tr>`;
        }).join("")
        : '<tr><td colspan="5" class="vazio">Ainda não existem orçamentos.</td></tr>';
}

function abrir(orcamento = null) {
    const hoje = new Date();
    idEdicao = orcamento ? Number(orcamento.Id) : null;
    $("#tituloDlg").textContent = orcamento ? "Editar orçamento" : "Novo orçamento";
    $("#mes").value = orcamento ? orcamento.Mes : hoje.getMonth() + 1;
    $("#ano").value = orcamento ? orcamento.Ano : hoje.getFullYear();
    $("#valor").value = orcamento ? orcamento.Valor : "";
    limparErroDlg(dlg);
    dlg.showModal();
    $("#valor").focus();
}

$("#btnNovo").addEventListener("click", () => abrir());
$("#btnCancelar").addEventListener("click", () => dlg.close());

$("#corpoTabela").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    if (btn.dataset.editar) {
        abrir(lista.find((o) => Number(o.Id) === Number(btn.dataset.editar)));
    } else if (btn.dataset.apagar && confirm("Apagar este orçamento?")) {
        const r = await pedirApi(API, { acao: "apagar", id: Number(btn.dataset.apagar) });
        if (!r.ok) return toast(r.erro, "erro");
        toast("Orçamento apagado.");
        carregar();
    }
});

$("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const mes = Number($("#mes").value);
    const ano = Number($("#ano").value);
    const valor = $("#valor").value;

    if (!ano || ano < 2000 || ano > 2100) return mostrarErroDlg(dlg, "Indique um ano válido.");
    if (valor === "" || Number(valor) < 0) return mostrarErroDlg(dlg, "Indique um valor igual ou superior a 0.");

    const r = await pedirApi(API, idEdicao
        ? { acao: "atualizar", id: idEdicao, ano, mes, valor }
        : { acao: "criar", ano, mes, valor });
    if (!r.ok) return mostrarErroDlg(dlg, r.erro);

    dlg.close();
    toast("Guardado com sucesso.");
    carregar();
});

(async () => {
    if (!await iniciarPagina("orcamentos")) return;
    $("#mes").innerHTML = NOMES_MESES.map((nome, i) => `<option value="${i + 1}">${nome}</option>`).join("");
    carregar();
})();
