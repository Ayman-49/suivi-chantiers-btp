import { request } from './request';

export const rapportService = {
  liste: (chantierId) => request(`/rapports.php?chantier_id=${chantierId}`),
  detail: (id) => request(`/rapports.php?id=${id}`),
  creer: (rapport) => request('/rapports.php', { methode: 'POST', corps: rapport }),
  modifier: (id, rapport) => request(`/rapports.php?id=${id}`, { methode: 'PUT', corps: rapport }),
  supprimer: (id) => request(`/rapports.php?id=${id}`, { methode: 'DELETE' }),

  photo: (id) => request(`/photos.php?id=${id}`),
  envoyerPhoto: (rapportId, image) => request('/photos.php', { methode: 'POST', corps: { rapport_id: rapportId, image } }),
  supprimerPhoto: (id) => request(`/photos.php?id=${id}`, { methode: 'DELETE' }),
};
