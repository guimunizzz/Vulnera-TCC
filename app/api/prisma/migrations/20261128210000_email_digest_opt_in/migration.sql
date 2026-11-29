-- Resumo por e-mail opt-in (TI-FUT-02/FILA-FUT-02): desligado para todo mundo.
ALTER TABLE `User` ADD COLUMN `emailDigestEnabled` BOOLEAN NOT NULL DEFAULT false;
