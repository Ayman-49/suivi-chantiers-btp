import { request } from './request';

export const chantierService = {
  liste: () => request('/chantiers.php'),
  detail: (id) => request(`/chantiers.php?id=${id}`),
  creer: (chantier) => request('/chantiers.php', { methode: 'POST', corps: chantier }),
  modifier: (id, chantier) => request(`/chantiers.php?id=${id}`, { methode: 'PUT', corps: chantier }),
  supprimer: (id) => request(`/chantiers.php?id=${id}`, { methode: 'DELETE' }),

  affecter: (chantierId, utilisateurId) =>
    request('/affectations.php', { methode: 'POST', corps: { chantier_id: chantierId, utilisateur_id: utilisateurId } }),
  retirer: (chantierId, utilisateurId) =>
    request(`/affectations.php?chantier_id=${chantierId}&utilisateur_id=${utilisateurId}`, { methode: 'DELETE' }),

  statistiques: () => request('/statistiques.php'),

  pointages: (chantierId) => request(`/pointages.php?chantier_id=${chantierId}`),
  pointer: (chantierId, type, { latitude, longitude }) =>
    request('/pointages.php', { methode: 'POST', corps: { chantier_id: chantierId, type, latitude, longitude } }),
};
