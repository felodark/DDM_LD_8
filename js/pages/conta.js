const API_CONTA = '../php/api/conta.php';

const formPerfil = document.getElementById('formPerfil');
const formPassword = document.getElementById('formPassword');
const formApagarConta = document.getElementById('formApagarConta');

function mostrarErroConta(id, mensagem) {
    const elemento = document.getElementById(id);
    elemento.textContent = mensagem;
    elemento.hidden = false;
}

function limparErroConta(id) {
    const elemento = document.getElementById(id);
    elemento.textContent = '';
    elemento.hidden = true;
}

function definirEstadoBotao(botao, ocupado, textoOcupado, textoNormal) {
    botao.disabled = ocupado;
    botao.textContent = ocupado ? textoOcupado : textoNormal;
}

formPerfil.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroConta('erroPerfil');

    const nome = document.getElementById('nomeConta').value.trim();
    const username = document.getElementById('usernameConta').value.trim();
    if (!nome || !username) {
        mostrarErroConta('erroPerfil', 'Preenche o nome e o username.');
        return;
    }

    const botao = document.getElementById('btnGuardarPerfil');
    definirEstadoBotao(botao, true, 'A guardar...', 'Guardar alterações');
    const resposta = await pedirApi(API_CONTA, { acao: 'atualizar', nome, username });
    definirEstadoBotao(botao, false, '', 'Guardar alterações');
    if (!resposta.ok) {
        mostrarErroConta('erroPerfil', resposta.erro || 'Não foi possível guardar os dados.');
        return;
    }

    toast('Dados da conta atualizados.');
});

formPassword.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroConta('erroPassword');

    const passwordAtual = document.getElementById('passwordAtual').value;
    const passwordNova = document.getElementById('passwordNova').value;
    const confirmacao = document.getElementById('passwordConfirmacao').value;
    if (passwordNova !== confirmacao) {
        mostrarErroConta('erroPassword', 'A confirmação não corresponde à nova password.');
        return;
    }

    const botao = document.getElementById('btnGuardarPassword');
    definirEstadoBotao(botao, true, 'A atualizar...', 'Atualizar password');
    const resposta = await pedirApi(API_CONTA, {
        acao: 'alterar_password',
        passwordAtual,
        passwordNova,
        confirmacao
    });
    definirEstadoBotao(botao, false, '', 'Atualizar password');
    if (!resposta.ok) {
        mostrarErroConta('erroPassword', resposta.erro || 'Não foi possível alterar a password.');
        return;
    }

    formPassword.reset();
    toast('Password atualizada.');
});

formApagarConta.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroConta('erroApagarConta');

    const passwordAtual = document.getElementById('passwordApagar').value;
    const confirmacao = document.getElementById('confirmacaoApagar').value.trim();
    if (!passwordAtual) {
        mostrarErroConta('erroApagarConta', 'Indica a password atual.');
        return;
    }

    const botao = document.getElementById('btnApagarConta');
    definirEstadoBotao(botao, true, 'A desativar...', 'Desativar e apagar a minha conta');
    const resposta = await pedirApi(API_CONTA, { acao: 'apagar', passwordAtual, confirmacao });
    if (!resposta.ok) {
        definirEstadoBotao(botao, false, '', 'Desativar e apagar a minha conta');
        mostrarErroConta('erroApagarConta', resposta.erro || 'Não foi possível desativar a conta.');
        return;
    }

    window.location.replace('login.html?conta=desativada');
});

(async () => {
    const sessao = await iniciarPagina('conta', false);
    if (!sessao) return;
    document.getElementById('nomeConta').value = sessao.nome || '';
    document.getElementById('usernameConta').value = sessao.username || '';
})();
