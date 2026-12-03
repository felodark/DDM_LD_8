<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);

    switch ($d['acao'] ?? '') {
        case 'mensal':
            // Inclui todos os meses com orçamento ou compras no plano.
            $stmt = $pdo->prepare(
                'SELECT meses.Ano, meses.Mes, o.Valor AS Orcamento,
                        COALESCE(g.Gasto, 0) AS Gasto,
                        CASE WHEN o.Id IS NULL THEN NULL
                             ELSE o.Valor - COALESCE(g.Gasto, 0)
                        END AS Restante
                 FROM (
                     SELECT Ano, Mes
                     FROM Orcamento
                     WHERE IdPlano = :p_orc_meses
                     UNION
                     SELECT YEAR(i.DataAdquirido) AS Ano, MONTH(i.DataAdquirido) AS Mes
                     FROM Compra c
                     JOIN ItemCompra i ON i.IdCompra = c.Id
                     WHERE c.IdPlano = :p_compra_meses
                       AND i.DataAdquirido IS NOT NULL AND i.QuantidadeAdquirida > 0
                 ) meses
                 LEFT JOIN Orcamento o
                   ON o.IdPlano = :p_orcamento
                  AND o.Ano = meses.Ano AND o.Mes = meses.Mes
                 LEFT JOIN (
                     SELECT YEAR(i.DataAdquirido) AS Ano,
                            MONTH(i.DataAdquirido) AS Mes,
                            SUM(i.QuantidadeAdquirida * i.PrecoUnitario) AS Gasto
                     FROM Compra c
                     JOIN ItemCompra i ON i.IdCompra = c.Id
                     WHERE c.IdPlano = :p_gasto
                       AND i.DataAdquirido IS NOT NULL AND i.QuantidadeAdquirida > 0
                     GROUP BY YEAR(i.DataAdquirido), MONTH(i.DataAdquirido)
                 ) g ON g.Ano = meses.Ano AND g.Mes = meses.Mes
                 ORDER BY meses.Ano DESC, meses.Mes DESC'
            );
            $stmt->execute([
                ':p_orc_meses' => $idPlano,
                ':p_compra_meses' => $idPlano,
                ':p_orcamento' => $idPlano,
                ':p_gasto' => $idPlano,
            ]);
            sucesso(['dados' => $stmt->fetchAll()]);

        case 'compras':
            // Compras fechadas com % de artigos previstos e não previstos
            $stmt = $pdo->prepare(
                "SELECT c.Id, c.Nome, c.DataFechada,
                        COUNT(i.Id) AS TotalItens,
                        COALESCE(SUM(i.Tipo = 'P'), 0) AS Previstos,
                        COALESCE(SUM(i.Tipo = 'N'), 0) AS NaoPrevistos
                 FROM Compra c
                 LEFT JOIN ItemCompra i ON i.IdCompra = c.Id
                 WHERE c.Fechada = 1 AND c.IdPlano = :p
                 GROUP BY c.Id, c.Nome, c.DataFechada
                 ORDER BY c.DataFechada DESC"
            );
            $stmt->execute([':p' => $idPlano]);
            $linhas = $stmt->fetchAll();

            foreach ($linhas as &$l) {
                $total = (int) $l['TotalItens'];
                $l['PercPrevistos']    = $total > 0 ? round($l['Previstos'] * 100 / $total, 1) : 0;
                $l['PercNaoPrevistos'] = $total > 0 ? round($l['NaoPrevistos'] * 100 / $total, 1) : 0;
            }
            unset($l);
            sucesso(['dados' => $linhas]);

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e);
}
