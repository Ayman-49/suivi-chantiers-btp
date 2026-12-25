import { apiFetch } from './api';

export function getUtilisateurs(role = '') {
  return apiFetch(`/utilisateurs.php${role ? '?role=' + encodeURIComponent(role) : ''}`);
}
