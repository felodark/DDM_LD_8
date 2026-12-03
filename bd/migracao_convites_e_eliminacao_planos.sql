-- Adiciona convites com aceitação/recusa e eliminação lógica de planos.
-- Executar uma vez na base ld2_2026. Não apaga nem altera registos existentes.
USE ld2_2026;

ALTER TABLE Plano
    ADD COLUMN IdCriadoPor INT NULL AFTER DataCriacao,
    ADD COLUMN DataEliminacao DATETIME NULL AFTER IdCriadoPor,
    ADD COLUMN IdEliminadoPor INT NULL AFTER DataEliminacao,
    ADD CONSTRAINT FK_Plano_CriadoPor
        FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    ADD CONSTRAINT FK_Plano_EliminadoPor
        FOREIGN KEY (IdEliminadoPor) REFERENCES Utilizador(Id);

CREATE TABLE ConvitePlano (
    Id             INT AUTO_INCREMENT PRIMARY KEY,
    IdPlano        INT NOT NULL,
    IdUtilizador   INT NOT NULL,
    IdConvidadoPor INT NOT NULL,
    Estado         ENUM('Pendente', 'Aceite', 'Recusado') NOT NULL DEFAULT 'Pendente',
    DataCriacao    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DataResposta   DATETIME NULL,
    CONSTRAINT UQ_ConvitePlano_Plano_Utilizador UNIQUE (IdPlano, IdUtilizador),
    CONSTRAINT FK_ConvitePlano_Plano FOREIGN KEY (IdPlano) REFERENCES Plano(Id),
    CONSTRAINT FK_ConvitePlano_Utilizador FOREIGN KEY (IdUtilizador) REFERENCES Utilizador(Id),
    CONSTRAINT FK_ConvitePlano_ConvidadoPor FOREIGN KEY (IdConvidadoPor) REFERENCES Utilizador(Id)
) ENGINE=InnoDB;
