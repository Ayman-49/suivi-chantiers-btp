import { request } from './request';

export const materiauService = {
  liste: (chantierId) => request(`/materiaux.php?chantier_id=${chantierId}`),
  creer: (materiau) => request('/materiaux.php', { methode: 'POST', corps: materiau }),
  modifier: (id, materiau) => request(`/materiaux.php?id=${id}`, { methode: 'PUT', corps: materiau }),
  supprimer: (id) => request(`/materiaux.php?id=${id}`, { methode: 'DELETE' }),
};
