-- Permite que um utilizador pertença a vários planos.
-- Executar uma vez no phpMyAdmin, com a base de dados ld2_2026 selecionada.
-- Mantém a coluna Utilizador.IdPlano antiga para compatibilidade; a aplicação
-- passa a usar UtilizadorPlano como relação oficial.

USE ld2_2026;

CREATE TABLE IF NOT EXISTS UtilizadorPlano (
    IdUtilizador INT NOT NULL,
    IdPlano INT NOT NULL,
    DataAssociacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (IdUtilizador, IdPlano),
    INDEX IX_UtilizadorPlano_Plano (IdPlano),
    CONSTRAINT FK_UtilizadorPlano_Utilizador
        FOREIGN KEY (IdUtilizador) REFERENCES Utilizador(Id) ON DELETE CASCADE,
    CONSTRAINT FK_UtilizadorPlano_Plano
        FOREIGN KEY (IdPlano) REFERENCES Plano(Id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Importa a associação atual de cada utilizador sem criar duplicados.
INSERT IGNORE INTO UtilizadorPlano (IdUtilizador, IdPlano)
SELECT Id, IdPlano
FROM Utilizador
WHERE IdPlano IS NOT NULL;
