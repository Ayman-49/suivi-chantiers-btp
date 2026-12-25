import { apiFetch } from './api';
import { saveSessionToken } from './sessionStorage';

export async function login(nom, motDePasse) {
  const result = await apiFetch('/auth/login.php', {
    method: 'POST',
    body: { nom: nom.trim(), mot_de_passe: motDePasse },
  });
  if (!result?.token) throw new Error('Le serveur n’a pas renvoyé de jeton.');
  await saveSessionToken(result.token);
  return result.utilisateur;
}
