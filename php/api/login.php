<?php
require_once __DIR__ . '/../includes/funcoes.php';

iniciarSessao();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responderJson(['ok' => false, 'erro' => 'Método não permitido.'], 405);
}

$dados    = json_decode(file_get_contents('php://input'), true);
$username = trim($dados['username'] ?? '');
$password = $dados['password'] ?? '';

if ($username === '' || $password === '') {
    responderJson(['ok' => false, 'erro' => 'Preencha o username e a password.'], 400);
}

try {
    $pdo = ligarBD();
    $temTipoConta = utilizadorTemTipoConta($pdo);
    $stmt = $pdo->prepare(
        'SELECT Id, Nome, PasswordHash' . ($temTipoConta ? ', TipoConta' : '') . '
         FROM Utilizador WHERE Username = :u AND Ativo = 1'
    );
    $stmt->execute([':u' => $username]);
    $utilizador = $stmt->fetch();

    // Mesma mensagem para username inexistente, inativo ou password errada
    if (!$utilizador || !password_verify($password, $utilizador['PasswordHash'])) {
        responderJson(['ok' => false, 'erro' => 'Username ou password incorretos.'], 401);
    }

    session_regenerate_id(true);
    unset($_SESSION['plano_id']);
    $_SESSION['utilizador_id']   = (int) $utilizador['Id'];   // enunciado: guardar o Id do utilizador
    $_SESSION['utilizador_nome'] = $utilizador['Nome'];
    $tipoConta = $temTipoConta ? $utilizador['TipoConta'] : 'utilizador';
    $_SESSION['utilizador_tipo'] = $tipoConta;

    responderJson([
        'ok' => true,
        'nome' => $utilizador['Nome'],
        'tipoConta' => $tipoConta,
    ]);
} catch (Throwable $e) {
    error_log('Erro no login: ' . $e->getMessage());
    responderJson(['ok' => false, 'erro' => 'Erro no servidor. Tente novamente mais tarde.'], 500);
}
