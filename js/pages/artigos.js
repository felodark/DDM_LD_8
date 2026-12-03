const API = "../php/api/artigos.php";
const API_TIPOS = "../php/api/tipos_artigo.php";
const dlg = $("#dlg");
let idEdicao = null;

async function carregar() {
    const pedido = { acao: "listar" };
    if ($("#filtroTipo").value) pedido.idTipo = Number($("#filtroTipo").value);

    const r = await pedirApi(API, pedido);
    if (!r.ok) return toast(r.erro, "erro");

    function linhaArtigo(a) {
        return `
            <tr>
                <td><strong>${esc(a.Nome)}</strong></td>
                <td>${esc(a.TipoArtigo)}</td>
                <td>
                    <small class="meta">Criado por ${esc(a.CriadoPor || "—")} ${a.DataCriacao ? `· ${dataHora(a.DataCriacao)}` : ""}</small>
                    ${a.AlteradoPor ? `<br><small class="meta">Alterado por ${esc(a.AlteradoPor)} · ${dataHora(a.DataAlterado)}</small>` : ""}
                </td>
                <td class="acoes">
                    <button class="btn btn-secundario" data-editar="${Number(a.Id)}"
                                   data-nome="${esc(a.Nome)}" data-tipo="${Number(a.IdTipoArtigo)}">Editar</button>
                    <button class="btn btn-perigo" data-apagar="${Number(a.Id)}">Apagar</button>
                </td>
            </tr>`;
    }

    const html = r.dados.map(linhaArtigo).join("");
    $("#corpoTabela").innerHTML = html || '<tr><td colspan="4" class="vazio">Sem artigos neste plano. Adiciona um novo.</td></tr>';
}

function abrir(id = null, nome = "", idTipo = "") {
    idEdicao = id;
    $("#tituloDlg").textContent = id ? "Editar artigo" : "Novo artigo";
    $("#nome").value = nome;
    $("#tipo").value = idTipo || $("#filtroTipo").value || "";
    limparErroDlg(dlg);
    dlg.showModal();
    $("#nome").focus();
}

$("#btnNovo").addEventListener("click", () => abrir());
$("#btnCancelar").addEventListener("click", () => dlg.close());
$("#filtroTipo").addEventListener("change", carregar);

$("#corpoTabela").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    if (btn.dataset.editar) {
        abrir(Number(btn.dataset.editar), btn.dataset.nome, btn.dataset.tipo);
    } else if (btn.dataset.apagar && confirm("Apagar este artigo?")) {
        const r = await pedirApi(API, { acao: "apagar", id: Number(btn.dataset.apagar) });
        if (!r.ok) return toast(r.erro, "erro");
        toast("Artigo apagado.");
        carregar();
    }
});

$("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = $("#nome").value.trim();
    const idTipoArtigo = Number($("#tipo").value);
    if (!idTipoArtigo) return mostrarErroDlg(dlg, "Escolha o tipo de artigo.");
    if (!nome) return mostrarErroDlg(dlg, "Indique o nome.");

    const r = await pedirApi(API, idEdicao
        ? { acao: "atualizar", id: idEdicao, nome, idTipoArtigo }
        : { acao: "criar", nome, idTipoArtigo });
    if (!r.ok) return mostrarErroDlg(dlg, r.erro);

    dlg.close();
    toast("Guardado com sucesso.");
    carregar();
});

(async () => {
    if (!await iniciarPagina("artigos")) return;

    const tipos = await pedirApi(API_TIPOS, { acao: "listar" });
    if (!tipos.ok) return toast(tipos.erro, "erro");
    preencherSelect($("#filtroTipo"), tipos.dados, "Id", "NomeParaSelect", "Todos os tipos");
    preencherSelect($("#tipo"), tipos.dados, "Id", "NomeParaSelect", "Escolha o tipo...");
    carregar();
})();
