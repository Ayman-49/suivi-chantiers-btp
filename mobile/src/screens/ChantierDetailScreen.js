import { useCallback, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { chantierService } from '../api/chantierService';
import { userService } from '../api/userService';
import { useAuth } from '../context/AuthContext';
import { useChantiers } from '../context/ChantiersContext';
import { Bouton, Carte, Chargement, Initiales, MessageErreur } from '../components/ui';
import { BadgeStatut, BarreProgression, CarteGeo, Choix } from '../components/chantier';
import { Scene3D } from '../components/Batiment3D';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { confirmerSuppression } from '../utils/confirmer';
import { formatBudget, formatDate } from '../utils/format';

function Ligne({ icone, libelle, valeur, dernier }) {
  const { styles, couleurs } = useStyles();
  return (
    <View style={[styles.ligne, dernier && { borderBottomWidth: 0 }]}>
      <Ionicons name={icone} size={18} color={couleurs.texteDoux} />
      <Text style={styles.ligneLibelle}>{libelle}</Text>
      <Text style={styles.ligneValeur}>{valeur}</Text>
    </View>
  );
}

function Raccourci({ icone, libelle, onPress, danger }) {
  const { styles, couleurs } = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.raccourci, pressed && { borderColor: couleurs.texteDoux }]}
    >
      <Ionicons name={icone} size={20} color={danger ? couleurs.erreur : couleurs.texte} />
      <Text style={[styles.raccourciTexte, danger && { color: couleurs.erreur }]}>{libelle}</Text>
    </Pressable>
  );
}

export default function ChantierDetailScreen({ navigation, route }) {
  const { styles, couleurs } = useStyles();
  const { id } = route.params;
  const { utilisateur } = useAuth();
  const { setSelectionId, supprimer } = useChantiers();
  const [chantier, setChantier] = useState(null);
  const [ouvriers, setOuvriers] = useState(null); // liste affichée quand on ajoute un membre
  const [erreur, setErreur] = useState('');
  const gestionnaire = utilisateur.role !== 'ouvrier';

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setChantier(await chantierService.detail(id));
    } catch (e) {
      setErreur(e.message);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  const immeubles = useMemo(() => [{ x: 0, y: 0, etages: 10, avancement: chantier?.avancement || 0 }], [chantier?.avancement]);

  async function executer(action) {
    try {
      setErreur('');
      await action();
    } catch (e) {
      setErreur(e.message);
    }
  }

  const choisirOuvrier = () =>
    executer(async () => {
      const tous = await userService.liste({ role: 'ouvrier' });
      setOuvriers(tous.filter((o) => o.actif && !chantier.equipe.some((m) => m.id === o.id)));
    });

  const ajouter = (utilisateurId) =>
    executer(async () => {
      await chantierService.affecter(id, utilisateurId);
      setOuvriers(null);
      await charger();
    });

  function retirer(membre) {
    Alert.alert('Retirer', `Retirer ${membre.nom} de l'équipe ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: () =>
          executer(async () => {
            await chantierService.retirer(id, membre.id);
            await charger();
          }),
      },
    ]);
  }

  const demanderSuppression = () =>
    confirmerSuppression(
      `Supprimer « ${chantier.nom} » avec ses tâches, incidents, rapports et matériaux ? Cette action est définitive.`,
      () =>
        executer(async () => {
          await supprimer(id);
          navigation.goBack();
        })
    );

  const ouvrirTaches = () => navigation.popTo('Principal', { screen: 'Taches', params: { chantierId: id } });

  function ouvrirJournal() {
    setSelectionId(id);
    navigation.popTo('Principal', { screen: 'Rapports' });
  }

  const ouvrirPointage = () => navigation.navigate('Pointage', { id, nom: chantier.nom });

  if (!chantier) {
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
        <Scene3D
          immeubles={immeubles}
          hauteur={270}
          description={`Immeuble en 3D construit à ${chantier.avancement} %`}
        />
        <BadgeStatut statut={chantier.statut} />
        <Text style={styles.nom}>{chantier.nom}</Text>
        <View style={styles.avancement}>
          <Text style={styles.vide}>Avancement · {chantier.nb_taches} tâches</Text>
          <Text style={styles.pourcent}>{chantier.avancement} %</Text>
        </View>
        <BarreProgression valeur={chantier.avancement} />
      </Carte>

      {gestionnaire ? (
        <View style={styles.raccourcis}>
          <Raccourci icone="checkbox-outline" libelle="Tâches" onPress={ouvrirTaches} />
          <Raccourci icone="time-outline" libelle="Pointages" onPress={ouvrirPointage} />
          <Raccourci icone="document-text-outline" libelle="Journal" onPress={ouvrirJournal} />
          <Raccourci
            icone="create-outline"
            libelle="Modifier"
            onPress={() => navigation.navigate('FormulaireChantier', { chantier })}
          />
          {utilisateur.role === 'admin' && (
            <Raccourci icone="trash-outline" libelle="Supprimer" onPress={demanderSuppression} danger />
          )}
        </View>
      ) : (
        <View style={{ marginTop: espace.m, gap: espace.s }}>
          <Bouton titre="Pointer (GPS)" icone="location-outline" onPress={ouvrirPointage} />
          <Bouton titre="Tâches et incidents" icone="checkbox-outline" variante="secondaire" onPress={ouvrirTaches} />
        </View>
      )}

      <Text style={styles.section}>Informations</Text>
      <Carte style={{ paddingVertical: espace.xs }}>
          <Ligne icone="briefcase-outline" libelle="Client" valeur={chantier.client || '—'} />
          <Ligne icone="location-outline" libelle="Adresse" valeur={chantier.adresse || '—'} />
          <Ligne icone="calendar-outline" libelle="Début" valeur={formatDate(chantier.date_debut)} />
          <Ligne icone="flag-outline" libelle="Fin prévue" valeur={formatDate(chantier.date_fin_prevue)} />
          {gestionnaire && <Ligne icone="cash-outline" libelle="Budget" valeur={formatBudget(chantier.budget)} />}
          <Ligne icone="person-outline" libelle="Chef" valeur={chantier.chef_nom || '—'} dernier />
      </Carte>

      <Text style={styles.section}>Localisation</Text>
      {chantier.latitude !== null ? (
        <>
          <CarteGeo latitude={chantier.latitude} longitude={chantier.longitude} titre={chantier.nom} />
          <View style={{ marginTop: espace.s }}>
            <Bouton
              titre="Itinéraire"
              icone="navigate-outline"
              variante="secondaire"
              onPress={() =>
                Linking.openURL(
                  `https://www.google.com/maps/dir/?api=1&destination=${chantier.latitude},${chantier.longitude}`
                )
              }
            />
          </View>
        </>
      ) : (
        <Text style={styles.vide}>Position non renseignée.</Text>
      )}

      <Text style={styles.section}>Équipe ({chantier.equipe.length})</Text>
      <Carte>
        {chantier.equipe.length === 0 && <Text style={styles.vide}>Aucun ouvrier affecté.</Text>}
        {chantier.equipe.map((m) => (
          <View key={m.id} style={styles.membre}>
            <Initiales nom={m.nom} taille={36} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.membreNom}>{m.nom}</Text>
              <Text style={styles.vide}>Depuis le {formatDate(m.date_affectation)}</Text>
            </View>
            {gestionnaire && (
              <Pressable onPress={() => retirer(m)} hitSlop={10} accessibilityLabel={`Retirer ${m.nom}`}>
                <Ionicons name="close" size={20} color={couleurs.texteDoux} />
              </Pressable>
            )}
          </View>
        ))}
        {gestionnaire && ouvriers === null && (
          <Bouton titre="Ajouter un ouvrier" icone="person-add-outline" variante="secondaire" onPress={choisirOuvrier} />
        )}
        {ouvriers !== null && (
          <>
            <Text style={styles.vide}>
              {ouvriers.length ? 'Touchez un ouvrier pour l’ajouter :' : 'Tous les ouvriers sont déjà affectés.'}
            </Text>
            <View style={{ marginVertical: 12 }}>
              <Choix options={ouvriers.map((o) => ({ cle: o.id, libelle: o.nom }))} valeur={null} onChange={ajouter} />
            </View>
            <Bouton titre="Fermer" variante="secondaire" onPress={() => setOuvriers(null)} />
          </>
        )}
      </Carte>

    </ScrollView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  nom: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3, color: couleurs.texte, marginTop: 6 },
  avancement: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: espace.m, marginBottom: espace.s },
  pourcent: { fontSize: 14, fontWeight: '600', color: couleurs.texte },
  raccourcis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  raccourci: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 5,
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  raccourciTexte: { fontSize: 13, fontWeight: '500', color: couleurs.texte },
  ligne: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: couleurs.bordure },
  ligneLibelle: { width: 90, marginLeft: espace.s, color: couleurs.texteDoux },
  ligneValeur: { flex: 1, color: couleurs.texte, fontWeight: '500', textAlign: 'right' },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  vide: { color: couleurs.texteDoux, fontSize: 13 },
  membre: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  membreNom: { fontWeight: '600', color: couleurs.texte },
}));
