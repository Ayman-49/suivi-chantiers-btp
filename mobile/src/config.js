import Constants from 'expo-constants';

// Pendant le développement, Expo connaît l'adresse IP du PC qui lance "npx expo start".
// On s'en sert pour joindre l'API PHP de XAMPP sur ce même PC.
// Si l'adresse détectée est mauvaise, écris-la à la main dans ADRESSE_MANUELLE,
// par exemple '192.168.1.15' (commande "ipconfig" sur Windows).
const ADRESSE_MANUELLE = '';

const hote = Constants.expoConfig?.hostUri?.split(':')[0];

export const API_URL = `http://${ADRESSE_MANUELLE || hote || 'localhost'}/suivi-chantiers-btp/api`;

// Délai maximal d'une requête avant d'afficher une erreur réseau
export const DELAI_REQUETE_MS = 10000;
