// Palettes des deux modes et constantes communes à toute l'application.
// Fonds neutres, boutons principaux en encre, orange réservé à la marque et à l'avancement.
export const palettes = {
  clair: {
    primaire: '#F59E0B', // orange chantier
    primaireFonce: '#B45309',
    primaireDoux: '#FEF3E2',
    sombre: '#101828', // texte posé sur l'orange
    action: '#1D2633', // bouton principal
    surAction: '#FFFFFF',
    entete: '#FFFFFF',
    texte: '#101828',
    texteDoux: '#5D6778',
    fond: '#F5F6F8',
    carte: '#FFFFFF',
    neutre: '#EBEDF1',
    saisie: '#FFFFFF',
    bordure: '#E1E5EB',
    erreur: '#C8281E',
    erreurFond: '#FDECEA',
    succes: '#0B7A55',
    blanc: '#FFFFFF',
  },
  sombre: {
    primaire: '#F5A524',
    primaireFonce: '#F7B955',
    primaireDoux: '#33270F',
    sombre: '#101828',
    action: '#F0F2F5',
    surAction: '#14181F',
    entete: '#14181F',
    texte: '#F0F2F5',
    texteDoux: '#9AA4B2',
    fond: '#0D1014',
    carte: '#14181F',
    neutre: '#232933',
    saisie: '#0F1318',
    bordure: '#272E39',
    erreur: '#F97066',
    erreurFond: '#331917',
    succes: '#3CCB95',
    blanc: '#FFFFFF',
  },
};

export const espace = { xs: 4, s: 8, m: 16, l: 24, xl: 32 };

// Sur grand écran (web, tablette), le contenu reste centré et lisible
export const largeurMax = { width: '100%', maxWidth: 880, alignSelf: 'center' };

export const ROLES = {
  admin: { libelle: 'Administrateur', couleur: '#8B5CF6' },
  chef_chantier: { libelle: 'Chef de chantier', couleur: '#3B82F6' },
  ouvrier: { libelle: 'Ouvrier', couleur: '#10B981' },
};
