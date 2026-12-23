import { api } from './client';

export const tacheService = {
  // filtres : { chantier_id, statut }
  liste: (filtres) => api.get('/taches.php', filtres),
  detail: (id) => api.get('/taches.php', { id }),
  creer: (tache) => api.post('/taches.php', tache),
  modifier: (id, tache) => api.put('/taches.php', id, tache),
  supprimer: (id) => api.supprimer('/taches.php', id),
  avancer: (id, avancement) => api.put('/avancement.php', id, { avancement }),
};
