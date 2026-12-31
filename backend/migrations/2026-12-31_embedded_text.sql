-- Embedded text.
--
-- The text each embedding was made from. Chat compares it with the application's
-- current text to find embeddings that are out of date (see
-- src/data/application_embeddings.js). Existing rows start NULL, which counts as out of
-- date, so the first chat message after the deploy re-embeds them all.
--
-- Run this BEFORE deploying the code that uses it: the older code ignores the column,
-- but the newer code cannot store an embedding without it. To undo, drop the column.

ALTER TABLE apps_by_matthew.dim_application_embedding ADD COLUMN embedded_text text NULL;
