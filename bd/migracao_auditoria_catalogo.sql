-- Adiciona auditoria de criação/alteração a tipos e artigos.
-- Executar uma vez numa instalação existente, com ld2_2026 selecionada.
-- As colunas de autoria ficam NULL nos registos antigos, pois a autoria
-- histórica não pode ser inferida com segurança.

USE ld2_2026;

ALTER TABLE TipoArtigo
    ADD COLUMN IdCriadoPor INT NULL,
    ADD COLUMN DataCriacao DATETIME NULL,
    ADD COLUMN IdAlteradoPor INT NULL,
    ADD COLUMN DataAlterado DATETIME NULL,
    ADD CONSTRAINT FK_TipoArtigo_CriadoPor
        FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    ADD CONSTRAINT FK_TipoArtigo_AlteradoPor
        FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id);

ALTER TABLE Artigo
    ADD COLUMN IdCriadoPor INT NULL,
    ADD COLUMN DataCriacao DATETIME NULL,
    ADD COLUMN IdAlteradoPor INT NULL,
    ADD COLUMN DataAlterado DATETIME NULL,
    ADD CONSTRAINT FK_Artigo_CriadoPor
        FOREIGN KEY (IdCriadoPor) REFERENCES Utilizador(Id),
    ADD CONSTRAINT FK_Artigo_AlteradoPor
        FOREIGN KEY (IdAlteradoPor) REFERENCES Utilizador(Id);
