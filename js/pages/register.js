const form = document.getElementById('formRegisto');
const campoNome = document.getElementById('nome');
const campoUsername = document.getElementById('username');
const campoPassword = document.getElementById('password');
const campoConfirmarPassword = document.getElementById('confirmarPassword');
const btnRegistar = document.getElementById('btnRegistar');
const mensagemRegisto = document.getElementById('mensagemRegisto');

function mostrarMensagem(texto, sucesso = false) {
    mensagemRegisto.textContent = texto;
    mensagemRegisto.classList.toggle('mensagem-sucesso', sucesso);
    mensagemRegisto.classList.toggle('mensagem-erro', !sucesso);
    mensagemRegisto.setAttribute('role', sucesso ? 'status' : 'alert');
    mensagemRegisto.hidden = false;
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mensagemRegisto.hidden = true;

    const nome = campoNome.value.trim();
    const username = campoUsername.value.trim();
    const password = campoPassword.value;

    if (!nome || !username || !password || !campoConfirmarPassword.value) {
        mostrarMensagem('Preencha todos os campos.');
        return;
    }

    if (password.length < 4) {
        mostrarMensagem('A password tem de ter pelo menos 4 caracteres.');
        campoPassword.focus();
        return;
    }

    if (password !== campoConfirmarPassword.value) {
        mostrarMensagem('As passwords não coincidem.');
        campoConfirmarPassword.focus();
        return;
    }

    btnRegistar.disabled = true;
    btnRegistar.textContent = 'A criar conta...';

    let contaCriada = false;
    try {
        const resultado = await pedirApi('../php/api/registar.php', { nome, username, password });

        if (resultado.ok) {
            contaCriada = true;
            form.reset();
            mostrarMensagem('Conta criada com sucesso. Já pode iniciar sessão.', true);
            btnRegistar.textContent = 'Conta criada';
            return;
        }

        mostrarMensagem(resultado.erro || 'Não foi possível criar a conta.');
    } catch (erro) {
        console.error('Erro inesperado ao criar conta:', erro);
        mostrarMensagem('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
        if (!contaCriada) {
            btnRegistar.disabled = false;
            btnRegistar.textContent = 'Criar conta';
        }
    }
});
