import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useChantiers } from '../context/ChantiersContext';
import { Chargement, MessageErreur } from '../components/ui';
import { Apparition, BadgeStatut, BarreProgression, BoutonFlottant, Choix, Info, Recherche } from '../components/chantier';
import { CarteInclinable, MiniBatiment } from '../components/Batiment3D';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { confirmerSuppression } from '../utils/confirmer';
import { formatDate, STATUTS } from '../utils/format';

const FILTRES = [{ cle: '', libelle: 'Tous' }, ...Object.entries(STATUTS).map(([cle, s]) => ({ cle, libelle: s.libelle }))];

export default function ChantiersScreen({ navigation }) {
  const { styles, couleurs } = useStyles();
  const { utilisateur } = useAuth();
  const { chantiers, chargement, erreur, charger, supprimer } = useChantiers();
  const [erreurSuppression, setErreurSuppression] = useState('');
  const admin = utilisateur.role === 'admin';
  const [statut, setStatut] = useState('');
  const [recherche, setRecherche] = useState('');
  const [rafraichissement, setRafraichissement] = useState(false);
  const gestionnaire = utilisateur.role !== 'ouvrier';

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  const texte = recherche.trim().toLowerCase();
  const visibles = chantiers.filter(
    (c) =>
      (!statut || c.statut === statut) &&
      (!texte || `${c.nom} ${c.client || ''} ${c.adresse || ''}`.toLowerCase().includes(texte))
  );

  async function rafraichir() {
    setRafraichissement(true);
    await charger();
    setRafraichissement(false);
  }

  function demanderSuppression(chantier) {
    confirmerSuppression(
      `Supprimer « ${chantier.nom} » avec ses tâches, incidents, rapports et matériaux ? Cette action est définitive.`,
      async () => {
        try {
          setErreurSuppression('');
          await supprimer(chantier.id);
        } catch (e) {
          setErreurSuppression(e.message);
        }
      }
    );
  }

  if (chargement) return <Chargement />;

  const resume = [
    { valeur: chantiers.length, libelle: 'Chantiers' },
    { valeur: chantiers.filter((c) => c.statut === 'en_cours').length, libelle: 'En cours' },
    { valeur: chantiers.filter((c) => c.en_retard).length, libelle: 'En retard', alerte: true },
    { valeur: chantiers.reduce((n, c) => n + c.incidents_ouverts, 0), libelle: 'Incidents', alerte: true },
  ];

  return (
    <View style={styles.page}>
      <View style={styles.barre}>
        <View style={styles.barreContenu}>
          <Recherche valeur={recherche} onChange={setRecherche} indication="Chantier, client ou ville" />
          <Choix options={FILTRES} valeur={statut} onChange={setStatut} defilant />
        </View>
      </View>

      <FlatList
        data={visibles}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: 96 }}
        refreshControl={<RefreshControl refreshing={rafraichissement} onRefresh={rafraichir} />}
        ListHeaderComponent={
          <>
            <MessageErreur message={erreur || erreurSuppression} />
            <View style={styles.resume}>
              <View style={styles.chiffres}>
                {resume.map((r, i) => (
                  <View key={r.libelle} style={[styles.chiffre, i > 0 && styles.separe]}>
                    <Text style={[styles.valeur, r.alerte && r.valeur > 0 && { color: couleurs.erreur }]}>{r.valeur}</Text>
                    <Text style={styles.libelle} numberOfLines={1}>{r.libelle}</Text>
                  </View>
                ))}
              </View>
              {gestionnaire && (
                <Pressable
                  style={({ pressed }) => [styles.lien, pressed && { backgroundColor: couleurs.fond }]}
                  onPress={() => navigation.navigate('TableauBord')}
                >
                  <Text style={styles.lienTexte}>Tableau de bord</Text>
                  <Ionicons name="chevron-forward" size={18} color={couleurs.texteDoux} />
                </Pressable>
              )}
            </View>
          </>
        }
        ListEmptyComponent={!erreur ? <Text style={styles.vide}>Aucun chantier.</Text> : null}
        renderItem={({ item, index }) => (
          <Apparition rang={index}>
            <CarteInclinable style={styles.carte} onPress={() => navigation.navigate('DetailChantier', { id: item.id })}>
              <MiniBatiment avancement={item.avancement} />
              <View style={{ flex: 1 }}>
              <View style={styles.entete}>
                <Text style={styles.nom} numberOfLines={1}>{item.nom}</Text>
                <BadgeStatut statut={item.statut} />
              </View>
              <Text style={styles.infos} numberOfLines={1}>
                {[item.client, item.adresse].filter(Boolean).join(' · ') || 'Sans adresse'}
              </Text>
              <View style={styles.progression}>
                <View style={{ flex: 1 }}>
                  <BarreProgression valeur={item.avancement} />
                </View>
                <Text style={styles.pourcent}>{item.avancement} %</Text>
              </View>
              <View style={[styles.pied, admin && { paddingRight: 34 }]}>
                <Info icone="calendar-outline" texte={`Fin le ${formatDate(item.date_fin_prevue)}`} />
                {item.en_retard && <Text style={styles.alerte}>En retard</Text>}
                {item.incidents_ouverts > 0 && (
                  <Text style={styles.alerte}>
                    {item.incidents_ouverts} incident{item.incidents_ouverts > 1 ? 's' : ''}
                  </Text>
                )}
              </View>
              </View>
            </CarteInclinable>
            {admin && (
              <Pressable
                style={({ pressed }) => [styles.supprimer, pressed && { backgroundColor: couleurs.erreurFond }]}
                onPress={() => demanderSuppression(item)}
                accessibilityRole="button"
                accessibilityLabel={`Supprimer ${item.nom}`}
              >
                <Ionicons name="trash-outline" size={19} color={couleurs.erreur} />
              </Pressable>
            )}
          </Apparition>
        )}
      />

      {gestionnaire && <BoutonFlottant icone="add" libelle="Nouveau chantier" onPress={() => navigation.navigate('FormulaireChantier', {})} />}
    </View>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  barre: { backgroundColor: couleurs.entete, borderBottomWidth: 1, borderColor: couleurs.bordure },
  barreContenu: { ...largeurMax, paddingHorizontal: espace.m, paddingTop: espace.xs, paddingBottom: 12, gap: 10 },
  resume: {
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    marginBottom: espace.m,
    overflow: 'hidden',
  },
  chiffres: { flexDirection: 'row', paddingVertical: 14 },
  chiffre: { flex: 1, paddingHorizontal: 12 },
  separe: { borderLeftWidth: 1, borderColor: couleurs.bordure },
  valeur: { fontSize: 24, fontWeight: '700', color: couleurs.texte, fontVariant: ['tabular-nums'] },
  libelle: { fontSize: 12, color: couleurs.texteDoux, marginTop: 2 },
  lien: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 46,
    borderTopWidth: 1,
    borderColor: couleurs.bordure,
  },
  lienTexte: { fontSize: 14, fontWeight: '600', color: couleurs.texte },
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  supprimer: {
    position: 'absolute',
    right: 5,
    bottom: 15,
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nom: { flex: 1, fontSize: 16, fontWeight: '600', color: couleurs.texte, marginRight: 12 },
  infos: { fontSize: 13, color: couleurs.texteDoux, marginTop: 3 },
  progression: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  pourcent: { width: 52, textAlign: 'right', fontSize: 13, fontWeight: '600', color: couleurs.texte, fontVariant: ['tabular-nums'] },
  pied: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 12 },
  alerte: { fontSize: 13, fontWeight: '600', color: couleurs.erreur },
  vide: { textAlign: 'center', color: couleurs.texteDoux, marginTop: espace.xl },
}));
