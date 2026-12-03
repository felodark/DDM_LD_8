<?php
require_once __DIR__ . "/../includes/funcoes.php";

[$idUtilizador, $d] = iniciarApi();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);

    switch ($d["acao"] ?? "") {
        case "listar":
            $stmt = $pdo->prepare(
                "SELECT t.Id, t.Nome, t.DataCriacao, t.DataAlterado, t.IdPlano,
                        uc.Nome AS CriadoPor, ua.Nome AS AlteradoPor
                 FROM TipoArtigo t
                 LEFT JOIN Utilizador uc ON uc.Id = t.IdCriadoPor
                 LEFT JOIN Utilizador ua ON ua.Id = t.IdAlteradoPor
                 WHERE t.IdPlano = :p
                    OR (t.IdPlano IS NULL AND t.IdCriadoPor IN (
                        SELECT IdUtilizador FROM UtilizadorPlano WHERE IdPlano = :p2
                    ))
                 ORDER BY t.Nome"
            );
            $stmt->execute([":p" => $idPlano, ":p2" => $idPlano]);
            $dados = $stmt->fetchAll();
            foreach ($dados as &$tipo) {
                // Todos os registos devolvidos pertencem a membros do plano → editáveis
                $tipo["OrigemCatalogo"] = "plano";
                $tipo["PodeEditar"] = 1;
                $tipo["NomeParaSelect"] = $tipo["Nome"];
            }
            unset($tipo);
            sucesso(["dados" => $dados]);
            break;

        case "criar":
            $nome = textoObrigatorio($d, "nome", 100, "Nome");
            $pdo->prepare(
                "INSERT INTO TipoArtigo (Nome, IdCriadoPor, DataCriacao, IdPlano)
                 VALUES (:n, :u, NOW(), :p)"
            )->execute([":n" => $nome, ":u" => $idUtilizador, ":p" => $idPlano]);
            sucesso(["id" => (int) $pdo->lastInsertId()]);
            break;

        case "atualizar":
            $id   = inteiroObrigatorio($d, "id", "Id");
            $nome = textoObrigatorio($d, "nome", 100, "Nome");
            $stmt = $pdo->prepare("SELECT 1 FROM TipoArtigo WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)");
            $stmt->execute([":id" => $id, ":p" => $idPlano]);
            if (!$stmt->fetchColumn()) {
                erro("Este tipo não pertence ao teu plano e não pode ser alterado.", 403);
            }
            $pdo->prepare(
                "UPDATE TipoArtigo
                 SET Nome = :n, IdAlteradoPor = :u, DataAlterado = NOW()
                 WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)"
            )->execute([":n" => $nome, ":u" => $idUtilizador, ":id" => $id, ":p" => $idPlano]);
            sucesso();
            break;

        case "apagar":
            $id = inteiroObrigatorio($d, "id", "Id");
            $stmt = $pdo->prepare("DELETE FROM TipoArtigo WHERE Id = :id AND (IdPlano = :p OR IdPlano IS NULL)");
            $stmt->execute([":id" => $id, ":p" => $idPlano]);
            if (!$stmt->rowCount()) {
                erro("Este tipo não pertence ao teu plano e não pode ser apagado.", 403);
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
    tratarExcecao($e, "Já existe um tipo de artigo com esse nome.");
}
