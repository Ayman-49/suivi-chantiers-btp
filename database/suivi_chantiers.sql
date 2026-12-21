-- Suivi des chantiers BTP (MySQL / MariaDB, XAMPP)
-- phpMyAdmin > Importer > choisir ce fichier > Importer
DROP DATABASE IF EXISTS suivi_chantiers;
CREATE DATABASE suivi_chantiers CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE suivi_chantiers;

CREATE TABLE utilisateurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  role ENUM('admin','chef_chantier','ouvrier') NOT NULL DEFAULT 'ouvrier',
  telephone VARCHAR(20),
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  jeton CHAR(64) NULL UNIQUE,
  jeton_expire DATETIME NULL,
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE chantiers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  client VARCHAR(150),
  adresse VARCHAR(255),
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  date_debut DATE NOT NULL,
  date_fin_prevue DATE,
  budget DECIMAL(14,2),
  statut ENUM('planifie','en_cours','suspendu','termine') NOT NULL DEFAULT 'planifie',
  chef_id INT,
  FOREIGN KEY (chef_id) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE affectations (
  chantier_id INT NOT NULL,
  utilisateur_id INT NOT NULL,
  date_affectation DATE NOT NULL,
  PRIMARY KEY (chantier_id, utilisateur_id),
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE taches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chantier_id INT NOT NULL,
  titre VARCHAR(150) NOT NULL,
  description TEXT,
  assigne_a INT,
  date_echeance DATE,
  avancement TINYINT UNSIGNED NOT NULL DEFAULT 0,
  statut ENUM('a_faire','en_cours','terminee') NOT NULL DEFAULT 'a_faire',
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE,
  FOREIGN KEY (assigne_a) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE rapports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chantier_id INT NOT NULL,
  auteur_id INT,
  date_rapport DATE NOT NULL,
  description TEXT NOT NULL,
  meteo VARCHAR(50),
  nb_ouvriers INT DEFAULT 0,
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE,
  FOREIGN KEY (auteur_id) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE photos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  rapport_id INT NOT NULL,
  chemin VARCHAR(255) NOT NULL,
  legende VARCHAR(150),
  FOREIGN KEY (rapport_id) REFERENCES rapports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE materiaux (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chantier_id INT NOT NULL,
  nom VARCHAR(100) NOT NULL,
  unite VARCHAR(20) NOT NULL,
  quantite_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  seuil_alerte DECIMAL(10,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE incidents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chantier_id INT NOT NULL,
  signale_par INT,
  description TEXT NOT NULL,
  gravite ENUM('faible','moyenne','critique') NOT NULL DEFAULT 'faible',
  resolu BOOLEAN NOT NULL DEFAULT FALSE,
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE,
  FOREIGN KEY (signale_par) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE pointages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chantier_id INT NOT NULL,
  utilisateur_id INT NOT NULL,
  type ENUM('entree','sortie') NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  pointe_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chantier_id) REFERENCES chantiers(id) ON DELETE CASCADE,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Données de test (mot de passe de tous les comptes : test123)
INSERT INTO utilisateurs (nom,email,mot_de_passe,role) VALUES
('Admin','admin@btp.test','$2y$10$950wlVHOKTMvaTku2lJDSOMWflT3ZyiG3ey3aLR5MzslzXNy4yUyG','admin'),
('Karim Chef','chef@btp.test','$2y$10$950wlVHOKTMvaTku2lJDSOMWflT3ZyiG3ey3aLR5MzslzXNy4yUyG','chef_chantier'),
('Youssef Ouvrier','ouvrier@btp.test','$2y$10$950wlVHOKTMvaTku2lJDSOMWflT3ZyiG3ey3aLR5MzslzXNy4yUyG','ouvrier');

INSERT INTO chantiers (nom,client,adresse,latitude,longitude,date_debut,date_fin_prevue,budget,statut,chef_id) VALUES
('Résidence Al Andalous','Client A','Casablanca',33.5731000,-7.5898000,'2026-09-01','2027-06-30',4500000,'en_cours',2),
('Entrepôt Nord','Client B','Tanger',35.7595000,-5.8340000,'2027-01-15','2027-10-15',2100000,'planifie',2);

INSERT INTO affectations VALUES (1,3,'2026-09-02');

INSERT INTO taches (chantier_id,titre,assigne_a,date_echeance,avancement,statut) VALUES
(1,'Fondations',3,'2026-10-30',100,'terminee'),
(1,'Élévation des murs',3,'2027-01-20',40,'en_cours'),
(1,'Électricité',NULL,'2027-03-15',0,'a_faire');

INSERT INTO rapports (chantier_id,auteur_id,date_rapport,description,meteo,nb_ouvriers) VALUES
(1,2,'2026-12-14','Coulage de la dalle du 2e étage.','Ensoleillé',12);

INSERT INTO materiaux (chantier_id,nom,unite,quantite_stock,seuil_alerte) VALUES
(1,'Ciment','sac',80,100),
(1,'Acier','tonne',6.5,2);

INSERT INTO incidents (chantier_id,signale_par,description,gravite) VALUES
(1,3,'Garde-corps manquant au 2e étage.','critique');
