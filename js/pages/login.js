const form = document.getElementById('formLogin');
const campoUsername = document.getElementById('username');
const campoPassword = document.getElementById('password');
const btnEntrar = document.getElementById('btnEntrar');
const mensagemErro = document.getElementById('mensagemErro');

if (new URLSearchParams(window.location.search).get('conta') === 'desativada') {
    mensagemErro.className = 'mensagem-sucesso';
    mensagemErro.textContent = 'A conta foi desativada. Os registos históricos foram preservados.';
    mensagemErro.hidden = false;
}

function mostrarErro(texto) {
    mensagemErro.className = 'mensagem-erro';
    mensagemErro.textContent = texto;
    mensagemErro.hidden = false;
}

form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mensagemErro.hidden = true;

    const username = campoUsername.value.trim();
    const password = campoPassword.value;

    if (username === '' || password === '') {
        mostrarErro('Preencha o username e a password.');
        return;
    }

    btnEntrar.disabled = true;
    btnEntrar.textContent = 'A entrar...';

    let autenticado = false;
    try {
        const resultado = await pedirApi('../php/api/login.php', { username, password });

        if (resultado.ok) {
            autenticado = true;
            window.location.href = resultado.tipoConta === 'admin' ? 'utilizadores.html' : 'inicio.html';
            return;
        }

        mostrarErro(resultado.erro || 'Erro inesperado.');
    } catch (erro) {
        console.error('Erro inesperado ao iniciar sessão:', erro);
        mostrarErro('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
        if (!autenticado) {
            campoPassword.value = '';
            campoPassword.focus();
            btnEntrar.disabled = false;
            btnEntrar.textContent = 'Entrar';
        }
    }
});
