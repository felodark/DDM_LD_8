<?php
require_once __DIR__ . "/../includes/funcoes.php";

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);

    switch ($d["acao"] ?? "") {
        case "listar":
            $sql = "SELECT a.Id, a.Nome, a.IdTipoArtigo, a.IdPlano, t.Nome AS TipoArtigo,
                           a.DataCriacao, a.DataAlterado,
                           uc.Nome AS CriadoPor, ua.Nome AS AlteradoPor
                    FROM Artigo a
                    JOIN TipoArtigo t ON t.Id = a.IdTipoArtigo
                    LEFT JOIN Utilizador uc ON uc.Id = a.IdCriadoPor
                    LEFT JOIN Utilizador ua ON ua.Id = a.IdAlteradoPor
                    WHERE a.IdPlano = :p
                       OR (a.IdPlano IS NULL AND a.IdCriadoPor IN (
                           SELECT IdUtilizador FROM UtilizadorPlano WHERE IdPlano = :p2
                       ))";
            $params = [":p" => $idPlano, ":p2" => $idPlano];
            if (!empty($d["idTipo"])) {
                $sql .= " AND a.IdTipoArtigo = :t";
                $params[":t"] = inteiroObrigatorio($d, "idTipo", "Tipo de artigo");
            }
            $stmt = $pdo->prepare($sql . " ORDER BY t.Nome, a.Nome");
            $stmt->execute($params);
            $dados = $stmt->fetchAll();
            foreach ($dados as &$artigo) {
                // Todos os registos devolvidos pertencem a membros do plano → editáveis
                $artigo["OrigemCatalogo"] = "plano";
                $artigo["PodeEditar"] = 1;
            }
            unset($artigo);
            sucesso(["dados" => $dados]);
            break;

        case "criar":
            $nome = textoObrigatorio($d, "nome", 100, "Nome");
            $tipo = inteiroObrigatorio($d, "idTipoArtigo", "Tipo de artigo");
            $stmt = $pdo->prepare(
                "SELECT 1 FROM TipoArtigo
                 WHERE Id = :t
                   AND (
                       IdPlano = :p
                       OR EXISTS (
                           SELECT 1
                           FROM UtilizadorPlano up_membro
                           WHERE up_membro.IdPlano = :p_membros
                             AND up_membro.IdUtilizador = TipoArtigo.IdCriadoPor
                       )
                   )"
            );
            $stmt->execute([":t" => $tipo, ":p" => $idPlano, ":p_membros" => $idPlano]);
            if (!$stmt->fetchColumn()) {
                erro("Escolhe um tipo de artigo deste plano.", 400);
            }
            $pdo->prepare(
                "INSERT INTO Artigo (Nome, IdTipoArtigo, IdCriadoPor, DataCriacao, IdPlano)
                 VALUES (:n, :t, :u, NOW(), :p)"
            )->execute([":n" => $nome, ":t" => $tipo, ":u" => $idUtilizador, ":p" => $idPlano]);
            sucesso(["id" => (int) $pdo->lastInsertId()]);
            break;

        case "atualizar":
            $id   = inteiroObrigatorio($d, "id", "Id");
            $nome = textoObrigatorio($d, "nome", 100, "Nome");
            $tipo = inteiroObrigatorio($d, "idTipoArtigo", "Tipo de artigo");
            $stmt = $pdo->prepare("SELECT 1 FROM Artigo WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)");
            $stmt->execute([":id" => $id, ":p" => $idPlano]);
            if (!$stmt->fetchColumn()) {
                erro("Este artigo não pertence ao teu plano e não pode ser alterado.", 403);
            }
            $stmt = $pdo->prepare(
                "SELECT 1 FROM TipoArtigo
                 WHERE Id = :t
                   AND (
                       IdPlano = :p
                       OR EXISTS (
                           SELECT 1
                           FROM UtilizadorPlano up_membro
                           WHERE up_membro.IdPlano = :p_membros
                             AND up_membro.IdUtilizador = TipoArtigo.IdCriadoPor
                       )
                   )"
            );
            $stmt->execute([":t" => $tipo, ":p" => $idPlano, ":p_membros" => $idPlano]);
            if (!$stmt->fetchColumn()) {
                erro("Escolhe um tipo de artigo deste plano.", 400);
            }
            $stmt = $pdo->prepare(
                "UPDATE Artigo
                 SET Nome = :n, IdTipoArtigo = :t, IdAlteradoPor = :u, DataAlterado = NOW()
                 WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)"
            );
            $stmt->execute([":n" => $nome, ":t" => $tipo, ":u" => $idUtilizador, ":id" => $id, ":p" => $idPlano]);
            sucesso();
            break;

        case "apagar":
            $id = inteiroObrigatorio($d, "id", "Id");
            $stmt = $pdo->prepare("DELETE FROM Artigo WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)");
            $stmt->execute([":id" => $id, ":p" => $idPlano]);
            if (!$stmt->rowCount()) {
                erro("Este artigo não pertence ao teu plano e não pode ser apagado.", 403);
            }
            sucesso();
            break;

        default:
            erro("Ação inválida.");
    }
} catch (Throwable $e) {
    if ($e instanceof PDOException
        && (int) ($e->errorInfo[1] ?? 0) === 1054
        && stripos($e->getMessage(), "IdPlano") !== false) {
        error_log("Falta executar bd/migracao_catalogo_por_plano.sql.");
        erro("A base de dados ainda não foi atualizada para separar artigos por plano. Executa bd/migracao_catalogo_por_plano.sql no phpMyAdmin.", 500);
    }
    tratarExcecao($e, "Já existe um artigo com esse nome.");
}
