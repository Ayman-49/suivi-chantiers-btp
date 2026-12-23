// Client API commun : tous les services de l'application passent par lui.
// Il ajoute le jeton, limite l'attente et transforme chaque erreur en message lisible (ErreurApi).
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
    this.statut = statut; // code HTTP, ou 0 si le serveur n'a pas répondu
  }
}

export async function request(chemin, { methode = 'GET', corps } = {}) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), DELAI_REQUETE_MS);

  let reponse;
  let texte;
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
    texte = await reponse.text();
  } catch {
    throw new ErreurApi(
      controleur.signal.aborted
        ? 'Le serveur met trop de temps à répondre. Réessayez.'
        : 'Serveur injoignable. Vérifiez que XAMPP est lancé et que le téléphone est sur le même Wi-Fi.',
      0
    );
  } finally {
    clearTimeout(minuteur);
  }

  let donnees;
  try {
    donnees = JSON.parse(texte);
  } catch {
    throw new ErreurApi(`Réponse invalide du serveur (code ${reponse.status})`, reponse.status);
  }

  if (!reponse.ok) {
    if (reponse.status === 401 && jetonCourant) surSessionExpiree();
    throw new ErreurApi(donnees?.erreur || 'Une erreur est survenue', reponse.status);
  }
  return donnees;
}

// Ajoute les filtres renseignés à l'adresse : { statut: 'en_cours', q: '' } -> ?statut=en_cours
function avecParametres(chemin, parametres = {}) {
  const texte = Object.entries(parametres)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([cle, v]) => `${cle}=${encodeURIComponent(v)}`)
    .join('&');
  return texte ? `${chemin}?${texte}` : chemin;
}

export const api = {
  get: (chemin, parametres) => request(avecParametres(chemin, parametres)),
  post: (chemin, corps) => request(chemin, { methode: 'POST', corps }),
  put: (chemin, id, corps) => request(avecParametres(chemin, { id }), { methode: 'PUT', corps }),
  supprimer: (chemin, id) => request(avecParametres(chemin, { id }), { methode: 'DELETE' }),
};
