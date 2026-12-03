<?php
require_once __DIR__ . '/../includes/funcoes.php';

const PASSWORD_MINIMA = 4;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responderJson(['ok' => false, 'erro' => 'Método não permitido.'], 405);
}

$dados = json_decode(file_get_contents('php://input'), true);
$dados = is_array($dados) ? $dados : [];

try {
    $nome     = textoObrigatorio($dados, 'nome', 100, 'Nome');
    $username = textoObrigatorio($dados, 'username', 50, 'Username');
    $password = (string) ($dados['password'] ?? '');

    if (mb_strlen($password) < PASSWORD_MINIMA) {
        erro('A password tem de ter pelo menos ' . PASSWORD_MINIMA . ' caracteres.');
    }

    $pdo = ligarBD();
    $pdo->prepare(
        'INSERT INTO Utilizador (Nome, Username, PasswordHash) VALUES (:n, :u, :p)'
    )->execute([
        ':n' => $nome,
        ':u' => $username,
        ':p' => password_hash($password, PASSWORD_DEFAULT),
    ]);

    sucesso(['id' => (int) $pdo->lastInsertId()]);
} catch (Throwable $e) {
    tratarExcecao($e, 'Já existe uma conta com esse username.');
}
