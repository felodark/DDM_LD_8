<?php
require_once __DIR__ . '/../includes/auth.php';

iniciarSessao();
$_SESSION = [];
session_destroy();

responderJson(['ok' => true]);