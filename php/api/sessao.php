<?php
// Confirma que existe sessão e devolve os dados do utilizador logado.
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador] = iniciarApi(false);

try {
    $pdo = ligarBD();
    $temTipoConta = utilizadorTemTipoConta($pdo);
    $stmt = $pdo->prepare(
        'SELECT Nome, Username' . ($temTipoConta ? ', TipoConta' : '') . '
         FROM Utilizador
         WHERE Id = :id AND Ativo = 1'
    );
    $stmt->execute([':id' => $idUtilizador]);
    $utilizador = $stmt->fetch();
    if (!$utilizador) {
        unset($_SESSION['utilizador_id'], $_SESSION['utilizador_nome'], $_SESSION['utilizador_tipo'], $_SESSION['plano_id']);
        erro('A conta já não está ativa. Inicia sessão novamente.', 401);
    }

    $_SESSION['utilizador_nome'] = $utilizador['Nome'];
    $_SESSION['utilizador_username'] = $utilizador['Username'];
    $tipoConta = $temTipoConta ? $utilizador['TipoConta'] : 'utilizador';
    $_SESSION['utilizador_tipo'] = $tipoConta;
    sucesso([
        'id' => $idUtilizador,
        'nome' => $utilizador['Nome'],
        'username' => $utilizador['Username'],
        'tipoConta' => $tipoConta,
    ]);
} catch (Throwable $e) {
    tratarExcecao($e, 'Não foi possível confirmar a conta.');
}
