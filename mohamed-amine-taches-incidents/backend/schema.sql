CREATE DATABASE IF NOT EXISTS btp_suivi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE btp_suivi;

-- Ce schéma est autonome pour les modules tâches et incidents de cette application.
-- Les tables chantiers et utilisateurs peuvent être reliées à celles déjà créées par le groupe.
CREATE TABLE IF NOT EXISTS chantiers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(160) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS utilisateurs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('administrateur', 'chef', 'ouvrier') NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS api_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  active TINYINT(1) NOT NULL DEFAULT 1,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_api_tokens_user FOREIGN KEY (user_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS taches (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chantier_id BIGINT UNSIGNED NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT NULL,
  statut ENUM('a_faire', 'en_cours', 'terminee') NOT NULL DEFAULT 'a_faire',
  avancement TINYINT UNSIGNED NOT NULL DEFAULT 0,
  assigne_a BIGINT UNSIGNED NULL,
  date_debut DATE NULL,
  date_fin DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_taches_chantier FOREIGN KEY (chantier_id) REFERENCES chantiers(id),
  CONSTRAINT fk_taches_assigne FOREIGN KEY (assigne_a) REFERENCES utilisateurs(id),
  CONSTRAINT chk_taches_avancement CHECK (avancement <= 100),
  INDEX idx_taches_statut (statut),
  INDEX idx_taches_chantier (chantier_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS incidents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chantier_id BIGINT UNSIGNED NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT NULL,
  gravite ENUM('faible', 'moyenne', 'elevee', 'critique') NOT NULL,
  statut ENUM('ouvert', 'resolu') NOT NULL DEFAULT 'ouvert',
  signale_par BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  CONSTRAINT fk_incidents_chantier FOREIGN KEY (chantier_id) REFERENCES chantiers(id),
  CONSTRAINT fk_incidents_user FOREIGN KEY (signale_par) REFERENCES utilisateurs(id),
  INDEX idx_incidents_gravite (gravite),
  INDEX idx_incidents_statut (statut),
  INDEX idx_incidents_chantier (chantier_id)
) ENGINE=InnoDB;
