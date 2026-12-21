// État global de la session : utilisateur connecté, connexion, déconnexion.
// Tous les écrans y accèdent avec le hook useAuth().
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../api/authService';
import { definirJeton, definirSurSessionExpiree } from '../api/request';
import {
  effacerSession,
  lireSession,
  sauverDernierEmail,
  sauverSession,
  sauverUtilisateur,
} from '../storage/session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);

  const oublierSession = useCallback(async () => {
    definirJeton(null);
    setUtilisateur(null);
    await effacerSession();
  }, []);

  // Au lancement : on relit la session sauvegardée pour ne pas redemander la connexion
  useEffect(() => {
    definirSurSessionExpiree(oublierSession);
    (async () => {
      try {
        const { jeton, utilisateur: sauve } = await lireSession();
        if (jeton && sauve) {
          definirJeton(jeton);
          setUtilisateur(sauve);
          // Vérifie en arrière-plan que le jeton est encore valide et rafraîchit le profil
          authService
            .moi()
            .then(async (frais) => {
              setUtilisateur(frais);
              await sauverUtilisateur(frais);
            })
            .catch(() => {}); // hors réseau : on garde le profil sauvegardé
        }
      } finally {
        setChargement(false);
      }
    })();
  }, [oublierSession]);

  const connexion = useCallback(async (email, motDePasse) => {
    const { jeton, utilisateur: u } = await authService.connexion(email.trim(), motDePasse);
    definirJeton(jeton);
    await sauverSession(jeton, u);
    await sauverDernierEmail(email.trim());
    setUtilisateur(u);
  }, []);

  const deconnexion = useCallback(async () => {
    try {
      await authService.deconnexion();
    } catch (e) {
      // même si le serveur ne répond pas, on efface la session du téléphone
    }
    await oublierSession();
  }, [oublierSession]);

  const mettreAJourUtilisateur = useCallback(async (u) => {
    setUtilisateur(u);
    await sauverUtilisateur(u);
  }, []);

  const valeur = useMemo(
    () => ({ utilisateur, chargement, connexion, deconnexion, mettreAJourUtilisateur }),
    [utilisateur, chargement, connexion, deconnexion, mettreAJourUtilisateur]
  );

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexte = useContext(AuthContext);
  if (!contexte) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return contexte;
}
