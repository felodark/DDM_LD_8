async function carregarOrcamento() {
    const r = await pedirApi("../php/api/orcamentos.php", { acao: "atual" });
    if (r.ok) {
        mostrarOrcamento($("#caixaOrcamento"), r);
        return r;
    }
    toast(r.erro, "erro");
    return null;
}

// Aviso na página inicial do plano: ainda não há orçamento nem compras.
async function carregarAvisoSemDados(orcamento) {
    const caixa = $("#avisoSemDados");
    const r = await pedirApi("../php/api/compras.php", { acao: "listar" });
    const totalCompras = r.ok ? (r.dados || []).length : 0;
    const semOrcamento = !orcamento || orcamento.orcamento === null;

    if (!semOrcamento || totalCompras > 0) {
        caixa.hidden = true;
        return;
    }

    const mes = NOMES_MESES[(orcamento && orcamento.mes ? orcamento.mes : new Date().getMonth() + 1) - 1];
    caixa.hidden = false;
    caixa.className = "aviso-sem-dados";
    caixa.innerHTML = `
        <div class="aviso-sem-dados-conteudo">
            <strong>Ainda não há orçamento nem compras em ${esc(mes)}.</strong>
            <p>Define o orçamento do mês para poderes planear e fechar compras.</p>
        </div>
        <div class="aviso-sem-dados-acoes">
            <a class="btn btn-principal" href="orcamentos.html">Criar orçamento</a>
            <a class="btn btn-secundario" href="planeamento.html">Criar lista de compras</a>
        </div>`;
}

async function carregarMembrosPlano() {
    const caixa = $("#membrosPlano");
    const resposta = await pedirApi("../php/api/planos.php", { acao: "dados" });
    if (!resposta.ok) {
        caixa.innerHTML = "<span class=\"meta\">Não foi possível carregar os membros.</span>";
        return;
    }

    const membros = resposta.membros || [];
    if (!membros.length) {
        caixa.innerHTML = "<span class=\"meta\">Ainda não há membros associados a este plano.</span>";
        return;
    }

    caixa.innerHTML = `
        <span class="painel-membros-etiqueta">Neste plano</span>
        <ul class="painel-membros-lista">
            ${membros.map((membro) => {
                const nome = String(membro.Nome || "Conta apagada");
                const iniciais = nome === "Conta apagada"
                    ? "—"
                    : nome.split(/\s+/).filter(Boolean).slice(0, 2)
                        .map((parte) => Array.from(parte)[0].toLocaleUpperCase("pt-PT")).join("");
                return `<li class="painel-membro${nome === "Conta apagada" ? " painel-membro-inativo" : ""}">
                    <span class="painel-membro-avatar" aria-hidden="true">${esc(iniciais || "i")}</span>
                    <span>${esc(nome)}</span>
                </li>`;
            }).join("")}
        </ul>`;
}

async function carregarAbertas() {
    const r = await pedirApi("../php/api/compras.php", { acao: "listar", estado: "abertas" });
    if (!r.ok) return toast(r.erro, "erro");

    $("#listaAbertas").innerHTML = r.dados.length
        ? r.dados.map((c) => `
            <article class="cartao">
                <h3>${esc(c.Nome)}</h3>
                <p class="meta">Criada por ${esc(c.CriadoPor)} em ${dataHora(c.DataCriacao)}</p>
                <p class="meta">${c.TotalItens} artigo(s) · gasto até agora ${moeda(c.Gasto)}</p>
                <div class="cartao-acoes">
                    <a class="btn btn-principal" href="modo-compra.html?id=${c.Id}">Modo Compra</a>
                    <a class="btn btn-secundario" href="compra-edicao.html?id=${c.Id}">Editar lista</a>
                </div>
            </article>`).join("")
        : "<p class=\"vazio\">Não há compras em aberto. Cria uma em Planeamento.</p>";
}

(async () => {
    if (!await iniciarPagina("painel")) return;
    carregarMembrosPlano();
    const orcamento = await carregarOrcamento();
    carregarAvisoSemDados(orcamento);
    carregarAbertas();
})();
