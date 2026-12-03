const API = '../php/api/utilizadores.php';
const dlg = $('#dlg');
let idEdicao = null;
let lista = [];

async function carregar() {
    const r = await pedirApi(API, { acao: 'listar' });
    if (!r.ok) return toast(r.erro, 'erro');
    lista = r.dados;

    $('#corpoTabela').innerHTML = lista.length
        ? lista.map((u) => `
            <tr>
                <td>${esc(u.Nome)}</td>
                <td>${esc(u.Username)}</td>
                <td>${Number(u.Ativo) === 1
                    ? '<span class="badge badge-ok">Ativo</span>'
                    : '<span class="badge badge-cinza">Inativo</span>'}</td>
                <td>${dataHora(u.DataCriacao)}</td>
                <td class="acoes">
                    <button class="btn btn-secundario" data-editar="${u.Id}">Editar</button>
                    <button class="btn btn-perigo" data-apagar="${u.Id}">Apagar</button>
                </td>
            </tr>`).join('')
        : '<tr><td colspan="5" class="vazio">Sem utilizadores.</td></tr>';
}

function abrir(utilizador = null) {
    idEdicao = utilizador ? Number(utilizador.Id) : null;
    $('#tituloDlg').textContent = utilizador ? 'Editar utilizador' : 'Novo utilizador';
    $('#nome').value = utilizador ? utilizador.Nome : '';
    $('#username').value = utilizador ? utilizador.Username : '';
    $('#password').value = '';
    $('#rotuloPassword').textContent = utilizador ? 'Nova password (deixe em branco para manter)' : 'Password';
    $('#ativo').checked = utilizador ? Number(utilizador.Ativo) === 1 : true;
    limparErroDlg(dlg);
    dlg.showModal();
    $('#nome').focus();
}

$('#btnNovo').addEventListener('click', () => abrir());
$('#btnCancelar').addEventListener('click', () => dlg.close());

$('#corpoTabela').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.dataset.editar) {
        abrir(lista.find((u) => Number(u.Id) === Number(btn.dataset.editar)));
    } else if (btn.dataset.apagar && confirm('Apagar este utilizador?')) {
        const r = await pedirApi(API, { acao: 'apagar', id: Number(btn.dataset.apagar) });
        if (!r.ok) return toast(r.erro, 'erro');
        toast('Utilizador apagado.');
        carregar();
    }
});

$('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        nome: $('#nome').value.trim(),
        username: $('#username').value.trim(),
        password: $('#password').value,
        ativo: $('#ativo').checked
    };

    if (!dados.nome || !dados.username) return mostrarErroDlg(dlg, 'Preencha o nome e o username.');
    if (!idEdicao && dados.password.length < 4) return mostrarErroDlg(dlg, 'A password tem de ter pelo menos 4 caracteres.');

    const r = await pedirApi(API, idEdicao
        ? { acao: 'atualizar', id: idEdicao, ...dados }
        : { acao: 'criar', ...dados });
    if (!r.ok) return mostrarErroDlg(dlg, r.erro);

    dlg.close();
    toast('Guardado com sucesso.');
    carregar();
});

(async () => {
    if (await iniciarPagina('utilizadores', false)) carregar();
})();
