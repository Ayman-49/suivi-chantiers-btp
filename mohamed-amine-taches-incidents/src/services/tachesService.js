import { apiFetch } from './api';

export function getTaches(filtres = {}) {
  const propres = Object.fromEntries(
    Object.entries(filtres).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const query = new URLSearchParams(propres).toString();
  return apiFetch(`/taches/index.php${query ? '?' + query : ''}`);
}

export function getTache(id) {
  return apiFetch(`/taches/index.php?id=${id}`);
}
export function createTache(donnees) {
  return apiFetch('/taches/index.php', { method: 'POST', body: donnees });
}
export function updateAvancement(id, avancement) {
  return apiFetch(`/taches/index.php?id=${id}`, {
    method: 'PUT',
    body: { avancement },
  });
}