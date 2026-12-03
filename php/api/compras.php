<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

function consultaCompras(string $where = ''): string
{
    return "SELECT c.Id, c.Nome, c.DataCriacao, uc.Nome AS CriadoPor,
                   c.DataAlterado, ua.Nome AS AlteradoPor,
                   c.Fechada, c.DataFechada, uf.Nome AS FechadaPor,
                   (SELECT COUNT(*) FROM ItemCompra i WHERE i.IdCompra = c.Id) AS TotalItens,
                   (SELECT COALESCE(SUM(i.QuantidadeAdquirida * i.PrecoUnitario), 0)
                      FROM ItemCompra i WHERE i.IdCompra = c.Id) AS Gasto
            FROM Compra c
            JOIN Utilizador uc ON uc.Id = c.IdCriadoPor
            LEFT JOIN Utilizador ua ON ua.Id = c.IdAlteradoPor
            LEFT JOIN Utilizador uf ON uf.Id = c.IdFechadaPor
            $where
            ORDER BY c.DataCriacao DESC, c.Id DESC";
}

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);

    switch ($d['acao'] ?? '') {
        case 'listar':
            // estado: 'abertas', 'fechadas' ou qualquer outro valor = todas
            $estado = $d['estado'] ?? '';
            $where = 'WHERE c.IdPlano = :p';
            if ($estado === 'abertas') {
                $where .= ' AND c.Fechada = 0';
            } elseif ($estado === 'fechadas') {
                $where .= ' AND c.Fechada = 1';
            }
            $stmt = $pdo->prepare(consultaCompras($where));
            $stmt->execute([':p' => $idPlano]);
            sucesso(['dados' => $stmt->fetchAll()]);

        case 'obter':
            $id = inteiroObrigatorio($d, 'id', 'Id');
            $stmt = $pdo->prepare(consultaCompras('WHERE c.Id = :id AND c.IdPlano = :p'));
            $stmt->execute([':id' => $id, ':p' => $idPlano]);
            $compra = $stmt->fetch();
            if (!$compra) {
                erro('Compra não encontrada.', 404);
            }
            sucesso(['compra' => $compra]);

        case 'criar':
            $nome = textoObrigatorio($d, 'nome', 100, 'Nome');
            // É obrigatório ter orçamento definido para o mês atual do plano.
            if (obterOrcamentoMesAtual($pdo, $idPlano) === null) {
                erro(
                    'Não existe orçamento para o mês atual deste plano. '
                    . 'Cria o orçamento antes de criar uma compra.',
                    409
                );
            }
            $pdo->prepare('INSERT INTO Compra (Nome, IdCriadoPor, IdPlano) VALUES (:n, :u, :p)')
                ->execute([':n' => $nome, ':u' => $idUtilizador, ':p' => $idPlano]);
            sucesso(['id' => (int) $pdo->lastInsertId()]);

        case 'atualizar':
            $id   = inteiroObrigatorio($d, 'id', 'Id');
            $nome = textoObrigatorio($d, 'nome', 100, 'Nome');
            obterCompraAberta($pdo, $id, $idUtilizador);
            $pdo->prepare('UPDATE Compra SET Nome = :n WHERE Id = :id')
                ->execute([':n' => $nome, ':id' => $id]);
            marcarCompraAlterada($pdo, $id, $idUtilizador);
            sucesso();

        case 'apagar':
            $id = inteiroObrigatorio($d, 'id', 'Id');
            obterCompraAberta($pdo, $id, $idUtilizador);
            $pdo->prepare('DELETE FROM Compra WHERE Id = :id')->execute([':id' => $id]);
            sucesso();

        case 'fechar':
            // Regista a data/hora do fecho e quem fechou
            $id = inteiroObrigatorio($d, 'id', 'Id');
            obterCompraAberta($pdo, $id, $idUtilizador);

            // Só é possível fechar se existir orçamento definido para o mês atual do plano.
            $orcamento = obterOrcamentoMesAtual($pdo, $idPlano);
            if ($orcamento === null) {
                erro(
                    'Não existe orçamento para o mês atual deste plano. '
                    . 'Cria o orçamento antes de fechar a compra.',
                    409
                );
            }

            // Aviso (bloqueio) se o total da compra ultrapassar o orçamento disponível.
            $gasto = obterGastoMesAtual($pdo, $idPlano);
            if ($gasto > $orcamento) {
                erro(
                    'O orçamento do mês atual foi ultrapassado em '
                    . number_format($gasto - $orcamento, 2, ',', '.')
                    . ' €. Não podes fechar a compra até ajustares o orçamento ou os itens.',
                    409
                );
            }

            $pdo->prepare(
                'UPDATE Compra
                 SET Fechada = 1, IdFechadaPor = :f, DataFechada = NOW(),
                     IdAlteradoPor = :a, DataAlterado = NOW()
                 WHERE Id = :id'
            )->execute([':f' => $idUtilizador, ':a' => $idUtilizador, ':id' => $id]);
            sucesso();

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao($e);
}
