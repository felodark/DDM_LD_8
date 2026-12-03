-- Isola novos tipos de artigo e artigos por plano.
-- Registos existentes mantêm IdPlano = NULL: não são apagados nem reatribuídos.
-- Permanecem guardados na base de dados, mas não são apresentados nos planos.
-- O código deixa de ser usado para aderir; os códigos antigos são preservados.
-- Executar uma vez no phpMyAdmin, com ld2_2026 selecionada.
USE ld2_2026;

ALTER TABLE Plano
    MODIFY COLUMN Codigo VARCHAR(20) NULL;

ALTER TABLE TipoArtigo
    ADD COLUMN IdPlano INT NULL AFTER Nome,
    DROP INDEX Nome,
    ADD UNIQUE KEY UQ_TipoArtigo_Plano_Nome (IdPlano, Nome),
    ADD CONSTRAINT FK_TipoArtigo_Plano
        FOREIGN KEY (IdPlano) REFERENCES Plano(Id);

ALTER TABLE Artigo
    ADD COLUMN IdPlano INT NULL AFTER IdTipoArtigo,
    DROP INDEX Nome,
    ADD UNIQUE KEY UQ_Artigo_Plano_Nome (IdPlano, Nome),
    ADD CONSTRAINT FK_Artigo_Plano
        FOREIGN KEY (IdPlano) REFERENCES Plano(Id);
