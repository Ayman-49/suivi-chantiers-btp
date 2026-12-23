// État global des chantiers (Context API) : la liste et le chantier sélectionné
// sont partagés entre les écrans Chantiers, Journal et Matériaux.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { chantierService } from '../api/chantierService';
import { useAuth } from './AuthContext';

const ChantiersContext = createContext(null);

export function ChantiersProvider({ children }) {
  const { utilisateur } = useAuth();
  const [chantiers, setChantiers] = useState([]);
  const [selectionId, setSelectionId] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setChantiers(await chantierService.liste());
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }, []);

  const supprimer = useCallback(async (id) => {
    await chantierService.supprimer(id);
    setChantiers((liste) => liste.filter((c) => c.id !== id));
  }, []);

  // Changement de compte : on oublie les données du précédent
  useEffect(() => {
    setChantiers([]);
    setSelectionId(null);
    setChargement(true);
  }, [utilisateur?.id]);

  const selection = chantiers.find((c) => c.id === selectionId) || chantiers[0] || null;

  const valeur = useMemo(
    () => ({ chantiers, chargement, erreur, charger, supprimer, selection, setSelectionId }),
    [chantiers, chargement, erreur, charger, supprimer, selection]
  );

  return <ChantiersContext.Provider value={valeur}>{children}</ChantiersContext.Provider>;
}

export function useChantiers() {
  const contexte = useContext(ChantiersContext);
  if (!contexte) throw new Error('useChantiers doit être utilisé dans ChantiersProvider');
  return contexte;
}
