<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi(false);
exigirAdmin($idUtilizador);

const PASSWORD_MINIMA = 4;

try {
    $pdo = ligarBD();

    switch ($d['acao'] ?? '') {
        case 'listar':
            $dados = $pdo->query(
                "SELECT Id, Nome, Username, Ativo, DataCriacao
                 FROM Utilizador WHERE TipoConta = 'utilizador' ORDER BY Nome"
            )->fetchAll();
            sucesso(['dados' => $dados]);

        case 'criar':
            $nome     = textoObrigatorio($d, 'nome', 100, 'Nome');
            $username = textoObrigatorio($d, 'username', 50, 'Username');
            $password = (string) ($d['password'] ?? '');
            if (mb_strlen($password) < PASSWORD_MINIMA) {
                erro('A password tem de ter pelo menos ' . PASSWORD_MINIMA . ' caracteres.');
            }
            $ativo = empty($d['ativo']) ? 0 : 1;
            $pdo->prepare(
                'INSERT INTO Utilizador (Nome, Username, PasswordHash, Ativo) VALUES (:n, :u, :p, :a)'
            )->execute([
                ':n' => $nome,
                ':u' => $username,
                ':p' => password_hash($password, PASSWORD_DEFAULT),
                ':a' => $ativo,
            ]);
            sucesso(['id' => (int) $pdo->lastInsertId()]);

        case 'atualizar':
            $id       = inteiroObrigatorio($d, 'id', 'Id');
            $stmt = $pdo->prepare("SELECT TipoConta FROM Utilizador WHERE Id = :id");
            $stmt->execute([':id' => $id]);
            if ($stmt->fetchColumn() !== 'utilizador') {
                erro('A conta administrativa não pode ser alterada nesta área.', 403);
            }
            $nome     = textoObrigatorio($d, 'nome', 100, 'Nome');
            $username = textoObrigatorio($d, 'username', 50, 'Username');
            $ativo    = empty($d['ativo']) ? 0 : 1;
            if ($id === $idUtilizador && $ativo === 0) {
                erro('Não pode desativar o seu próprio utilizador.');
            }
            $password = (string) ($d['password'] ?? '');

            if ($password !== '') {
                if (mb_strlen($password) < PASSWORD_MINIMA) {
                    erro('A password tem de ter pelo menos ' . PASSWORD_MINIMA . ' caracteres.');
                }
                $pdo->prepare(
                    'UPDATE Utilizador SET Nome = :n, Username = :u, Ativo = :a, PasswordHash = :p WHERE Id = :id'
                )->execute([
                    ':n' => $nome, ':u' => $username, ':a' => $ativo,
                    ':p' => password_hash($password, PASSWORD_DEFAULT), ':id' => $id,
                ]);
            } else {
                $pdo->prepare(
                    'UPDATE Utilizador SET Nome = :n, Username = :u, Ativo = :a WHERE Id = :id'
                )->execute([':n' => $nome, ':u' => $username, ':a' => $ativo, ':id' => $id]);
            }
            sucesso();

        case 'apagar':
            $id = inteiroObrigatorio($d, 'id', 'Id');
            $stmt = $pdo->prepare("SELECT TipoConta FROM Utilizador WHERE Id = :id");
            $stmt->execute([':id' => $id]);
            if ($stmt->fetchColumn() !== 'utilizador') {
                erro('A conta administrativa não pode ser apagada nesta área.', 403);
            }
            if ($id === $idUtilizador) {
                erro('Não pode apagar o seu próprio utilizador.');
            }
            try {
                $pdo->prepare('DELETE FROM Utilizador WHERE Id = :id')->execute([':id' => $id]);
            } catch (PDOException $e) {
                if ((int) ($e->errorInfo[1] ?? 0) === 1451) {
                    erro('Este utilizador tem registos associados e não pode ser apagado. Desative-o em vez disso.', 409);
                }
                throw $e;
            }
            sucesso();

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e, 'Já existe um utilizador com esse username.');
}
