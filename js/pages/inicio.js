let convitesPendentesInicio = [];

async function carregarPlanosInicio() {
    const caixa = $("#listaPlanos");
    const resposta = await pedirApi("../php/api/planos.php", { acao: "listar" });
    if (!resposta.ok) {
        caixa.innerHTML = `<p class="mensagem-erro">${esc(resposta.erro)}</p>`;
        return;
    }

    convitesPendentesInicio = resposta.convites || [];
    const idConviteSolicitado = Number(new URLSearchParams(window.location.search).get("convite"));
    const conviteSolicitado = convitesPendentesInicio.find(
        (convite) => Number(convite.IdConvite) === idConviteSolicitado
    );
    desenharConvites(conviteSolicitado ? [conviteSolicitado] : convitesPendentesInicio);

    if (!resposta.dados.length) {
        caixa.innerHTML = `
            <article class="cartao inicio-sem-plano">
                <h3>Ainda não tens planos</h3>
                <p>Cria um plano solitário ou familiar, ou aceita um convite para partilhar um plano.</p>
                <a class="btn btn-principal" href="opcoes.html">Configurar planos</a>
            </article>`;
        return;
    }

    caixa.innerHTML = resposta.dados.map((plano) => {
        const membros = (plano.Membros || [])
            .map((membro) => esc(membro.Nome))
            .join(" · ");
        const totalMembros = (plano.Membros || []).length;
        return `
        <article class="cartao inicio-plano">
            <div class="inicio-plano-topo">
                <span class="dashboard-icone" aria-hidden="true">
                    ${Number(plano.Partilhado) === 1 ? "⇑" : "●"}
                </span>
                <span class="badge ${Number(plano.Partilhado) === 1 ? "badge-ok" : "badge-cinza"}">
                    ${Number(plano.Partilhado) === 1 ? "Familiar" : "Solitário"}
                </span>
            </div>
            <h3>${esc(plano.Nome)}</h3>
            <p class="meta inicio-plano-descricao">${Number(plano.Partilhado) === 1
                ? "Listas e orçamento partilhados entre os membros."
                : "Espaço privado para as tuas compras e orçamento."}</p>
            <p class="inicio-plano-membros">
                <strong>${totalMembros === 1 ? "Membro" : "Membros"}</strong>
                <span>${membros || "Sem membros associados"}</span>
            </p>
            <div class="inicio-plano-acoes">
                <button class="btn btn-principal" type="button" data-entrar="${Number(plano.Id)}">
                    Entrar neste plano
                </button>
                ${Number(plano.PodeApagar) === 1
                    ? `<button class="btn btn-apagar-plano" type="button"
                              data-apagar-plano="${Number(plano.Id)}"
                              aria-label="Apagar plano ${esc(plano.Nome)}"
                              title="Apagar plano">
                           <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                               <path d="M4 7h16"></path>
                               <path d="M10 11v6M14 11v6"></path>
                               <path d="m6 7 1 14h10l1-14M9 7V4h6v3"></path>
                           </svg>
                       </button>`
                    : ""}
            </div>
        </article>`;
    }).join("");
}

let conviteAtual = null;
let conviteAdiado = false;

function desenharConvites(convites) {
    const dialogo = $("#conviteDialog");
    conviteAtual = convites[0] || null;

    if (!conviteAtual) {
        if (dialogo.open) dialogo.close();
        return;
    }

    if (conviteAdiado) return;

    $("#btnAceitarConvite").disabled = false;
    $("#btnRecusarConvite").disabled = false;
    $("#conviteNomePlano").textContent = conviteAtual.NomePlano;
    $("#conviteCriador").textContent =
        `Criado por ${conviteAtual.CriadoPor || "um membro da família"}` +
        (conviteAtual.ConvidadoPor && conviteAtual.ConvidadoPor !== conviteAtual.CriadoPor
            ? ` · convite enviado por ${conviteAtual.ConvidadoPor}`
            : "");
    $("#conviteErro").hidden = true;
    if (!dialogo.open) dialogo.showModal();
}

// Permite voltar a abrir um convite adiado através do sino do cabeçalho.
window.abrirConvitePendente = async (idConvite) => {
    conviteAdiado = false;
    await carregarPlanosInicio();
    const convite = convitesPendentesInicio.find(
        (item) => Number(item.IdConvite) === Number(idConvite)
    ) || convitesPendentesInicio[0];
    if (convite) desenharConvites([convite]);
};

document.getElementById("listaPlanos").addEventListener("click", async (evento) => {
    const botao = evento.target.closest("[data-entrar]");
    const apagar = evento.target.closest("[data-apagar-plano]");
    if (apagar) {
        const idPlano = Number(apagar.dataset.apagarPlano);
        if (!confirm("Apagar este plano para todos os membros? As compras e os orçamentos existentes serão preservados no histórico.")) return;
        apagar.disabled = true;
        const resposta = await pedirApi("../php/api/planos.php", { acao: "eliminar", idPlano });
        if (!resposta.ok) {
            apagar.disabled = false;
            toast(resposta.erro, "erro");
            return;
        }
        toast("Plano removido da lista. Os dados históricos foram preservados.");
        await carregarPlanosInicio();
        return;
    }
    if (!botao) return;

    botao.disabled = true;
    const resposta = await pedirApi("../php/api/planos.php", {
        acao: "selecionar",
        idPlano: Number(botao.dataset.entrar)
    });
    if (!resposta.ok) {
        botao.disabled = false;
        toast(resposta.erro, "erro");
        return;
    }
    window.location.href = "painel.html";
});

async function responderConvite(aceitar) {
    if (!conviteAtual) return;
    const botoes = [$("#btnAceitarConvite"), $("#btnRecusarConvite")];
    botoes.forEach((botao) => { botao.disabled = true; });
    $("#conviteErro").hidden = true;

    const resposta = await pedirApi("../php/api/planos.php", {
        acao: aceitar ? "aceitar_convite" : "recusar_convite",
        idConvite: Number(conviteAtual.IdConvite)
    });
    if (!resposta.ok) {
        $("#conviteErro").textContent = resposta.erro || "Não foi possível responder ao convite.";
        $("#conviteErro").hidden = false;
        botoes.forEach((botao) => { botao.disabled = false; });
        return;
    }

    conviteAdiado = false;
    await carregarPlanosInicio();
    await window.atualizarNotificacoesCabecalho?.();
    if (!$("#conviteDialog").open) {
        toast(aceitar
            ? "Convite aceite. O plano já aparece nos teus planos."
            : "Convite recusado.");
    }
}

$("#btnAceitarConvite").addEventListener("click", () => responderConvite(true));
$("#btnRecusarConvite").addEventListener("click", () => responderConvite(false));
$("#btnAdiarConvite").addEventListener("click", () => {
    conviteAdiado = true;
    $("#conviteDialog").close();
});
$("#btnFecharConvite").addEventListener("click", () => {
    conviteAdiado = true;
    $("#conviteDialog").close();
});
$("#conviteDialog").addEventListener("cancel", () => {
    conviteAdiado = true;
});

(async () => {
    const sessao = await iniciarPaginaSemPlano("inicio");
    if (!sessao) return;
    desenharSaudacao(sessao);
    await carregarPlanosInicio();
})();

// Ao regressar pelo histórico do browser, refresca planos e convites.
window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) carregarPlanosInicio();
});

function desenharSaudacao(sessao) {
    const nome = String(sessao.nome || "").trim() || "utilizador";
    const username = String(sessao.username || "").trim();
    const iniciais = nome
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => Array.from(parte)[0].toLocaleUpperCase("pt-PT"))
        .join("");

    $("#saudacaoTitulo").textContent = `Olá, ${nome}`;
    $("#saudacaoUsername").textContent = username
        ? `Conta: @${username}`
        : "A tua conta iShopping";
    $("#saudacaoAvatar").textContent = iniciais || "i";
}
