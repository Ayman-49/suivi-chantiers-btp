import { request } from './request';

export const userService = {
  liste: ({ role = '', recherche = '' } = {}) => {
    const params = new URLSearchParams();
    if (role) params.append('role', role);
    if (recherche) params.append('q', recherche);
    const texte = params.toString();
    return request(`/utilisateurs.php${texte ? `?${texte}` : ''}`);
  },
  creer: (utilisateur) =>
    request('/utilisateurs.php', { methode: 'POST', corps: utilisateur }),
  modifier: (id, utilisateur) =>
    request(`/utilisateurs.php?id=${id}`, { methode: 'PUT', corps: utilisateur }),
  supprimer: (id) => request(`/utilisateurs.php?id=${id}`, { methode: 'DELETE' }),
};
