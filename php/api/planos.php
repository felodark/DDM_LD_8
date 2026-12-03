<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();

    switch ($d['acao'] ?? '') {
        case 'listar':
            $stmt = $pdo->prepare(
                'SELECT p.Id, p.Nome, p.Partilhado, p.IdCriadoPor,
                        CASE
                            WHEN p.IdCriadoPor = :u_owner THEN 1
                            WHEN p.IdCriadoPor IS NULL
                                 AND p.Partilhado = 0
                                 AND (
                                     SELECT COUNT(*)
                                     FROM UtilizadorPlano up_solo
                                     WHERE up_solo.IdPlano = p.Id
                                 ) = 1
                            THEN 1
                            ELSE 0
                        END AS PodeApagar
                 FROM UtilizadorPlano up
                 JOIN Plano p ON p.Id = up.IdPlano
                 WHERE up.IdUtilizador = :u AND p.DataEliminacao IS NULL
                 ORDER BY p.Nome, p.Id'
            );
            $stmt->execute([':u_owner' => $idUtilizador, ':u' => $idUtilizador]);
            $planos = $stmt->fetchAll();

            if ($planos) {
                $idsPlanosLista = array_map(static fn($plano) => (int) $plano['Id'], $planos);
                $marcadores = implode(',', array_fill(0, count($idsPlanosLista), '?'));
                $stmtMembros = $pdo->prepare(
                    "SELECT up.IdPlano,
                            CASE WHEN u.Ativo = 1 THEN u.Nome ELSE 'Conta apagada' END AS Nome
                     FROM UtilizadorPlano up
                     JOIN Utilizador u ON u.Id = up.IdUtilizador
                     WHERE up.IdPlano IN ($marcadores)
                       AND (u.Ativo = 1 OR u.Nome = 'Conta apagada')
                     ORDER BY u.Ativo DESC, u.Nome"
                );
                $stmtMembros->execute($idsPlanosLista);
                $membrosPorPlano = [];
                foreach ($stmtMembros->fetchAll() as $membro) {
                    $membrosPorPlano[(int) $membro['IdPlano']][] = ['Nome' => $membro['Nome']];
                }
                foreach ($planos as &$plano) {
                    $plano['Membros'] = $membrosPorPlano[(int) $plano['Id']] ?? [];
                }
                unset($plano);
            }

            $selecionado = isset($_SESSION['plano_id']) ? (int) $_SESSION['plano_id'] : 0;
            $idsPlanos = array_map(static fn($p) => (int) $p['Id'], $planos);
            if (!$planos) {
                unset($_SESSION['plano_id']);
                $selecionado = null;
            } elseif (!in_array($selecionado, $idsPlanos, true)) {
                unset($_SESSION['plano_id']);
                $selecionado = null;
            }
            $stmt = $pdo->prepare(
                "SELECT cp.Id AS IdConvite, p.Id AS IdPlano, p.Nome AS NomePlano,
                        u.Nome AS ConvidadoPor, criador.Nome AS CriadoPor,
                        cp.DataCriacao
                 FROM ConvitePlano cp
                 JOIN Plano p ON p.Id = cp.IdPlano
                 JOIN Utilizador u ON u.Id = cp.IdConvidadoPor
                 LEFT JOIN Utilizador criador ON criador.Id = p.IdCriadoPor
                 WHERE cp.IdUtilizador = :u AND cp.Estado = 'Pendente'
                   AND p.DataEliminacao IS NULL
                 ORDER BY cp.DataCriacao DESC"
            );
            $stmt->execute([':u' => $idUtilizador]);
            $convites = $stmt->fetchAll();
            sucesso(['dados' => $planos, 'idSelecionado' => $selecionado, 'convites' => $convites]);

        case 'selecionar':
            $idPlano = inteiroObrigatorio($d, 'idPlano', 'Plano');
            $stmt = $pdo->prepare(
                'SELECT 1 FROM UtilizadorPlano up
                 JOIN Plano p ON p.Id = up.IdPlano
                 WHERE up.IdUtilizador = :u AND up.IdPlano = :p
                   AND p.DataEliminacao IS NULL'
            );
            $stmt->execute([':u' => $idUtilizador, ':p' => $idPlano]);
            if (!$stmt->fetchColumn()) {
                erro('Não tens acesso a esse plano.', 403);
            }
            $_SESSION['plano_id'] = $idPlano;
            sucesso(['idPlano' => $idPlano]);

        case 'dados':
            $idPlano = isset($_SESSION['plano_id']) ? (int) $_SESSION['plano_id'] : 0;
            $plano = null;
            if ($idPlano > 0) {
                $stmt = $pdo->prepare(
                    'SELECT p.Id, p.Nome, p.Partilhado, p.IdCriadoPor,
                            CASE
                                WHEN p.IdCriadoPor = :u_owner THEN 1
                                WHEN p.IdCriadoPor IS NULL
                                     AND p.Partilhado = 0
                                     AND (
                                         SELECT COUNT(*)
                                         FROM UtilizadorPlano up_solo
                                         WHERE up_solo.IdPlano = p.Id
                                     ) = 1
                                THEN 1
                                ELSE 0
                            END AS PodeApagar
                     FROM UtilizadorPlano up
                     JOIN Plano p ON p.Id = up.IdPlano
                     WHERE up.IdUtilizador = :u AND up.IdPlano = :p
                       AND p.DataEliminacao IS NULL'
                );
                $stmt->execute([
                    ':u_owner' => $idUtilizador,
                    ':u' => $idUtilizador,
                    ':p' => $idPlano,
                ]);
                $plano = $stmt->fetch() ?: null;
            }

            $membros = [];
            if ($plano) {
                $stmt = $pdo->prepare(
                    "SELECT u.Id,
                            CASE WHEN u.Ativo = 1 THEN u.Nome ELSE 'Conta apagada' END AS Nome,
                            CASE WHEN u.Ativo = 1 THEN u.Username ELSE NULL END AS Username
                     FROM UtilizadorPlano up
                     JOIN Utilizador u ON u.Id = up.IdUtilizador
                     WHERE up.IdPlano = :p
                       AND (u.Ativo = 1 OR u.Nome = 'Conta apagada')
                     ORDER BY u.Ativo DESC, u.Nome"
                );
                $stmt->execute([':p' => (int) $plano['Id']]);
                $membros = $stmt->fetchAll();
            }

            $stmt = $pdo->prepare(
                'SELECT Id, Nome, Username
                 FROM Utilizador
                 WHERE Id <> :u AND Ativo = 1
                 ORDER BY Nome'
            );
            $stmt->execute([':u' => $idUtilizador]);
            sucesso([
                'plano' => $plano,
                'membros' => $membros,
                'utilizadores' => $stmt->fetchAll(),
            ]);

        case 'criar':
            $nome = textoObrigatorio($d, 'nome', 100, 'Nome do plano');
            $tipo = (string) ($d['tipo'] ?? '');
            if (!in_array($tipo, ['solitario', 'familiar'], true)) {
                erro('Tipo de plano inválido.');
            }

            $idMembro = null;
            if ($tipo === 'familiar') {
                $idMembro = inteiroObrigatorio($d, 'idMembro', 'Utilizador');
                if ($idMembro === $idUtilizador) {
                    erro('Escolhe outro utilizador para o plano familiar.');
                }
            }

            $pdo->beginTransaction();

            if ($idMembro !== null) {
                $stmt = $pdo->prepare('SELECT Id FROM Utilizador WHERE Id = :id AND Ativo = 1 FOR UPDATE');
                $stmt->execute([':id' => $idMembro]);
                if (!$stmt->fetch()) {
                    erro('O utilizador selecionado não existe ou está inativo.', 404);
                }
            }

            $pdo->prepare(
                'INSERT INTO Plano (Nome, Partilhado, IdCriadoPor)
                 VALUES (:n, :p, :u)'
            )->execute([
                ':n' => $nome,
                ':p' => $tipo === 'familiar' ? 1 : 0,
                ':u' => $idUtilizador,
            ]);
            $idPlano = (int) $pdo->lastInsertId();

            $stmt = $pdo->prepare(
                'INSERT INTO UtilizadorPlano (IdUtilizador, IdPlano) VALUES (:u, :p)'
            );
            $stmt->execute([':u' => $idUtilizador, ':p' => $idPlano]);
            if ($idMembro !== null) {
                $pdo->prepare(
                    "INSERT INTO ConvitePlano (IdPlano, IdUtilizador, IdConvidadoPor, Estado)
                     VALUES (:p, :u, :c, 'Pendente')"
                )->execute([':p' => $idPlano, ':u' => $idMembro, ':c' => $idUtilizador]);
            }

            $pdo->commit();
            sucesso(['id' => $idPlano, 'conviteEnviado' => $idMembro !== null]);

        case 'aceitar_convite':
        case 'recusar_convite':
            $idConvite = inteiroObrigatorio($d, 'idConvite', 'Convite');
            $pdo->beginTransaction();
            $stmt = $pdo->prepare(
                "SELECT cp.Id, cp.IdPlano
                 FROM ConvitePlano cp
                 JOIN Plano p ON p.Id = cp.IdPlano
                 WHERE cp.Id = :i AND cp.IdUtilizador = :u
                   AND cp.Estado = 'Pendente' AND p.DataEliminacao IS NULL
                 FOR UPDATE"
            );
            $stmt->execute([':i' => $idConvite, ':u' => $idUtilizador]);
            $convite = $stmt->fetch();
            if (!$convite) {
                $pdo->rollBack();
                erro('Este convite já não está disponível.', 404);
            }

            if (($d['acao'] ?? '') === 'aceitar_convite') {
                $pdo->prepare(
                    'INSERT IGNORE INTO UtilizadorPlano (IdUtilizador, IdPlano)
                     VALUES (:u, :p)'
                )->execute([':u' => $idUtilizador, ':p' => (int) $convite['IdPlano']]);
                $estado = 'Aceite';
            } else {
                $estado = 'Recusado';
            }
            $pdo->prepare(
                'UPDATE ConvitePlano SET Estado = :e, DataResposta = NOW() WHERE Id = :i'
            )->execute([':e' => $estado, ':i' => $idConvite]);
            $pdo->commit();
            sucesso(['idPlano' => (int) $convite['IdPlano'], 'estado' => $estado]);

        case 'eliminar':
            $idPlano = inteiroObrigatorio($d, 'idPlano', 'Plano');
            $pdo->beginTransaction();
            $stmt = $pdo->prepare(
                'SELECT p.Id FROM Plano p
                 WHERE p.Id = :p AND p.DataEliminacao IS NULL
                   AND (
                       p.IdCriadoPor = :u_owner
                       OR (
                           p.IdCriadoPor IS NULL
                           AND p.Partilhado = 0
                           AND EXISTS (
                               SELECT 1
                               FROM UtilizadorPlano up_membro
                               WHERE up_membro.IdPlano = p.Id
                                 AND up_membro.IdUtilizador = :u_membro
                           )
                           AND (
                               SELECT COUNT(*)
                               FROM UtilizadorPlano up_solo
                               WHERE up_solo.IdPlano = p.Id
                           ) = 1
                       )
                   )
                 FOR UPDATE'
            );
            $stmt->execute([
                ':p' => $idPlano,
                ':u_owner' => $idUtilizador,
                ':u_membro' => $idUtilizador,
            ]);
            if (!$stmt->fetchColumn()) {
                $pdo->rollBack();
                erro('Só o criador pode eliminar este plano.', 403);
            }
            $pdo->prepare(
                'UPDATE Plano
                 SET DataEliminacao = NOW(), IdEliminadoPor = :eliminadoPor
                 WHERE Id = :p AND DataEliminacao IS NULL'
            )->execute([
                ':eliminadoPor' => $idUtilizador,
                ':p' => $idPlano,
            ]);
            $pdo->commit();
            if ((int) ($_SESSION['plano_id'] ?? 0) === $idPlano) {
                unset($_SESSION['plano_id']);
            }
            sucesso();

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    if ($e instanceof PDOException
        && (int) ($e->errorInfo[1] ?? 0) === 1364
        && stripos($e->getMessage(), 'Codigo') !== false) {
        error_log('Falta executar bd/migracao_catalogo_por_plano.sql para desativar o código de adesão.');
        erro('A base de dados ainda exige um código de plano. Executa bd/migracao_catalogo_por_plano.sql no phpMyAdmin.', 500);
    }
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($e instanceof PDOException && (int) ($e->errorInfo[1] ?? 0) === 1146) {
        error_log('A tabela UtilizadorPlano não existe ou está inacessível.');
        erro('Não foi possível carregar os planos: falta a tabela de associação UtilizadorPlano.', 500);
    }
    tratarExcecao($e, 'Não foi possível criar o plano. Verifica se o nome já existe.');
}
