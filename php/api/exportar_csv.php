<?php
// Exporta as compras fechadas do utilizador logado (CSV separado por ponto e vírgula).
// Chamado por link normal (GET) para o browser fazer o download.
require_once __DIR__ . '/../includes/funcoes.php';

iniciarSessao();
$idUtilizador = exigirLogin();

try {
    $pdo = ligarBD();
    $idPlano = obterIdPlano($pdo, $idUtilizador);
    $stmt = $pdo->prepare(
        'SELECT c.Nome AS NomeCompra, c.DataCriacao, c.DataFechada, a.Nome AS NomeArtigo,
                i.Tipo, p.QuantidadePrevista, i.QuantidadeAdquirida, i.PrecoUnitario
         FROM Compra c
         JOIN ItemCompra i ON i.IdCompra = c.Id
         JOIN Artigo a ON a.Id = i.IdArtigo
         LEFT JOIN ItemCompraPrevisto p ON p.Id = i.Id
         WHERE c.Fechada = 1 AND c.IdPlano = :p
         ORDER BY c.DataFechada, c.Id, a.Nome'
    );
    $stmt->execute([':p' => $idPlano]);
} catch (Throwable $e) {
    error_log('Erro na exportação CSV: ' . $e->getMessage());
    erro('Erro no servidor. Tente novamente mais tarde.', 500);
}

// Decimais com vírgula (Excel em português)
$decimal = fn($v) => $v === null ? '' : str_replace('.', ',', (string) $v);

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="compras_fechadas.csv"');

$saida = fopen('php://output', 'w');
fwrite($saida, "\xEF\xBB\xBF"); // BOM para o Excel reconhecer os acentos

fputcsv($saida, [
    'NomeCompra', 'DataCriacao', 'DataFechada', 'NomeArtigo', 'ArtigoPrevisto',
    'ArtigoNaoPrevisto', 'QuantidadePrevista', 'QuantidadeAdquirida', 'PrecoUnitario',
], ';', '"', '');

while ($l = $stmt->fetch()) {
    fputcsv($saida, [
        $l['NomeCompra'],
        $l['DataCriacao'],
        $l['DataFechada'],
        $l['NomeArtigo'],
        $l['Tipo'] === 'P' ? 'Sim' : 'Não',
        $l['Tipo'] === 'N' ? 'Sim' : 'Não',
        $decimal($l['QuantidadePrevista']),
        $decimal($l['QuantidadeAdquirida']),
        $decimal($l['PrecoUnitario']),
    ], ';', '"', '');
}
fclose($saida);
