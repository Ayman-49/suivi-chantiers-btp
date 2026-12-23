// Détail d'une tâche et mise à jour de son avancement
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { tacheService } from '../api/tacheService';
import { useAuth } from '../context/AuthContext';
import { Bouton, Carte, Chargement, MessageErreur } from '../components/ui';
import { BarreProgression, Choix, Etiquette } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { confirmerSuppression } from '../utils/confirmer';
import { formatDate, STATUTS_TACHE } from '../utils/format';

const PALIERS = [0, 25, 50, 75, 100].map((n) => ({ cle: n, libelle: `${n} %` }));
const PAS = [
  { cle: -5, libelle: '− 5 %' },
  { cle: 5, libelle: '+ 5 %' },
];

function Ligne({ libelle, valeur, dernier }) {
  const { styles } = useStyles();
  return (
    <View style={[styles.ligne, dernier && { borderBottomWidth: 0 }]}>
      <Text style={styles.doux}>{libelle}</Text>
      <Text style={styles.valeur}>{valeur}</Text>
    </View>
  );
}

export default function TacheDetailScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { id } = route.params;
  const { utilisateur } = useAuth();
  const chef = utilisateur.role === 'chef_chantier';
  const [tache, setTache] = useState(null);
  const [avancement, setAvancement] = useState(0);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let actif = true;
      tacheService
        .detail(id)
        .then((t) => {
          if (!actif) return;
          setErreur('');
          setTache(t);
          setAvancement(t.avancement);
        })
        .catch((e) => actif && setErreur(e.message));
      return () => {
        actif = false;
      };
    }, [id])
  );

  async function enregistrer() {
    setErreur('');
    setEnvoi(true);
    try {
      const t = await tacheService.avancer(id, avancement);
      setTache(t);
      setAvancement(t.avancement);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  const supprimer = () =>
    confirmerSuppression(`Supprimer la tâche « ${tache.titre} » ?`, async () => {
      try {
        await tacheService.supprimer(id);
        navigation.goBack();
      } catch (e) {
        setErreur(e.message);
      }
    });

  if (!tache) {
    return erreur ? (
      <View style={{ padding: espace.m }}>
        <MessageErreur message={erreur} />
      </View>
    ) : (
      <Chargement />
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.contenu}>
      <MessageErreur message={erreur} />
      <Carte>
        <Etiquette {...STATUTS_TACHE[tache.statut]} />
        <Text style={styles.titre}>{tache.titre}</Text>
        {tache.en_retard && <Text style={styles.alerte}>Échéance dépassée</Text>}
        {tache.description ? <Text style={styles.description}>{tache.description}</Text> : null}
      </Carte>

      <Text style={styles.section}>Avancement</Text>
      <Carte>
        <Text style={styles.nombre}>{avancement} %</Text>
        <BarreProgression valeur={avancement} />
        {tache.peut_avancer ? (
          <View style={{ marginTop: espace.m, gap: 12 }}>
            <Choix options={PALIERS} valeur={avancement} onChange={setAvancement} />
            <Choix
              options={PAS}
              valeur={null}
              onChange={(n) => setAvancement((a) => Math.max(0, Math.min(100, a + n)))}
            />
            <Bouton
              titre="Enregistrer l’avancement"
              onPress={enregistrer}
              chargement={envoi}
              disabled={avancement === tache.avancement}
            />
          </View>
        ) : (
          <Text style={[styles.doux, { marginTop: 12 }]}>
            Seuls le chef du chantier et l’ouvrier assigné modifient l’avancement.
          </Text>
        )}
      </Carte>

      <Text style={styles.section}>Informations</Text>
      <Carte style={{ paddingVertical: espace.xs }}>
        <Ligne libelle="Chantier" valeur={tache.chantier_nom} />
        <Ligne libelle="Assignée à" valeur={tache.assigne_nom || 'Personne'} />
        <Ligne libelle="Échéance" valeur={formatDate(tache.date_echeance)} dernier />
      </Carte>

      {chef && (
        <View style={{ marginTop: espace.l, gap: espace.s }}>
          <Bouton
            titre="Modifier la tâche"
            icone="create-outline"
            variante="secondaire"
            onPress={() => navigation.navigate('FormulaireTache', { tache })}
          />
          <Bouton titre="Supprimer la tâche" icone="trash-outline" variante="danger" onPress={supprimer} />
        </View>
      )}
    </ScrollView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  titre: { fontSize: 21, fontWeight: '700', color: couleurs.texte, marginTop: 6 },
  alerte: { fontSize: 13, fontWeight: '600', color: couleurs.erreur, marginTop: espace.xs },
  description: { fontSize: 15, lineHeight: 22, color: couleurs.texte, marginTop: 12 },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  nombre: { fontSize: 32, fontWeight: '700', color: couleurs.texte, marginBottom: 10 },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: espace.m,
    borderBottomWidth: 1,
    borderColor: couleurs.bordure,
  },
  doux: { color: couleurs.texteDoux, fontSize: 14 },
  valeur: { flex: 1, textAlign: 'right', color: couleurs.texte, fontWeight: '500' },
}));
