<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);

    switch ($d['acao'] ?? '') {
        case 'listar':
            $stmt = $pdo->prepare(
                'SELECT o.Id, o.Ano, o.Mes, o.Valor, o.DataCriacao, o.DataAlterado,
                        uc.Nome AS CriadoPor, ua.Nome AS AlteradoPor
                 FROM Orcamento o
                 JOIN Utilizador uc ON uc.Id = o.IdCriadoPor
                 LEFT JOIN Utilizador ua ON ua.Id = o.IdAlteradoPor
                 WHERE o.IdPlano = :p
                 ORDER BY o.Ano DESC, o.Mes DESC'
            );
            $stmt->execute([':p' => $idPlano]);
            sucesso(['dados' => $stmt->fetchAll()]);

        case 'criar':
            $ano   = inteiroObrigatorio($d, 'ano', 'Ano', 2000, 2100);
            $mes   = inteiroObrigatorio($d, 'mes', 'Mês', 1, 12);
            $valor = decimalObrigatorio($d, 'valor', 'Valor');
            $pdo->prepare(
                'INSERT INTO Orcamento (Ano, Mes, Valor, IdCriadoPor, IdPlano)
                 VALUES (:a, :m, :v, :u, :p)'
            )->execute([':a' => $ano, ':m' => $mes, ':v' => $valor, ':u' => $idUtilizador, ':p' => $idPlano]);
            sucesso(['id' => (int) $pdo->lastInsertId()]);

        case 'atualizar':
            $id    = inteiroObrigatorio($d, 'id', 'Id');
            $ano   = inteiroObrigatorio($d, 'ano', 'Ano', 2000, 2100);
            $mes   = inteiroObrigatorio($d, 'mes', 'Mês', 1, 12);
            $valor = decimalObrigatorio($d, 'valor', 'Valor');
            $stmt = $pdo->prepare('SELECT Id FROM Orcamento WHERE Id = :id AND IdPlano = :p');
            $stmt->execute([':id' => $id, ':p' => $idPlano]);
            if (!$stmt->fetch()) {
                erro('Orçamento não encontrado.', 404);
            }
            $pdo->prepare(
                'UPDATE Orcamento
                 SET Ano = :a, Mes = :m, Valor = :v, IdAlteradoPor = :u, DataAlterado = NOW()
                 WHERE Id = :id AND IdPlano = :p'
            )->execute([
                ':a'  => $ano,
                ':m'  => $mes,
                ':v'  => $valor,
                ':u'  => $idUtilizador,
                ':id' => $id,
                ':p'  => $idPlano,
            ]);
            sucesso();

        case 'apagar':
            $id = inteiroObrigatorio($d, 'id', 'Id');
            $stmt = $pdo->prepare('DELETE FROM Orcamento WHERE Id = :id AND IdPlano = :p');
            $stmt->execute([':id' => $id, ':p' => $idPlano]);
            if ($stmt->rowCount() === 0) {
                erro('Orçamento não encontrado.', 404);
            }
            sucesso();

        case 'atual':
            // Orçamento do mês atual do plano, gasto nesse mês e valor ainda disponível
            $hoje = $pdo->query('SELECT YEAR(CURDATE()) AS ano, MONTH(CURDATE()) AS mes')->fetch();

            $stmt = $pdo->prepare(
                'SELECT Valor FROM Orcamento WHERE Ano = :a AND Mes = :m AND IdPlano = :p'
            );
            $stmt->execute([':a' => $hoje['ano'], ':m' => $hoje['mes'], ':p' => $idPlano]);
            $valor = $stmt->fetchColumn();

            $stmt = $pdo->prepare(
                'SELECT COALESCE(SUM(i.QuantidadeAdquirida * i.PrecoUnitario), 0)
                 FROM Compra c
                 JOIN ItemCompra i ON i.IdCompra = c.Id
                 WHERE YEAR(i.DataAdquirido) = :a AND MONTH(i.DataAdquirido) = :m
                   AND c.IdPlano = :p'
            );
            $stmt->execute([':a' => $hoje['ano'], ':m' => $hoje['mes'], ':p' => $idPlano]);
            $gasto = (float) $stmt->fetchColumn();

            sucesso([
                'ano'        => (int) $hoje['ano'],
                'mes'        => (int) $hoje['mes'],
                'orcamento'  => $valor === false ? null : (float) $valor,
                'gasto'      => round($gasto, 2),
                'disponivel' => $valor === false ? null : round((float) $valor - $gasto, 2),
            ]);

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e, 'Já existe um orçamento para esse mês e ano.');
}
