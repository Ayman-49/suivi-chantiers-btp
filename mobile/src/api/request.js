// Petite fonction d'appel à l'API PHP, utilisée par les services d'authentification et d'utilisateurs.
// Les autres modules peuvent la réutiliser ou la remplacer par le client API commun.
import { API_URL, DELAI_REQUETE_MS } from '../config';

let jetonCourant = null;
let surSessionExpiree = () => {};

export function definirJeton(jeton) {
  jetonCourant = jeton;
}

// Appelée par AuthContext pour déconnecter l'utilisateur quand l'API répond 401
export function definirSurSessionExpiree(fonction) {
  surSessionExpiree = fonction;
}

export class ErreurApi extends Error {
  constructor(message, statut) {
    super(message);
    this.statut = statut;
  }
}

export async function request(chemin, { methode = 'GET', corps } = {}) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), DELAI_REQUETE_MS);

  let reponse;
  try {
    reponse = await fetch(`${API_URL}${chemin}`, {
      method: methode,
      headers: {
        'Content-Type': 'application/json',
        ...(jetonCourant ? { Authorization: `Bearer ${jetonCourant}` } : {}),
      },
      body: corps ? JSON.stringify(corps) : undefined,
      signal: controleur.signal,
    });
  } catch (e) {
    throw new ErreurApi(
      'Serveur injoignable. Vérifie que XAMPP est lancé et que le téléphone est sur le même Wi-Fi.',
      0
    );
  } finally {
    clearTimeout(minuteur);
  }

  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch (e) {
    throw new ErreurApi(`Réponse invalide du serveur (code ${reponse.status})`, reponse.status);
  }

  if (!reponse.ok) {
    if (reponse.status === 401 && jetonCourant) {
      surSessionExpiree();
    }
    throw new ErreurApi(donnees?.erreur || 'Une erreur est survenue', reponse.status);
  }
  return donnees;
}
