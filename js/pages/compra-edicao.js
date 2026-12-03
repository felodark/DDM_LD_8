const API_COMPRAS = '../php/api/compras.php';
const API_ITENS = '../php/api/itens_compra.php';
const idCompra = Number(parametroUrl('id'));
let compra = null;

// Aviso visível no ecrã (não só um toast) quando a quantidade prevista é inválida.
const AVISO_QTD = 'A quantidade prevista tem de ser um número inteiro superior a 0 (ex.: 3).';

function mostrarAviso(elemento, texto) {
    elemento.textContent = texto;
    elemento.hidden = false;
}

function esconderAviso(elemento) {
    elemento.textContent = '';
    elemento.hidden = true;
}

async function carregar() {
    const [rc, ri] = await Promise.all([
        pedirApi(API_COMPRAS, { acao: 'obter', id: idCompra }),
        pedirApi(API_ITENS, { acao: 'listar', idCompra })
    ]);

    if (!rc.ok || !ri.ok) {
        $('#blocoCompra').hidden = true;
        $('#aviso').innerHTML = `<p class="mensagem-erro">${esc(rc.erro || ri.erro)}</p>`;
        return;
    }

    compra = rc.compra;
    desenhar(ri.dados);
}

function desenhar(itens) {
    const aberta = Number(compra.Fechada) === 0;

    $('#blocoCompra').hidden = false;
    $('#cabecalhoItens').innerHTML = aberta
        ? '<th>Artigo</th><th>Tipo de item</th><th class="num">Qtd. prevista</th><th></th>'
        : '<th>Artigo</th><th>Tipo de item</th><th class="num">Qtd. prevista</th><th class="num">Qtd. adquirida</th><th class="num">Preço unit.</th><th class="num">Total</th>';
    $('#titulo').textContent = compra.Nome;
    $('#nomeCompra').value = compra.Nome;
    $('#nomeCompra').disabled = !aberta;
    $('#btnGuardarNome').hidden = !aberta;
    $('#blocoAdicionar').hidden = !aberta;

    $('#metaCompra').textContent =
        `Criada por ${compra.CriadoPor} em ${dataHora(compra.DataCriacao)}` +
        (compra.AlteradoPor ? ` · Última alteração por ${compra.AlteradoPor} em ${dataHora(compra.DataAlterado)}` : '');

    $('#aviso').innerHTML = aberta ? '' : `<p class="aviso-fechada">
        Compra fechada em ${dataHora(compra.DataFechada)} por ${esc(compra.FechadaPor)}. Só pode ser consultada.</p>`;

    $('#corpoItens').innerHTML = itens.length
        ? itens.map((i) => {
            const previsto = i.Tipo === 'P';
            const qtdPrevista = !previsto ? '—'
                : aberta
                    ? `<input type="number" class="inp-prevista" data-id="${i.Id}" min="1" step="1"
                              inputmode="numeric" value="${Number(i.QuantidadePrevista)}" aria-label="Quantidade prevista">`
                    : String(Number(i.QuantidadePrevista));
            return `
            <tr>
                <td>${esc(i.Artigo)}<div class="meta">${esc(i.TipoArtigo)}${i.Observacoes ? ' · ' + esc(i.Observacoes) : ''}</div></td>
                <td>${previsto
                    ? '<span class="badge badge-ok">Previsto</span>'
                    : '<span class="badge badge-aviso">Não previsto</span>'}</td>
                <td class="num">${qtdPrevista}</td>
                ${aberta ? '' : `
                    <td class="num">${numero(i.QuantidadeAdquirida)}</td>
                    <td class="num">${moeda(i.PrecoUnitario)}</td>
                    <td class="num">${moeda(i.QuantidadeAdquirida * i.PrecoUnitario)}</td>
                `}
                ${aberta ? `<td class="acoes"><button class="btn btn-perigo" data-remover="${i.Id}">Remover</button></td>` : ''}
            </tr>`;
        }).join('')
        : `<tr><td colspan="${aberta ? 4 : 6}" class="vazio">Ainda não há artigos nesta compra.</td></tr>`;
}

$('#btnGuardarNome').addEventListener('click', async () => {
    const nome = $('#nomeCompra').value.trim();
    if (!nome) return toast('Indique o nome da compra.', 'erro');

    const r = await pedirApi(API_COMPRAS, { acao: 'atualizar', id: idCompra, nome });
    if (!r.ok) return toast(r.erro, 'erro');
    toast('Nome guardado.');
    carregar();
});

$('#btnAdicionar').addEventListener('click', async () => {
    const idArtigo = Number($('#selArtigo').value);
    const quantidadePrevista = $('#qtdPrevista').value;
    if (!idArtigo) return toast('Escolha o tipo e o artigo.', 'erro');
    if (!Number.isInteger(Number(quantidadePrevista)) || Number(quantidadePrevista) < 1) {
        mostrarAviso($('#avisoQtdPrevista'), AVISO_QTD);
        $('#qtdPrevista').focus();
        return;
    }

    esconderAviso($('#avisoQtdPrevista'));
    const r = await pedirApi(API_ITENS, { acao: 'adicionarPrevisto', idCompra, idArtigo, quantidadePrevista });
    if (!r.ok) {
        mostrarAviso($('#avisoQtdPrevista'), r.erro);
        return toast(r.erro, 'erro');
    }
    toast('Artigo adicionado.');
    $('#qtdPrevista').value = 1;
    carregar();
});

// Alterar a quantidade prevista diretamente na tabela
$('#corpoItens').addEventListener('change', async (e) => {
    const campo = e.target.closest('.inp-prevista');
    if (!campo) return;

    if (!Number.isInteger(Number(campo.value)) || Number(campo.value) < 1) {
        mostrarAviso($('#avisoTabelaQtd'), AVISO_QTD);
        toast('A quantidade prevista tem de ser um número inteiro superior a 0.', 'erro');
        carregar();
        return;
    }

    esconderAviso($('#avisoTabelaQtd'));
    const r = await pedirApi(API_ITENS, {
        acao: 'atualizarPrevisto', id: Number(campo.dataset.id), quantidadePrevista: campo.value
    });
    if (!r.ok) {
        mostrarAviso($('#avisoTabelaQtd'), r.erro);
        toast(r.erro, 'erro');
    } else {
        toast('Quantidade guardada.');
    }
    carregar();
});

$('#corpoItens').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-remover]');
    if (!btn || !confirm('Remover este artigo da compra?')) return;

    const r = await pedirApi(API_ITENS, { acao: 'remover', id: Number(btn.dataset.remover) });
    if (!r.ok) return toast(r.erro, 'erro');
    toast('Artigo removido.');
    carregar();
});

(async () => {
    if (!await iniciarPagina('planeamento')) return;
    if (!idCompra) {
        $('#aviso').innerHTML = '<p class="mensagem-erro">Compra não indicada. Volte ao planeamento e escolha uma compra.</p>';
        return;
    }

    const [tipos, artigos] = await Promise.all([
        pedirApi('../php/api/tipos_artigo.php', { acao: 'listar' }),
        pedirApi('../php/api/artigos.php', { acao: 'listar' })
    ]);
    if (tipos.ok && artigos.ok) {
        ligarTipoArtigo($('#selTipo'), $('#selArtigo'), tipos.dados, artigos.dados);
    }
    carregar();
})();
