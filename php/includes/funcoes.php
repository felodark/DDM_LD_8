<?php
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/auth.php';

/**
 * Permite que as contas normais continuem a usar a aplicação caso ainda não
 * tenha sido aplicada a migração que adiciona o tipo de conta administrativa.
 */
function utilizadorTemTipoConta(PDO $pdo): bool
{
    static $temColuna = null;
    if ($temColuna === null) {
        $stmt = $pdo->query("SHOW COLUMNS FROM Utilizador LIKE 'TipoConta'");
        $temColuna = (bool) $stmt->fetch();
    }
    return $temColuna;
}

/**
 * Início de cada API protegida: valida método e sessão.
 * Devolve [idUtilizador, dadosRecebidosEmJson].
 */
function iniciarApi(bool $apenasUtilizadorNormal = true): array
{
    iniciarSessao();
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        responderJson(['ok' => false, 'erro' => 'Método não permitido.'], 405);
    }
    $idUtilizador = exigirLogin();
    try {
        $pdo = ligarBD();
        $temTipoConta = utilizadorTemTipoConta($pdo);
        $stmtAtivo = $pdo->prepare(
            'SELECT Ativo' . ($temTipoConta ? ', TipoConta' : '') . '
             FROM Utilizador WHERE Id = :id'
        );
        $stmtAtivo->execute([':id' => $idUtilizador]);
        $conta = $stmtAtivo->fetch();
        if (!$conta || (int) $conta['Ativo'] !== 1) {
            $_SESSION = [];
            session_destroy();
            responderJson(
                ['ok' => false, 'erro' => 'A conta já não está ativa. Inicia sessão novamente.'],
                401
            );
        }
        $tipoConta = $temTipoConta ? $conta['TipoConta'] : 'utilizador';
        if ($apenasUtilizadorNormal && $tipoConta === 'admin') {
            responderJson(['ok' => false, 'erro' => 'Esta conta só pode usar as ferramentas de administração.'], 403);
        }
    } catch (Throwable $e) {
        tratarExcecao($e, 'Não foi possível validar a conta.');
    }
    $dados = json_decode(file_get_contents('php://input'), true);
    return [$idUtilizador, is_array($dados) ? $dados : []];
}

function exigirAdmin(int $idUtilizador): void
{
    $pdo = ligarBD();
    if (!utilizadorTemTipoConta($pdo)) {
        erro('A configuração de administração ainda não foi aplicada à base de dados.', 503);
    }
    $stmt = $pdo->prepare(
        "SELECT 1 FROM Utilizador WHERE Id = :id AND Ativo = 1 AND TipoConta = 'admin'"
    );
    $stmt->execute([':id' => $idUtilizador]);
    if (!$stmt->fetchColumn()) {
        erro('Acesso reservado à administração.', 403);
    }
}

function erro(string $mensagem, int $codigo = 400): void
{
    responderJson(['ok' => false, 'erro' => $mensagem], $codigo);
}

function sucesso(array $extra = []): void
{
    responderJson(['ok' => true] + $extra);
}

/** Trata exceções de forma amigável (nunca mostra erros técnicos ao utilizador). */
function tratarExcecao(Throwable $e, ?string $msgDuplicado = null): void
{
    try {
        $pdo = ligarBD();
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
    } catch (Throwable $ignorado) {
    }

    if ($e instanceof PDOException) {
        $codigo = (int) ($e->errorInfo[1] ?? 0);
        if ($codigo === 1062) {
            erro($msgDuplicado ?? 'Já existe um registo com esses dados.', 409);
        }
        if ($codigo === 1451) {
            erro('Não é possível apagar: o registo está a ser utilizado noutros dados.', 409);
        }
        if ($codigo === 1452) {
            erro('Referência inválida: o registo associado não existe.', 400);
        }
        if ($codigo === 3819 || $codigo === 4025) {
            erro('Os valores indicados violam as regras da base de dados.', 400);
        }
    }

    error_log('Erro na API: ' . $e->getMessage());
    erro('Erro no servidor. Tente novamente mais tarde.', 500);
}

/* ---------- Validação de dados recebidos ---------- */

function textoObrigatorio(array $dados, string $campo, int $max, string $rotulo): string
{
    $valor = trim((string) ($dados[$campo] ?? ''));
    if ($valor === '') {
        erro("O campo \"$rotulo\" é obrigatório.");
    }
    if (mb_strlen($valor) > $max) {
        erro("O campo \"$rotulo\" não pode ter mais de $max caracteres.");
    }
    return $valor;
}

function inteiroObrigatorio(array $dados, string $campo, string $rotulo, int $min = 1, int $max = PHP_INT_MAX): int
{
    $valor = filter_var($dados[$campo] ?? null, FILTER_VALIDATE_INT);
    if ($valor === false || $valor < $min || $valor > $max) {
        erro("Valor inválido para \"$rotulo\".");
    }
    return $valor;
}

function decimalObrigatorio(array $dados, string $campo, string $rotulo, bool $positivo = false): float
{
    $bruto = $dados[$campo] ?? null;
    if (is_string($bruto)) {
        $bruto = str_replace(',', '.', trim($bruto));
    }
    if ($bruto === null || $bruto === '' || !is_numeric($bruto)) {
        erro("Valor inválido para \"$rotulo\".");
    }
    $valor = round((float) $bruto, 2);
    if ($positivo ? $valor <= 0 : $valor < 0) {
        erro($positivo
            ? "O valor de \"$rotulo\" tem de ser superior a 0."
            : "O valor de \"$rotulo\" não pode ser negativo.");
    }
    if ($valor > 99999999) {
        erro("O valor de \"$rotulo\" é demasiado grande.");
    }
    return $valor;
}

/**
 * Quantidades (prevista/adquirida) têm de ser números inteiros.
 * Ex.: 3 -> aceite; 3,5 / 3.5 -> recusado.
 */
function quantidadeInteiraObrigatoria(array $dados, string $campo, string $rotulo, int $minimo = 0): int
{
    $bruto = $dados[$campo] ?? null;
    if (is_string($bruto)) {
        $bruto = trim(str_replace(',', '.', $bruto));
    }
    if ($bruto === null || $bruto === '') {
        erro("Valor inválido para \"$rotulo\".");
    }
    if (!preg_match('/^-?\d+$/', (string) $bruto)) {
        erro("A $rotulo tem de ser um número inteiro (ex.: 3).");
    }
    $valor = (int) $bruto;
    if ($valor < $minimo) {
        erro($minimo === 1
            ? "A $rotulo tem de ser superior a 0."
            : "A $rotulo tem de ser um número inteiro maior ou igual a $minimo.");
    }
    return $valor;
}

/* ---------- Compras ---------- */

/** Devolve a compra se existir e estiver aberta; caso contrário responde com erro. */
function obterCompraAberta(PDO $pdo, int $idCompra, int $idUtilizador): array
{
    $idPlano = obterIdPlano($pdo, $idUtilizador);
    $stmt = $pdo->prepare('SELECT * FROM Compra WHERE Id = :id AND IdPlano = :p');
    $stmt->execute([':id' => $idCompra, ':p' => $idPlano]);
    $compra = $stmt->fetch();
    if (!$compra) {
        erro('Compra não encontrada.', 404);
    }
    if ((int) $compra['Fechada'] === 1) {
        erro('A compra está fechada e não pode ser alterada.', 409);
    }
    return $compra;
}

/** Regista quem e quando alterou a compra. */
function marcarCompraAlterada(PDO $pdo, int $idCompra, int $idUtilizador): void
{
    $pdo->prepare('UPDATE Compra SET DataAlterado = NOW(), IdAlteradoPor = :u WHERE Id = :id')
        ->execute([':u' => $idUtilizador, ':id' => $idCompra]);
}

/** Devolve o plano do utilizador. Consulta sempre a BD, para refletir mudanças de plano. */
function obterIdPlano(PDO $pdo, int $idUtilizador): int
{
    $idPlano = isset($_SESSION['plano_id']) ? (int) $_SESSION['plano_id'] : 0;
    if ($idPlano < 1) {
        erro('Seleciona primeiro um plano na página inicial.', 409);
    }

    $stmt = $pdo->prepare(
        'SELECT 1
         FROM UtilizadorPlano up
         JOIN Plano p ON p.Id = up.IdPlano
         WHERE up.IdUtilizador = :u AND up.IdPlano = :p
           AND p.DataEliminacao IS NULL'
    );
    $stmt->execute([':u' => $idUtilizador, ':p' => $idPlano]);
    if (!$stmt->fetchColumn()) {
        unset($_SESSION['plano_id']);
        erro('O plano selecionado já não está associado à tua conta. Escolhe outro plano.', 403);
    }
    return $idPlano;
}

/**
 * Devolve o orçamento definido para o mês atual de um plano.
 * Retorna null quando ainda não existe orçamento para esse mês.
 */
function obterOrcamentoMesAtual(PDO $pdo, int $idPlano): ?float
{
    $hoje = $pdo->query('SELECT YEAR(CURDATE()) AS ano, MONTH(CURDATE()) AS mes')->fetch();
    $stmt = $pdo->prepare(
        'SELECT Valor FROM Orcamento WHERE Ano = :a AND Mes = :m AND IdPlano = :p'
    );
    $stmt->execute([
        ':a' => (int) $hoje['ano'],
        ':m' => (int) $hoje['mes'],
        ':p' => $idPlano,
    ]);
    $valor = $stmt->fetchColumn();
    return $valor === false ? null : (float) $valor;
}

/**
 * Devolve o total já gasto no mês atual do plano (itens adquiridos).
 */
function obterGastoMesAtual(PDO $pdo, int $idPlano): float
{
    $hoje = $pdo->query('SELECT YEAR(CURDATE()) AS ano, MONTH(CURDATE()) AS mes')->fetch();
    $stmt = $pdo->prepare(
        'SELECT COALESCE(SUM(i.QuantidadeAdquirida * i.PrecoUnitario), 0)
         FROM Compra c
         JOIN ItemCompra i ON i.IdCompra = c.Id
         WHERE c.IdPlano = :p
           AND YEAR(i.DataAdquirido) = :a AND MONTH(i.DataAdquirido) = :m'
    );
    $stmt->execute([
        ':p' => $idPlano,
        ':a' => (int) $hoje['ano'],
        ':m' => (int) $hoje['mes'],
    ]);
    return (float) $stmt->fetchColumn();
}
