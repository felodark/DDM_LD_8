<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

const PASSWORD_MINIMA_CONTA = 4;

try {
    $pdo = ligarBD();
    $stmtConta = $pdo->prepare(
        'SELECT Id, Nome, Username, PasswordHash, Ativo
         FROM Utilizador WHERE Id = :id AND Ativo = 1'
    );
    $stmtConta->execute([':id' => $idUtilizador]);
    $conta = $stmtConta->fetch();
    if (!$conta) {
        erro('A conta já não está ativa. Inicia sessão novamente.', 401);
    }

    switch ($d['acao'] ?? '') {
        case 'atualizar':
            $nome = textoObrigatorio($d, 'nome', 100, 'Nome');
            $username = textoObrigatorio($d, 'username', 50, 'Username');
            $pdo->prepare(
                'UPDATE Utilizador SET Nome = :nome, Username = :username
                 WHERE Id = :id AND Ativo = 1'
            )->execute([
                ':nome' => $nome,
                ':username' => $username,
                ':id' => $idUtilizador,
            ]);
            $_SESSION['utilizador_nome'] = $nome;
            $_SESSION['utilizador_username'] = $username;
            sucesso(['nome' => $nome, 'username' => $username]);

        case 'alterar_password':
            $passwordAtual = (string) ($d['passwordAtual'] ?? '');
            $passwordNova = (string) ($d['passwordNova'] ?? '');
            $confirmacao = (string) ($d['confirmacao'] ?? '');
            if (!password_verify($passwordAtual, $conta['PasswordHash'])) {
                erro('A password atual está incorreta.', 403);
            }
            if (mb_strlen($passwordNova) < PASSWORD_MINIMA_CONTA) {
                erro('A nova password tem de ter pelo menos ' . PASSWORD_MINIMA_CONTA . ' caracteres.');
            }
            if ($passwordNova !== $confirmacao) {
                erro('A confirmação não corresponde à nova password.');
            }
            $pdo->prepare(
                'UPDATE Utilizador SET PasswordHash = :hash
                 WHERE Id = :id AND Ativo = 1'
            )->execute([
                ':hash' => password_hash($passwordNova, PASSWORD_DEFAULT),
                ':id' => $idUtilizador,
            ]);
            sucesso();

        case 'apagar':
            $passwordAtual = (string) ($d['passwordAtual'] ?? '');
            $pdo->beginTransaction();
            $stmtPassword = $pdo->prepare(
                'SELECT PasswordHash FROM Utilizador
                 WHERE Id = :id AND Ativo = 1 FOR UPDATE'
            );
            $stmtPassword->execute([':id' => $idUtilizador]);
            $hashAtual = $stmtPassword->fetchColumn();
            if (!$hashAtual || !password_verify($passwordAtual, $hashAtual)) {
                $pdo->rollBack();
                erro('A password está incorreta. A conta não foi desativada.', 403);
            }
            if (($d['confirmacao'] ?? '') !== 'APAGAR') {
                $pdo->rollBack();
                erro('Escreve APAGAR para confirmar a desativação da conta.');
            }

            // Desativa em vez de apagar fisicamente: preserva as referências
            // aos dados históricos (compras, orçamentos e autoria).
            $stmtDesativar = $pdo->prepare(
                "UPDATE Utilizador
                 SET Ativo = 0, Nome = 'Conta apagada',
                     Username = CONCAT('removida_', Id),
                     PasswordHash = :hash
                 WHERE Id = :id AND Ativo = 1 AND PasswordHash = :passwordHash"
            );
            $stmtDesativar->execute([
                ':hash' => password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT),
                ':id' => $idUtilizador,
                ':passwordHash' => $hashAtual,
            ]);
            if ($stmtDesativar->rowCount() !== 1) {
                $pdo->rollBack();
                erro('Não foi possível confirmar a password. A conta não foi desativada.', 403);
            }
            $pdo->commit();

            $_SESSION = [];
            session_destroy();
            sucesso();

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e, 'Esse username já está a ser utilizado.');
}
