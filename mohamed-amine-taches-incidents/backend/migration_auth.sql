USE btp_suivi;

-- À exécuter une seule fois sur une base déjà créée.
ALTER TABLE utilisateurs
  ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT '';

-- Créez ensuite les mots de passe avec password_hash() côté PHP et mettez
-- le résultat dans password_hash. Ne stockez jamais de mot de passe en clair.
