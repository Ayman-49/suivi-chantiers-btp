import { apiFetch } from './api';

export function getIncidents(filtres = {}) {
  const propres = Object.fromEntries(
    Object.entries(filtres).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const query = new URLSearchParams(propres).toString();
  return apiFetch(`/incidents/index.php${query ? '?' + query : ''}`);
}

export function createIncident(donnees) {
  return apiFetch('/incidents/index.php', { method: 'POST', body: donnees });
}

export function resoudreIncident(id) {
  return apiFetch(`/incidents/index.php?id=${id}`, { method: 'PUT', body: {} });
}
