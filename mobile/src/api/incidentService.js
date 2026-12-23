import { api } from './client';

export const incidentService = {
  // filtres : { chantier_id, gravite, resolu }
  liste: (filtres) => api.get('/incidents.php', filtres),
  signaler: (incident) => api.post('/incidents.php', incident),
  changerEtat: (id, resolu) => api.put('/incidents.php', id, { resolu }),
};
