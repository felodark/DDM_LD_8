const API_COMPRAS = "../php/api/compras.php";
const API_ITENS = "../php/api/itens_compra.php";
const idCompra = Number(parametroUrl("id"));
let compra = null;
let itens = [];

// Avisos visíveis no ecrã (não só toasts) para valores inválidos.
function mostrarAviso(elemento, texto) {
    elemento.textContent = texto;
    elemento.hidden = false;
}

function esconderAviso(elemento) {
    elemento.textContent = '';
    elemento.hidden = true;
}

async function carregar() {
    const [rc, ri, ro] = await Promise.all([
        pedirApi(API_COMPRAS, { acao: "obter", id: idCompra }),
        pedirApi(API_ITENS, { acao: "listar", idCompra }),
        pedirApi("../php/api/orcamentos.php", { acao: "atual" })
    ]);

    if (ro.ok) mostrarOrcamento($("#caixaOrcamento"), ro);

    if (!rc.ok || !ri.ok) {
        $("#blocoCompra").hidden = true;
        $("#aviso").innerHTML = `<p class="mensagem-erro">${esc(rc.erro || ri.erro)}</p>`;
        return;
    }

    compra = rc.compra;
    itens = ri.dados;

    if (Number(compra.Fechada) === 1) {
        $("#blocoCompra").hidden = true;
        $("#titulo").textContent = compra.Nome;
        $("#aviso").innerHTML = `<p class="aviso-fechada">Esta compra já foi fechada em ${dataHora(compra.DataFechada)}.
            <a href="compra-edicao.html?id=${compra.Id}">Consultar</a></p>`;
        return;
    }

    $("#aviso").innerHTML = "";
    $("#blocoCompra").hidden = false;
    $("#titulo").textContent = compra.Nome;
    desenharItens();
}

function desenharItens() {
    $("#corpoItens").innerHTML = itens.length
        ? itens.map((i) => {
            const previsto = i.Tipo === "P";
            const comprado = Number(i.QuantidadeAdquirida) > 0;
            // A BD devolve "3.00": mostrar apenas "3" (sem casas decimais a mais).
            const qtdValor = String(Number(i.QuantidadeAdquirida));
            const precoValor = String(Number(i.PrecoUnitario));
            return `
            <tr data-id="${i.Id}">
                <td><strong>${esc(i.Artigo)}</strong>
                    <div class="meta">
                        ${previsto
                            ? (comprado
                                ? '<span class="badge badge-ok">Comprado</span>'
                                : '<span class="badge badge-cinza">Por comprar</span>')
                            : '<span class="badge badge-aviso">Não previsto · comprado</span>'}
                        ${i.Observacoes ? " · " + esc(i.Observacoes) : ""}
                    </div></td>
                <td>${esc(i.TipoArtigo)}</td>
                <td class="num">${previsto ? numero(i.QuantidadePrevista) : "—"}</td>
            <td class="num"><input type="number" class="inp-qtd" min="0" step="1" inputmode="numeric"
                        value="${comprado ? esc(qtdValor) : ""}"
                        placeholder="${previsto ? esc(i.QuantidadePrevista) : ""}" aria-label="Quantidade adquirida"></td>
                <td class="num"><input type="number" class="inp-preco" min="0" step="0.01" inputmode="decimal"
                        value="${comprado ? esc(precoValor) : ""}" aria-label="Preço unitário"></td>
                <td class="num">${moeda(i.QuantidadeAdquirida * i.PrecoUnitario)}</td>
                <td class="acoes"><button class="btn btn-principal" data-guardar="${i.Id}">Guardar</button></td>
            </tr>`;
        }).join("")
        : '<tr><td colspan="7" class="vazio">Esta compra ainda não tem artigos. Adicione-os abaixo ou em "Editar lista".</td></tr>';
}

// Registar quantidade e preço de um item
$("#corpoItens").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-guardar]");
    if (!btn) return;

    const linha = btn.closest("tr");
    const quantidade = linha.querySelector(".inp-qtd").value;
    const preco = linha.querySelector(".inp-preco").value;

    if (quantidade === "") {
        mostrarAviso($("#avisoQtdPreco"), "Indique a quantidade adquirida.");
        return toast("Indique a quantidade adquirida.", "erro");
    }
    if (Number(quantidade) < 0) {
        mostrarAviso($("#avisoQtdPreco"), "A quantidade adquirida não pode ser negativa.");
        return toast("A quantidade adquirida não pode ser negativa.", "erro");
    }
    if (!Number.isInteger(Number(quantidade))) {
        mostrarAviso($("#avisoQtdPreco"), "A quantidade adquirida tem de ser um número inteiro (ex.: 3).");
        return toast("A quantidade adquirida tem de ser um número inteiro (ex.: 3).", "erro");
    }
    if (preco === "") {
        mostrarAviso($("#avisoQtdPreco"), "Indique o preço unitário.");
        return toast("Indique o preço unitário.", "erro");
    }
    if (Number(preco) < 0) {
        mostrarAviso($("#avisoQtdPreco"), "O preço unitário não pode ser negativo.");
        return toast("O preço unitário não pode ser negativo.", "erro");
    }

    esconderAviso($("#avisoQtdPreco"));
    const r = await pedirApi(API_ITENS, {
        acao: "registarAquisicao", id: Number(btn.dataset.guardar),
        quantidadeAdquirida: quantidade, precoUnitario: preco
    });
    if (!r.ok) {
        mostrarAviso($("#avisoQtdPreco"), r.erro);
        return toast(r.erro, "erro");
    }
    toast("Guardado.");
    carregar();
});

$("#btnAdicionarNP").addEventListener("click", async () => {
    const idArtigo = Number($("#selArtigo").value);
    const quantidade = $("#qtdNP").value;
    const preco = $("#precoNP").value;

    if (!idArtigo) return toast("Escolha o tipo e o artigo.", "erro");
    if (quantidade === "" || !(Number(quantidade) > 0)) {
        mostrarAviso($("#avisoNP"), "A quantidade tem de ser superior a 0.");
        return toast("A quantidade tem de ser superior a 0.", "erro");
    }
    if (!Number.isInteger(Number(quantidade))) {
        mostrarAviso($("#avisoNP"), "A quantidade tem de ser um número inteiro (ex.: 3).");
        return toast("A quantidade tem de ser um número inteiro (ex.: 3).", "erro");
    }
    if (preco === "") {
        mostrarAviso($("#avisoNP"), "Indique o preço unitário.");
        return toast("Indique o preço unitário.", "erro");
    }
    if (Number(preco) < 0) {
        mostrarAviso($("#avisoNP"), "O preço unitário não pode ser negativo.");
        return toast("O preço unitário não pode ser negativo.", "erro");
    }

    esconderAviso($("#avisoNP"));
    const r = await pedirApi(API_ITENS, {
        acao: "adicionarNaoPrevisto", idCompra, idArtigo,
        quantidadeAdquirida: quantidade, precoUnitario: preco, observacoes: $("#obsNP").value
    });
    if (!r.ok) {
        mostrarAviso($("#avisoNP"), r.erro);
        return toast(r.erro, "erro");
    }

    toast("Artigo não previsto adicionado.");
    $("#qtdNP").value = 1;
    $("#precoNP").value = "";
    $("#obsNP").value = "";
    carregar();
});

$("#btnFechar").addEventListener("click", async () => {
    const porComprar = itens.filter((i) => Number(i.QuantidadeAdquirida) === 0).length;
    const aviso = porComprar > 0 ? `Ainda há ${porComprar} artigo(s) por comprar. ` : "";
    if (!confirm(`${aviso}Fechar a compra? Depois de fechada já não pode ser alterada.`)) return;

    const r = await pedirApi(API_COMPRAS, { acao: "fechar", id: idCompra });
    if (!r.ok) return toast(r.erro, "erro");

    toast("Compra fechada.");
    setTimeout(() => { window.location.href = "painel.html"; }, 900);
});

(async () => {
    if (!await iniciarPagina("painel")) return;
    if (!idCompra) {
        $("#aviso").innerHTML = '<p class="mensagem-erro">Compra não indicada. Escolha uma compra na página principal.</p>';
        return;
    }

    const [tipos, artigos] = await Promise.all([
        pedirApi("../php/api/tipos_artigo.php", { acao: "listar" }),
        pedirApi("../php/api/artigos.php", { acao: "listar" })
    ]);
    if (tipos.ok && artigos.ok) {
        ligarTipoArtigo($("#selTipo"), $("#selArtigo"), tipos.dados, artigos.dados);
    }
    carregar();
})();
