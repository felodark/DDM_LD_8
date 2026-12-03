<?php
require_once __DIR__ . '/../includes/funcoes.php';

[$idUtilizador, $d] = iniciarApi();

/** Quantidade prevista tem de ser um inteiro positivo, também validado no servidor. */
function quantidadePrevistaObrigatoria(array $dados): int
{
    $bruto = $dados['quantidadePrevista'] ?? null;
    if (is_string($bruto)) {
        $bruto = trim($bruto);
    }
    $valor = filter_var($bruto, FILTER_VALIDATE_INT);
    if ($valor === false || $valor < 1) {
        erro('A quantidade prevista tem de ser um número inteiro superior a 0.');
    }
    return $valor;
}

/** Devolve o item e garante que a compra a que pertence está aberta. */
function obterItemDeCompraAberta(PDO $pdo, int $idItem, int $idUtilizador): array
{
    $stmt = $pdo->prepare('SELECT * FROM ItemCompra WHERE Id = :id');
    $stmt->execute([':id' => $idItem]);
    $item = $stmt->fetch();
    if (!$item) {
        erro('Item não encontrado.', 404);
    }
    obterCompraAberta($pdo, (int) $item['IdCompra'], $idUtilizador);
    return $item;
}

/** Permite usar artigos do plano ativo ou criados por membros desse plano. */
function validarArtigoDoPlano(PDO $pdo, int $idArtigo, int $idUtilizador): void
{
    $idPlano = obterIdPlano($pdo, $idUtilizador);
    $stmt = $pdo->prepare(
        'SELECT 1 FROM Artigo
         WHERE Id = :a
           AND (
               IdPlano = :p
               OR EXISTS (
                   SELECT 1
                   FROM UtilizadorPlano up_membro
                   WHERE up_membro.IdPlano = :p_membros
                     AND up_membro.IdUtilizador = Artigo.IdCriadoPor
               )
           )'
    );
    $stmt->execute([':a' => $idArtigo, ':p' => $idPlano, ':p_membros' => $idPlano]);
    if (!$stmt->fetchColumn()) {
        erro('Este artigo pertence a outro plano.', 403);
    }
}

try {
    $pdo = ligarBD();

    switch ($d['acao'] ?? '') {
        case 'listar':
            $idCompra = inteiroObrigatorio($d, 'idCompra', 'Compra');
            $stmt = $pdo->prepare(
                'SELECT i.Id, i.IdArtigo, a.Nome AS Artigo, a.IdTipoArtigo, t.Nome AS TipoArtigo,
                        i.Tipo, i.QuantidadeAdquirida, i.PrecoUnitario,
                        p.QuantidadePrevista, n.Observacoes
                 FROM ItemCompra i
                 JOIN Artigo a ON a.Id = i.IdArtigo
                 JOIN TipoArtigo t ON t.Id = a.IdTipoArtigo
                 LEFT JOIN ItemCompraPrevisto p ON p.Id = i.Id
                 LEFT JOIN ItemCompraNaoPrevisto n ON n.Id = i.Id
                 WHERE i.IdCompra = :c
                 ORDER BY i.Tipo DESC, t.Nome, a.Nome'
            );
            // Listar é só leitura: serve para compras abertas e fechadas.
            $idPlano = obterIdPlano($pdo, $idUtilizador);
            $chk = $pdo->prepare('SELECT Id FROM Compra WHERE Id = :id AND IdPlano = :p');
            $chk->execute([':id' => $idCompra, ':p' => $idPlano]);
            if (!$chk->fetch()) {
                erro('Compra não encontrada.', 404);
            }
            $stmt->execute([':c' => $idCompra]);
            sucesso(['dados' => $stmt->fetchAll()]);

        case 'adicionarPrevisto':
            // Planeamento: artigo + quantidade prevista (ainda não comprado)
            $idCompra = inteiroObrigatorio($d, 'idCompra', 'Compra');
            $idArtigo = inteiroObrigatorio($d, 'idArtigo', 'Artigo');
            $qtdPrev  = quantidadePrevistaObrigatoria($d);
            obterCompraAberta($pdo, $idCompra, $idUtilizador);
            validarArtigoDoPlano($pdo, $idArtigo, $idUtilizador);

            $pdo->beginTransaction();
            $pdo->prepare(
                "INSERT INTO ItemCompra
                    (IdCompra, IdArtigo, Tipo, QuantidadeAdquirida, PrecoUnitario, DataAdquirido)
                 VALUES (:c, :a, 'P', 0, 0, NULL)"
            )
                ->execute([':c' => $idCompra, ':a' => $idArtigo]);
            $idItem = (int) $pdo->lastInsertId();
            $pdo->prepare('INSERT INTO ItemCompraPrevisto (Id, QuantidadePrevista) VALUES (:i, :q)')
                ->execute([':i' => $idItem, ':q' => $qtdPrev]);
            marcarCompraAlterada($pdo, $idCompra, $idUtilizador);
            $pdo->commit();
            sucesso(['id' => $idItem]);

        case 'atualizarPrevisto':
            $idItem  = inteiroObrigatorio($d, 'id', 'Item');
            $qtdPrev = quantidadePrevistaObrigatoria($d);
            $item = obterItemDeCompraAberta($pdo, $idItem, $idUtilizador);
            if ($item['Tipo'] !== 'P') {
                erro('Só os itens previstos têm quantidade prevista.');
            }
            $pdo->prepare('UPDATE ItemCompraPrevisto SET QuantidadePrevista = :q WHERE Id = :i')
                ->execute([':q' => $qtdPrev, ':i' => $idItem]);
            marcarCompraAlterada($pdo, (int) $item['IdCompra'], $idUtilizador);
            sucesso();

        case 'remover':
            $idItem = inteiroObrigatorio($d, 'id', 'Item');
            $item = obterItemDeCompraAberta($pdo, $idItem, $idUtilizador);
            $pdo->prepare('DELETE FROM ItemCompra WHERE Id = :i')->execute([':i' => $idItem]);
            marcarCompraAlterada($pdo, (int) $item['IdCompra'], $idUtilizador);
            sucesso();

        case 'registarAquisicao':
            // Modo Compra: quantidade adquirida e preço unitário (0 = ainda não comprado)
            $idItem = inteiroObrigatorio($d, 'id', 'Item');
            $qtd    = quantidadeInteiraObrigatoria($d, 'quantidadeAdquirida', 'quantidade adquirida');
            $preco  = decimalObrigatorio($d, 'precoUnitario', 'Preço unitário');
            $item = obterItemDeCompraAberta($pdo, $idItem, $idUtilizador);
            $pdo->prepare('UPDATE ItemCompra SET QuantidadeAdquirida = :q, PrecoUnitario = :p, DataAdquirido = IF(:adquirida > 0, NOW(), NULL) WHERE Id = :i')
                ->execute([':q' => $qtd, ':p' => $preco, ':adquirida' => $qtd, ':i' => $idItem]);
            marcarCompraAlterada($pdo, (int) $item['IdCompra'], $idUtilizador);
            sucesso();

        case 'adicionarNaoPrevisto':
            // Item não previsto entra logo como adquirido
            $idCompra = inteiroObrigatorio($d, 'idCompra', 'Compra');
            $idArtigo = inteiroObrigatorio($d, 'idArtigo', 'Artigo');
            $qtd      = quantidadeInteiraObrigatoria($d, 'quantidadeAdquirida', 'quantidade adquirida', 1);
            $preco    = decimalObrigatorio($d, 'precoUnitario', 'Preço unitário');
            $obs      = trim((string) ($d['observacoes'] ?? ''));
            if (mb_strlen($obs) > 500) {
                erro('As observações não podem ter mais de 500 caracteres.');
            }
            obterCompraAberta($pdo, $idCompra, $idUtilizador);
            validarArtigoDoPlano($pdo, $idArtigo, $idUtilizador);

            $pdo->beginTransaction();
            $pdo->prepare(
                "INSERT INTO ItemCompra (IdCompra, IdArtigo, Tipo, QuantidadeAdquirida, PrecoUnitario, DataAdquirido)
                 VALUES (:c, :a, 'N', :q, :p, NOW())"
            )->execute([':c' => $idCompra, ':a' => $idArtigo, ':q' => $qtd, ':p' => $preco]);
            $idItem = (int) $pdo->lastInsertId();
            $pdo->prepare('INSERT INTO ItemCompraNaoPrevisto (Id, Observacoes) VALUES (:i, :o)')
                ->execute([':i' => $idItem, ':o' => $obs === '' ? null : $obs]);
            marcarCompraAlterada($pdo, $idCompra, $idUtilizador);
            $pdo->commit();
            sucesso(['id' => $idItem]);

        default:
            erro('Ação inválida.');
    }
} catch (Throwable $e) {
    tratarExcecao(
        $e,
        'Este artigo já está nesta compra. Se estava previsto, '
        . 'regista a quantidade e o preço nesse item.'
    );
}
