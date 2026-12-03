-- Executar uma vez na base de dados ld2_2026 pelo phpMyAdmin.
USE ld2_2026;

ALTER TABLE Utilizador
    ADD COLUMN TipoConta ENUM('utilizador', 'admin') NOT NULL DEFAULT 'utilizador';

-- Credenciais locais iniciais: username admin, password admin.
-- Não executar novamente se já existir um utilizador com esse username.
INSERT INTO Utilizador (Nome, Username, PasswordHash, TipoConta)
VALUES (
    'Administrador',
    'admin',
    '$2y$10$.nEyNZVZopsVN3mlaRhSLez6j4kis2nuTdZUD01l4hpjEOVillFDG',
    'admin'
);
