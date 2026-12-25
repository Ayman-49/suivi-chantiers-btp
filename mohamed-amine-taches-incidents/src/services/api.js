import { BASE_URL } from '../config';
import { getSessionToken } from './sessionStorage';

export async function apiFetch(path, { method = 'GET', body } = {}) {
  if (!BASE_URL) {
    throw new Error('Adresse API manquante. Définissez EXPO_PUBLIC_API_URL dans .env.local puis relancez Expo.');
  }

  // Token storage has an AsyncStorage fallback for incompatible Expo Go runtimes.
  const token = await getSessionToken();

  let response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const cause = error?.name === 'AbortError'
      ? 'Le délai de 10 secondes est dépassé.'
      : (error?.message || 'Le serveur PHP ne répond pas.');
    throw {
      status: 0,
      message: `Connexion à ${BASE_URL} impossible. ${cause} Vérifiez Apache, l’adresse IPv4 du PC, le même réseau Wi-Fi et le pare-feu.`,
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Le serveur peut répondre sans corps JSON, par exemple lors d'une erreur PHP.
  }

  if (!response.ok) {
    const messages = {
      401: 'Session absente ou expirée. Connectez-vous avec le module d’authentification.',
      403: 'Vous n’avez pas le droit d’effectuer cette action.',
      404: `Route API introuvable (${BASE_URL}${path}). Vérifiez le dossier copié dans htdocs.`,
      500: 'Erreur PHP ou base de données. Consultez le journal Apache/PHP et vérifiez MySQL.',
    };
    throw {
      status: response.status,
      message: data?.message || messages[response.status] || `Erreur HTTP ${response.status}.`,
    };
  }

  return data;
}
