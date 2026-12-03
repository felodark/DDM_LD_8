-- Regista quando cada item foi adquirido.
-- Nos registos antigos, a data real não é recuperável; usa-se a data de fecho
-- da compra ou, se ainda estiver aberta, a data de criação como aproximação.
ALTER TABLE ItemCompra
    ADD COLUMN DataAdquirido DATETIME NULL AFTER PrecoUnitario;

UPDATE ItemCompra i
JOIN Compra c ON c.Id = i.IdCompra
SET i.DataAdquirido = COALESCE(c.DataFechada, c.DataCriacao)
WHERE i.QuantidadeAdquirida > 0;
