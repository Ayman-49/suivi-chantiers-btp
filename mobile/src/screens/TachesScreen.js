// Onglet "Tâches" : planning des tâches et incidents, avec filtres par chantier, statut et gravité
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { incidentService } from '../api/incidentService';
import { tacheService } from '../api/tacheService';
import { useAuth } from '../context/AuthContext';
import { useChantiers } from '../context/ChantiersContext';
import { Bouton, Chargement, MessageErreur } from '../components/ui';
import { Apparition, BarreProgression, BoutonFlottant, Choix, Etiquette, Info, Segments } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { formatDate, GRAVITES, STATUTS_TACHE } from '../utils/format';

const VUES = [
  { cle: 'taches', libelle: 'Tâches' },
  { cle: 'incidents', libelle: 'Incidents' },
];
const enOptions = (tous, valeurs) => [
  { cle: '', libelle: tous },
  ...Object.entries(valeurs).map(([cle, v]) => ({ cle, libelle: v.libelle })),
];
const FILTRES_STATUT = enOptions('Tous les statuts', STATUTS_TACHE);
const FILTRES_GRAVITE = enOptions('Toutes les gravités', GRAVITES);

function CarteTache({ tache, onPress }) {
  const { styles } = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.carte, pressed && { opacity: 0.8 }]} onPress={onPress}>
      <View style={styles.entete}>
        <Text style={styles.titre} numberOfLines={2}>{tache.titre}</Text>
        <Etiquette {...STATUTS_TACHE[tache.statut]} />
      </View>
      <Text style={styles.doux} numberOfLines={1}>{tache.chantier_nom}</Text>
      <View style={styles.progression}>
        <View style={{ flex: 1 }}>
          <BarreProgression valeur={tache.avancement} />
        </View>
        <Text style={styles.pourcent}>{tache.avancement} %</Text>
      </View>
      <View style={styles.pied}>
        <Info icone="person-outline" texte={tache.assigne_nom || 'Non assignée'} />
        {tache.date_echeance && <Info icone="calendar-outline" texte={formatDate(tache.date_echeance)} />}
        {tache.en_retard && <Text style={styles.alerte}>En retard</Text>}
      </View>
    </Pressable>
  );
}

function CarteIncident({ incident, chef, enCours, onChanger }) {
  const { styles } = useStyles();
  return (
    <View style={[styles.carte, incident.resolu && { opacity: 0.7 }]}>
      <View style={styles.entete}>
        <Etiquette {...GRAVITES[incident.gravite]} />
        <Text style={incident.resolu ? styles.resolu : styles.alerte}>{incident.resolu ? 'Résolu' : 'Ouvert'}</Text>
      </View>
      <Text style={styles.description}>{incident.description}</Text>
      <Text style={styles.doux} numberOfLines={1}>{incident.chantier_nom}</Text>
      <View style={styles.pied}>
        <Info icone="person-outline" texte={incident.auteur_nom || 'Compte supprimé'} />
        <Info icone="time-outline" texte={`${formatDate(incident.cree_le)} à ${incident.cree_le.slice(11, 16)}`} />
      </View>
      {chef && (
        <View style={{ marginTop: 12 }}>
          <Bouton
            titre={incident.resolu ? 'Rouvrir' : 'Marquer comme résolu'}
            icone={incident.resolu ? 'refresh' : 'checkmark'}
            variante="secondaire"
            chargement={enCours}
            onPress={onChanger}
          />
        </View>
      )}
    </View>
  );
}

export default function TachesScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { utilisateur } = useAuth();
  const { chantiers, charger: chargerChantiers } = useChantiers();
  const [vue, setVue] = useState('taches');
  const [chantierId, setChantierId] = useState('');
  const [statut, setStatut] = useState('');
  const [gravite, setGravite] = useState('');
  const [liste, setListe] = useState({ cle: null, elements: [] });
  const [erreur, setErreur] = useState('');
  const [rafraichissement, setRafraichissement] = useState(false);
  const [enCours, setEnCours] = useState(null);

  const chef = utilisateur.role === 'chef_chantier';
  const taches = vue === 'taches';
  const filtre = taches ? statut : gravite;
  const cle = `${vue}-${chantierId}-${filtre}`;
  const peutAjouter = taches ? chef : utilisateur.role !== 'admin';

  // Ouverture depuis le détail d'un chantier : on filtre sur ce chantier
  useEffect(() => {
    if (route.params?.chantierId) {
      setChantierId(route.params.chantierId);
      setStatut('');
      setGravite('');
    }
  }, [route.params]);

  // Le chantier filtré a pu être supprimé entre-temps
  useEffect(() => {
    if (chantierId && chantiers.length && !chantiers.some((c) => c.id === chantierId)) setChantierId('');
  }, [chantiers, chantierId]);

  const lire = useCallback(
    () =>
      vue === 'taches'
        ? tacheService.liste({ chantier_id: chantierId, statut: filtre })
        : incidentService.liste({ chantier_id: chantierId, gravite: filtre }),
    [vue, chantierId, filtre]
  );

  useFocusEffect(
    useCallback(() => {
      chargerChantiers();
    }, [chargerChantiers])
  );

  useFocusEffect(
    useCallback(() => {
      let actif = true; // ignore une réponse arrivée après un changement de filtre
      setErreur('');
      lire()
        .then((elements) => actif && setListe({ cle, elements }))
        .catch((e) => actif && setErreur(e.message));
      return () => {
        actif = false;
      };
    }, [lire, cle])
  );

  async function rafraichir() {
    setRafraichissement(true);
    try {
      setErreur('');
      setListe({ cle, elements: await lire() });
    } catch (e) {
      setErreur(e.message);
    } finally {
      setRafraichissement(false);
    }
  }

  async function changerEtat(incident) {
    setEnCours(incident.id);
    try {
      setErreur('');
      await incidentService.changerEtat(incident.id, !incident.resolu);
      setListe({ cle, elements: await lire() });
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnCours(null);
    }
  }

  const pret = liste.cle === cle;

  return (
    <View style={styles.page}>
      <View style={styles.barre}>
        <View style={styles.barreContenu}>
          <Segments options={VUES} valeur={vue} onChange={setVue} />
          {chantiers.length > 1 && (
            <Choix
              options={[{ cle: '', libelle: 'Tous les chantiers' }, ...chantiers.map((c) => ({ cle: c.id, libelle: c.nom }))]}
              valeur={chantierId}
              onChange={setChantierId}
              defilant
            />
          )}
          <Choix
            key={vue}
            options={taches ? FILTRES_STATUT : FILTRES_GRAVITE}
            valeur={filtre}
            onChange={taches ? setStatut : setGravite}
            defilant
          />
        </View>
      </View>

      {!pret && !erreur ? (
        <Chargement />
      ) : (
        <FlatList
          data={pret ? liste.elements : []}
          keyExtractor={(e) => `${vue}-${e.id}`}
          contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={rafraichissement} onRefresh={rafraichir} />}
          ListHeaderComponent={<MessageErreur message={erreur} />}
          ListEmptyComponent={
            !erreur ? <Text style={styles.vide}>{taches ? 'Aucune tâche.' : 'Aucun incident.'}</Text> : null
          }
          renderItem={({ item, index }) => (
            <Apparition rang={index}>
              {taches ? (
                <CarteTache tache={item} onPress={() => navigation.navigate('DetailTache', { id: item.id })} />
              ) : (
                <CarteIncident
                  incident={item}
                  chef={chef}
                  enCours={enCours === item.id}
                  onChanger={() => changerEtat(item)}
                />
              )}
            </Apparition>
          )}
        />
      )}

      {peutAjouter && (
        <BoutonFlottant
          icone={taches ? 'add' : 'warning-outline'}
          libelle={taches ? 'Nouvelle tâche' : 'Signaler un incident'}
          onPress={() => navigation.navigate(taches ? 'FormulaireTache' : 'FormulaireIncident', { chantierId: chantierId || null })}
        />
      )}
    </View>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  barre: { backgroundColor: couleurs.entete, borderBottomWidth: 1, borderColor: couleurs.bordure },
  barreContenu: { ...largeurMax, paddingHorizontal: espace.m, paddingTop: espace.xs, paddingBottom: 12, gap: 10 },
  carte: {
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    padding: espace.m,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titre: { flex: 1, fontSize: 16, fontWeight: '600', color: couleurs.texte, marginRight: 12 },
  doux: { fontSize: 13, color: couleurs.texteDoux, marginTop: 3 },
  description: { fontSize: 15, lineHeight: 21, color: couleurs.texte, marginTop: 10 },
  progression: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  pourcent: { width: 52, textAlign: 'right', fontSize: 13, fontWeight: '600', color: couleurs.texte, fontVariant: ['tabular-nums'] },
  pied: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 10 },
  alerte: { fontSize: 13, fontWeight: '600', color: couleurs.erreur },
  resolu: { fontSize: 13, fontWeight: '600', color: couleurs.succes },
  vide: { textAlign: 'center', color: couleurs.texteDoux, marginTop: espace.xl },
}));
