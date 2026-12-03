const API = "../php/api/tipos_artigo.php";
const dlg = $("#dlg");
let idEdicao = null;

async function carregar() {
    const r = await pedirApi(API, { acao: "listar" });
    if (!r.ok) return toast(r.erro, "erro");

    function linhaTipo(t) {
        return `
            <tr>
                <td>${esc(t.Nome)}</td>
                <td>
                    <small class="meta">Criado por ${esc(t.CriadoPor || "—")} ${t.DataCriacao ? `· ${dataHora(t.DataCriacao)}` : ""}</small>
                    ${t.AlteradoPor ? `<br><small class="meta">Alterado por ${esc(t.AlteradoPor)} · ${dataHora(t.DataAlterado)}</small>` : ""}
                </td>
                <td class="acoes">
                    <button class="btn btn-secundario" data-editar="${t.Id}" data-nome="${esc(t.Nome)}">Editar</button>
                    <button class="btn btn-perigo" data-apagar="${t.Id}">Apagar</button>
                </td>
            </tr>`;
    }

    const html = r.dados.map(linhaTipo).join("");
    $("#corpoTabela").innerHTML = html || '<tr><td colspan="3" class="vazio">Sem tipos de artigo neste plano. Adiciona um novo.</td></tr>';
}

function abrir(id = null, nome = "") {
    idEdicao = id;
    $("#tituloDlg").textContent = id ? "Editar tipo de artigo" : "Novo tipo de artigo";
    $("#nome").value = nome;
    limparErroDlg(dlg);
    dlg.showModal();
    $("#nome").focus();
}

$("#btnNovo").addEventListener("click", () => abrir());
$("#btnCancelar").addEventListener("click", () => dlg.close());

$("#corpoTabela").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    if (btn.dataset.editar) {
        abrir(Number(btn.dataset.editar), btn.dataset.nome);
    } else if (btn.dataset.apagar && confirm("Apagar este tipo de artigo?")) {
        const r = await pedirApi(API, { acao: "apagar", id: Number(btn.dataset.apagar) });
        if (!r.ok) return toast(r.erro, "erro");
        toast("Tipo de artigo apagado.");
        carregar();
    }
});

$("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = $("#nome").value.trim();
    if (!nome) return mostrarErroDlg(dlg, "Indique o nome.");

    const r = await pedirApi(API, idEdicao
        ? { acao: "atualizar", id: idEdicao, nome }
        : { acao: "criar", nome });
    if (!r.ok) return mostrarErroDlg(dlg, r.erro);

    dlg.close();
    toast("Guardado com sucesso.");
    carregar();
});

(async () => {
    if (await iniciarPagina("tipos-artigo")) carregar();
})();
