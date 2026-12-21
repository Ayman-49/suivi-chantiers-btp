import { request } from './request';

export const authService = {
  connexion: (email, motDePasse) =>
    request('/auth/login.php', {
      methode: 'POST',
      corps: { email, mot_de_passe: motDePasse },
    }),
  deconnexion: () => request('/auth/logout.php', { methode: 'POST' }),
  moi: () => request('/auth/me.php'),

  modifierProfil: (nom, telephone) =>
    request('/profil.php', { methode: 'PUT', corps: { nom, telephone } }),
  changerMotDePasse: (ancien, nouveau) =>
    request('/profil.php', {
      methode: 'POST',
      corps: { ancien_mot_de_passe: ancien, nouveau_mot_de_passe: nouveau },
    }),
};
