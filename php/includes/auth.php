<?php
function iniciarSessao(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function responderJson(array $dados, int $codigo = 200): void
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}

// Id do utilizador logado (null se não houver sessão)
function utilizadorLogadoId(): ?int
{
    iniciarSessao();
    return isset($_SESSION['utilizador_id']) ? (int) $_SESSION['utilizador_id'] : null;
}

// Usar no início de cada API protegida
function exigirLogin(): int
{
    $id = utilizadorLogadoId();
    if ($id === null) {
        responderJson(['ok' => false, 'erro' => 'Sessão expirada. Faça login novamente.'], 401);
    }
    return $id;
}