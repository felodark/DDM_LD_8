-- =====================================================================
-- LD2 2026 - Base de dados de compras e orçamento (MySQL / MariaDB - XAMPP)
-- Importar no phpMyAdmin (separador "Importar") ou colar no separador "SQL".
-- Apaga e recria as tabelas, por isso podes voltar a correr.
-- =====================================================================
CREATE DATABASE IF NOT EXISTS ld2_2026
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ld2_2026;

-- Limpeza (ordem inversa das dependências)
SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW  IF EXISTS vw_OrcamentoVsGasto;
DROP TABLE IF EXISTS ItemCompraNaoPrevisto;
DROP TABLE IF EXISTS ItemCompraPrevisto;
DROP TABLE IF EXISTS ItemCompra;
DROP TABLE IF EXISTS Compra;
DROP TABLE IF EXISTS Orcamento;
DROP TABLE IF EXISTS Artigo;
DROP TABLE IF EXISTS TipoArtigo;
DROP TABLE IF EXISTS ConvitePlano;
DROP TABLE IF EXISTS UtilizadorPlano;
DROP TABLE IF EXISTS Utilizador;
DROP TABLE IF EXISTS Plano;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE Utilizador (
    Id           INT AUTO_INCREMENT PRIMARY KEY,
    Nome         VARCHAR(100) NOT NULL,
    Username     VARCHAR(50)  NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,           -- hash gerado pela aplicação (password_hash em PHP)
    Ativo        TINYINT(1) NOT NULL DEFAULT 1,   -- desativar em vez de apagar
    TipoConta    ENUM('utilizador', 'admin') NOT NULL DEFAULT 'utilizador',
    DataCriacao  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdPlano      INT NULL                        -- compatibilidade com dados antigos; a relação oficial é UtilizadorPlano
) ENGINE=InnoDB;

CREATE TABLE Plano (
    Id          INT AUTO_INCREMENT PRIMARY KEY,
    Nome        VARCHAR(100) NOT NULL,
    Partilhado  TINYINT(1) NOT NULL DEFAULT 0,
    DataCriacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdCriadoPor INT NULL,
    DataEliminacao DATETIME NULL,
    IdEliminadoPor INT NULL,
    CONSTRAINT FK_Plano_CriadoPor FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    CONSTRAINT FK_Plano_EliminadoPor FOREIGN KEY (IdEliminadoPor) REFERENCES Utilizador(Id)
) ENGINE=InnoDB;

ALTER TABLE Utilizador
    ADD CONSTRAINT FK_Utilizador_Plano
        FOREIGN KEY (IdPlano) REFERENCES Plano(Id) ON DELETE SET NULL;

CREATE TABLE UtilizadorPlano (
    IdUtilizador   INT NOT NULL,
    IdPlano        INT NOT NULL,
    DataAssociacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (IdUtilizador, IdPlano),
    INDEX IX_UtilizadorPlano_Plano (IdPlano),
    CONSTRAINT FK_UtilizadorPlano_Utilizador
        FOREIGN KEY (IdUtilizador) REFERENCES Utilizador(Id) ON DELETE CASCADE,
    CONSTRAINT FK_UtilizadorPlano_Plano
        FOREIGN KEY (IdPlano) REFERENCES Plano(Id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Convites requerem aceitação explícita antes de associar o utilizador ao plano.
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

CREATE TABLE TipoArtigo (
    Id            INT AUTO_INCREMENT PRIMARY KEY,
    Nome          VARCHAR(100) NOT NULL,
    IdPlano       INT NOT NULL,
    IdCriadoPor   INT NOT NULL,
    DataCriacao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdAlteradoPor INT NULL,
    DataAlterado  DATETIME NULL,
    CONSTRAINT FK_TipoArtigo_CriadoPor
        FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    CONSTRAINT FK_TipoArtigo_AlteradoPor
        FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id),
    CONSTRAINT UQ_TipoArtigo_Plano_Nome UNIQUE (IdPlano, Nome),
    CONSTRAINT FK_TipoArtigo_Plano FOREIGN KEY (IdPlano) REFERENCES Plano(Id)
) ENGINE=InnoDB;

CREATE TABLE Artigo (
    Id            INT AUTO_INCREMENT PRIMARY KEY,
    Nome          VARCHAR(100) NOT NULL,
    IdTipoArtigo  INT NOT NULL,
    IdPlano       INT NOT NULL,
    IdCriadoPor   INT NOT NULL,
    DataCriacao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdAlteradoPor INT NULL,
    DataAlterado  DATETIME NULL,
    CONSTRAINT FK_Artigo_TipoArtigo
        FOREIGN KEY (IdTipoArtigo) REFERENCES TipoArtigo(Id),
    CONSTRAINT FK_Artigo_CriadoPor
        FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    CONSTRAINT FK_Artigo_AlteradoPor
        FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id),
    CONSTRAINT UQ_Artigo_Plano_Nome UNIQUE (IdPlano, Nome),
    CONSTRAINT FK_Artigo_Plano FOREIGN KEY (IdPlano) REFERENCES Plano(Id)
) ENGINE=InnoDB;

CREATE TABLE Compra (
    Id            INT AUTO_INCREMENT PRIMARY KEY,
    Nome          VARCHAR(100) NOT NULL,
    DataCriacao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdCriadoPor   INT NOT NULL,
    IdPlano       INT NOT NULL,
    DataAlterado  DATETIME NULL,
    IdAlteradoPor INT NULL,
    Fechada       TINYINT(1) NOT NULL DEFAULT 0,
    IdFechadaPor  INT NULL,
    DataFechada   DATETIME NULL,
    CONSTRAINT FK_Compra_CriadoPor   FOREIGN KEY (IdCriadoPor)   REFERENCES Utilizador(Id),
    CONSTRAINT FK_Compra_AlteradoPor FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id),
    CONSTRAINT FK_Compra_FechadaPor  FOREIGN KEY (IdFechadaPor)  REFERENCES Utilizador(Id),
    CONSTRAINT FK_Compra_Plano       FOREIGN KEY (IdPlano)       REFERENCES Plano(Id),
    -- Coerência dos campos de fecho
    CONSTRAINT CK_Compra_Fecho CHECK (
        (Fechada = 0 AND IdFechadaPor IS NULL     AND DataFechada IS NULL) OR
        (Fechada = 1 AND IdFechadaPor IS NOT NULL AND DataFechada IS NOT NULL)
    )
) ENGINE=InnoDB;

-- Composição: apagar a Compra apaga os seus itens
CREATE TABLE ItemCompra (
    Id                  INT AUTO_INCREMENT PRIMARY KEY,
    IdCompra            INT NOT NULL,
    IdArtigo            INT NOT NULL,
    Tipo                CHAR(1) NOT NULL,         -- 'P' = previsto, 'N' = não previsto
    QuantidadeAdquirida DECIMAL(10,2) NOT NULL DEFAULT 0,   -- 0 = item previsto ainda não comprado
    PrecoUnitario       DECIMAL(10,2) NOT NULL DEFAULT 0,
    DataAdquirido      DATETIME NULL,
    CONSTRAINT FK_ItemCompra_Compra
        FOREIGN KEY (IdCompra) REFERENCES Compra(Id) ON DELETE CASCADE,
    CONSTRAINT FK_ItemCompra_Artigo
        FOREIGN KEY (IdArtigo) REFERENCES Artigo(Id),
    CONSTRAINT CK_ItemCompra_Tipo       CHECK (Tipo IN ('P','N')),
    CONSTRAINT CK_ItemCompra_Quantidade CHECK (QuantidadeAdquirida >= 0),
    CONSTRAINT CK_ItemCompra_Preco      CHECK (PrecoUnitario >= 0),
    CONSTRAINT UQ_ItemCompra_Compra_Artigo UNIQUE (IdCompra, IdArtigo)
) ENGINE=InnoDB;

-- Subclasses (PK = FK para ItemCompra)
CREATE TABLE ItemCompraPrevisto (
    Id                 INT PRIMARY KEY,
    QuantidadePrevista DECIMAL(10,2) NOT NULL,
    CONSTRAINT CK_ItemCompraPrevisto_Qtd CHECK (QuantidadePrevista > 0),
    CONSTRAINT FK_ItemCompraPrevisto_Item
        FOREIGN KEY (Id) REFERENCES ItemCompra(Id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ItemCompraNaoPrevisto (
    Id          INT PRIMARY KEY,
    Observacoes VARCHAR(500) NULL,
    CONSTRAINT FK_ItemCompraNaoPrevisto_Item
        FOREIGN KEY (Id) REFERENCES ItemCompra(Id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Orcamento (
    Id            INT AUTO_INCREMENT PRIMARY KEY,
    Ano           INT NOT NULL,
    Mes           INT NOT NULL,
    Valor         DECIMAL(12,2) NOT NULL,
    IdPlano       INT NOT NULL,
    IdCriadoPor   INT NOT NULL,
    DataCriacao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdAlteradoPor INT NULL,
    DataAlterado  DATETIME NULL,
    CONSTRAINT CK_Orcamento_Mes   CHECK (Mes BETWEEN 1 AND 12),
    CONSTRAINT CK_Orcamento_Valor CHECK (Valor >= 0),
    CONSTRAINT UQ_Orcamento_AnoMesPlano UNIQUE (Ano, Mes, IdPlano),
    CONSTRAINT FK_Orcamento_Plano        FOREIGN KEY (IdPlano) REFERENCES Plano(Id),
    CONSTRAINT FK_Orcamento_CriadoPor   FOREIGN KEY (IdCriadoPor)   REFERENCES Utilizador(Id),
    CONSTRAINT FK_Orcamento_AlteradoPor FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id)
) ENGINE=InnoDB;

-- Gasto por mês vs orçamento (é isto que o site vai mostrar)
CREATE VIEW vw_OrcamentoVsGasto AS
SELECT  o.IdPlano,
        o.Ano,
        o.Mes,
        o.Valor AS Orcamento,
        IFNULL(g.Gasto, 0) AS Gasto,
        o.Valor - IFNULL(g.Gasto, 0) AS Restante
FROM Orcamento o
LEFT JOIN (
    SELECT c.IdPlano,
           YEAR(i.DataAdquirido)  AS Ano,
           MONTH(i.DataAdquirido) AS Mes,
           SUM(i.QuantidadeAdquirida * i.PrecoUnitario) AS Gasto
    FROM Compra c
    JOIN ItemCompra i ON i.IdCompra = c.Id
    WHERE i.DataAdquirido IS NOT NULL AND i.QuantidadeAdquirida > 0
    GROUP BY c.IdPlano, YEAR(i.DataAdquirido), MONTH(i.DataAdquirido)
) g ON g.IdPlano = o.IdPlano AND g.Ano = o.Ano AND g.Mes = o.Mes;

-- =====================================================================
-- contas de demonstração locais: a password é 1234
-- =====================================================================
INSERT INTO Utilizador (Nome, Username, PasswordHash) VALUES
    ('Ana Silva', 'ana', '$2y$10$nF8zv9N5vsiA76X703VmSOyMoy1SIG25CY0Rf0KVcNuWuigpiYLzy'),
    ('Rui Costa', 'rui', '$2y$10$nF8zv9N5vsiA76X703VmSOyMoy1SIG25CY0Rf0KVcNuWuigpiYLzy');

INSERT INTO Utilizador (Nome, Username, PasswordHash, TipoConta) VALUES
    ('Administrador', 'admin', '$2y$10$.nEyNZVZopsVN3mlaRhSLez6j4kis2nuTdZUD01l4hpjEOVillFDG', 'admin');

INSERT INTO Plano (Nome, Partilhado, IdCriadoPor) VALUES
    ('Plano da Ana e do Rui', 1, 1),
    ('Plano individual da Ana', 0, 1);

INSERT INTO UtilizadorPlano (IdUtilizador, IdPlano) VALUES
    (1, 1),
    (2, 1),
    (1, 2);

-- Mantém a associação antiga preenchida para compatibilidade com versões anteriores.
UPDATE Utilizador SET IdPlano = 1 WHERE Id IN (1, 2);

INSERT INTO TipoArtigo (Nome, IdCriadoPor, IdPlano) VALUES
    ('Mercearia', 1, 1),
    ('Limpeza', 1, 1),
    ('Higiene', 1, 1);

INSERT INTO Artigo (Nome, IdTipoArtigo, IdCriadoPor, IdPlano) VALUES
    ('Arroz',      1, 1, 1),
    ('Massa',      1, 1, 1),
    ('Detergente', 2, 1, 1),
    ('Champô',     3, 1, 1);

INSERT INTO Orcamento (Ano, Mes, Valor, IdCriadoPor, IdPlano) VALUES
    (YEAR(CURDATE()), MONTH(CURDATE()), 200.00, 1, 1);

INSERT INTO Compra (Nome, IdCriadoPor, IdPlano) VALUES ('Compras da semana', 1, 1);

INSERT INTO ItemCompra
    (IdCompra, IdArtigo, Tipo, QuantidadeAdquirida, PrecoUnitario, DataAdquirido) VALUES
    (1, 1, 'P', 2, 1.20, NOW()),   -- Id 1: arroz (previsto)
    (1, 2, 'P', 3, 0.95, NOW()),   -- Id 2: massa (previsto)
    (1, 4, 'N', 1, 3.50, NOW());   -- Id 3: champô (não previsto)

INSERT INTO ItemCompraPrevisto (Id, QuantidadePrevista) VALUES (1, 2), (2, 4);
INSERT INTO ItemCompraNaoPrevisto (Id, Observacoes) VALUES (3, 'Estava em promoção');

-- Teste rápido
SELECT * FROM vw_OrcamentoVsGasto;
