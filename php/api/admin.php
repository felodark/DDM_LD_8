<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi(false);
exigirAdmin($idUtilizador);

try {
    $pdo = ligarBD();
    $resumo = [
        'utilizadoresAtivos' => (int) $pdo->query(
            "SELECT COUNT(*) FROM Utilizador WHERE Ativo = 1 AND TipoConta = 'utilizador'"
        )->fetchColumn(),
        'planosAtivos' => (int) $pdo->query(
            'SELECT COUNT(*) FROM Plano WHERE DataEliminacao IS NULL'
        )->fetchColumn(),
        'comprasAbertas' => (int) $pdo->query(
            'SELECT COUNT(*) FROM Compra WHERE Fechada = 0'
        )->fetchColumn(),
        'convitesPendentes' => (int) $pdo->query(
            "SELECT COUNT(*) FROM ConvitePlano cp
             JOIN Plano p ON p.Id = cp.IdPlano
             WHERE cp.Estado = 'Pendente' AND p.DataEliminacao IS NULL"
        )->fetchColumn(),
    ];
    sucesso(['resumo' => $resumo]);
} catch (Throwable $e) {
    tratarExcecao($e, 'Não foi possível carregar o painel de administração.');
}
