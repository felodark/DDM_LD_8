<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);
    $hoje = $pdo->query('SELECT YEAR(CURDATE()) AS ano, MONTH(CURDATE()) AS mes, DAY(CURDATE()) AS dia')->fetch();

    switch ($d['acao'] ?? '') {
        case 'orcamento':
            // Sugestão = média dos orçamentos dos (até) 3 meses mais recentes, mês atual incluído
            $stmt = $pdo->prepare(
                'SELECT Ano, Mes, Valor FROM Orcamento
                 WHERE IdPlano = :p AND (Ano * 12 + Mes) <= :atual
                 ORDER BY Ano DESC, Mes DESC
                 LIMIT 3'
            );
            $stmt->execute([
                ':p' => $idPlano,
                ':atual' => $hoje['ano'] * 12 + $hoje['mes'],
            ]);
            $base = $stmt->fetchAll();

            $proximoMes = $hoje['mes'] == 12 ? 1 : $hoje['mes'] + 1;
            $proximoAno = $hoje['mes'] == 12 ? $hoje['ano'] + 1 : $hoje['ano'];

            if (!$base) {
                sucesso(['sugestao' => null, 'base' => [], 'ano' => (int) $proximoAno, 'mes' => (int) $proximoMes]);
            }
            $soma = array_sum(array_map(fn($o) => (float) $o['Valor'], $base));
            sucesso([
                'sugestao' => round($soma / count($base), 2),
                'base'     => $base,
                'ano'      => (int) $proximoAno,
                'mes'      => (int) $proximoMes,
            ]);

        case 'lista':
            // Semana atual do mês (1 a 4; os dias 29-31 contam para a 4.ª)
            $semana = min(4, (int) ceil($hoje['dia'] / 7));

            // Compras feitas nessa mesma semana, em meses anteriores
            $filtro = "(YEAR(c.DataCriacao) * 12 + MONTH(c.DataCriacao)) < (YEAR(CURDATE()) * 12 + MONTH(CURDATE()))
                       AND LEAST(4, CEIL(DAY(c.DataCriacao) / 7)) = :semana
                       AND c.IdPlano = :p";

            $stmt = $pdo->prepare("SELECT COUNT(*) FROM Compra c WHERE $filtro");
            $stmt->execute([':semana' => $semana, ':p' => $idPlano]);
            $totalCompras = (int) $stmt->fetchColumn();

            $artigos = [];
            if ($totalCompras > 0) {
                $stmt = $pdo->prepare(
                    "SELECT a.Id AS IdArtigo, a.Nome AS Artigo, t.Nome AS TipoArtigo,
                            COUNT(DISTINCT i.IdCompra) AS Vezes,
                            AVG(COALESCE(p.QuantidadePrevista, i.QuantidadeAdquirida)) AS Quantidade
                     FROM Compra c
                     JOIN ItemCompra i ON i.IdCompra = c.Id
                     JOIN Artigo a ON a.Id = i.IdArtigo
                     JOIN TipoArtigo t ON t.Id = a.IdTipoArtigo
                     LEFT JOIN ItemCompraPrevisto p ON p.Id = i.Id
                     WHERE $filtro
                     GROUP BY a.Id, a.Nome, t.Nome
                     ORDER BY Vezes DESC, a.Nome"
                );
                $stmt->execute([':semana' => $semana, ':p' => $idPlano]);
                // Só sugere artigos presentes em, pelo menos, metade das compras dessa semana
                foreach ($stmt->fetchAll() as $linha) {
                    if ($linha['Vezes'] * 2 >= $totalCompras) {
                        $linha['Quantidade'] = round((float) $linha['Quantidade'], 2);
                        $artigos[] = $linha;
                    }
                }
            }
            sucesso(['semana' => $semana, 'totalCompras' => $totalCompras, 'dados' => $artigos]);

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e);
}
