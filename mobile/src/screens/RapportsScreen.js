// Onglet "Rapports" : journal de chantier et stock des matériaux du chantier sélectionné
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { materiauService } from '../api/materiauService';
import { rapportService } from '../api/rapportService';
import { useAuth } from '../context/AuthContext';
import { useChantiers } from '../context/ChantiersContext';
import { Chargement, MessageErreur } from '../components/ui';
import { Apparition, Badge, BarreProgression, BoutonFlottant, Choix, Info, Segments } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { formatDate } from '../utils/format';

const VUES = [
  { cle: 'journal', libelle: 'Journal' },
  { cle: 'materiaux', libelle: 'Matériaux' },
];

export default function RapportsScreen({ navigation }) {
  const { styles, couleurs } = useStyles();
  const { utilisateur } = useAuth();
  const { chantiers, selection, setSelectionId, charger, chargement, erreur: erreurChantiers } = useChantiers();
  const [vue, setVue] = useState('journal');
  const [liste, setListe] = useState({ cle: '', elements: [] });
  const [erreur, setErreur] = useState('');
  const chef = utilisateur.role === 'chef_chantier';
  const chantierId = selection?.id;
  const cle = `${vue}-${chantierId}`;

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  useFocusEffect(
    useCallback(() => {
      if (!chantierId) return undefined;
      let actif = true; // ignore une réponse arrivée après un changement de chantier
      const service = vue === 'journal' ? rapportService : materiauService;
      setErreur('');
      service
        .liste(chantierId)
        .then((elements) => actif && setListe({ cle: `${vue}-${chantierId}`, elements }))
        .catch((e) => actif && setErreur(e.message));
      return () => {
        actif = false;
      };
    }, [vue, chantierId])
  );

  if (chargement) return <Chargement />;
  if (!selection) {
    return (
      <View style={{ padding: espace.m }}>
        <MessageErreur message={erreurChantiers} />
        <Text style={styles.vide}>Aucun chantier à afficher.</Text>
      </View>
    );
  }

  const elements = liste.cle === cle ? liste.elements : [];
  const alertes = vue === 'materiaux' ? elements.filter((m) => m.en_alerte).length : 0;

  return (
    <View style={styles.page}>
      <View style={styles.barre}>
        <View style={styles.barreContenu}>
        <Choix
          options={chantiers.map((c) => ({ cle: c.id, libelle: c.nom }))}
          valeur={selection.id}
          onChange={setSelectionId}
          defilant
        />
        <Segments options={VUES} valeur={vue} onChange={setVue} />
        </View>
      </View>

      <FlatList
        data={elements}
        keyExtractor={(e) => `${vue}-${e.id}`}
        contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: 96 }}
        ListHeaderComponent={
          <>
            <MessageErreur message={erreur} />
            {alertes > 0 && (
              <MessageErreur message={`Stock bas : ${alertes} matériau(x) au seuil d'alerte ou en dessous.`} />
            )}
          </>
        }
        ListEmptyComponent={
          !erreur && liste.cle === cle ? (
            <Text style={styles.vide}>{vue === 'journal' ? 'Aucun rapport.' : 'Aucun matériau.'}</Text>
          ) : null
        }
        renderItem={({ item, index }) => (
          <Apparition rang={index}>
            {vue === 'journal' ? (
              <Pressable style={styles.carte} onPress={() => navigation.navigate('DetailRapport', { id: item.id })}>
                <View style={styles.entete}>
                  <Text style={styles.titre}>{formatDate(item.date_rapport)}</Text>
                  <Ionicons name="chevron-forward" size={20} color={couleurs.texteDoux} />
                </View>
                <Text style={styles.texte} numberOfLines={2}>{item.description}</Text>
                <View style={styles.pied}>
                  <Info icone="partly-sunny-outline" texte={item.meteo || 'Météo —'} />
                  <Info icone="people-outline" texte={`${item.nb_ouvriers} ouvriers`} />
                  <Info icone="image-outline" texte={`${item.nb_photos} photos`} />
                </View>
              </Pressable>
            ) : (
              <Pressable
                style={styles.carte}
                disabled={!chef}
                onPress={() => navigation.navigate('FormulaireMateriau', { materiau: item, chantierId })}
              >
                <View style={styles.entete}>
                  <Text style={styles.titre}>{item.nom}</Text>
                  {item.en_alerte && <Badge libelle="Stock bas" couleur={couleurs.erreur} icone="alert-circle" />}
                </View>
                <Text style={styles.quantite}>
                  {item.quantite_stock} {item.unite}
                </Text>
                {/* la barre est pleine à deux fois le seuil */}
                <BarreProgression
                  couleur={item.en_alerte ? couleurs.erreur : couleurs.succes}
                  valeur={item.seuil_alerte ? Math.min(100, (item.quantite_stock * 50) / item.seuil_alerte) : 100}
                />
                <Text style={styles.seuil}>Seuil d'alerte : {item.seuil_alerte} {item.unite}</Text>
              </Pressable>
            )}
          </Apparition>
        )}
      />

      {chef && (
        <BoutonFlottant
          icone="add"
          libelle={vue === 'journal' ? 'Nouveau rapport' : 'Nouveau matériau'}
          onPress={() =>
            vue === 'journal'
              ? navigation.navigate('FormulaireRapport', { chantierId })
              : navigation.navigate('FormulaireMateriau', { chantierId })
          }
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
    marginBottom: 12,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titre: { fontSize: 16, fontWeight: '600', color: couleurs.texte },
  texte: { color: couleurs.texte, lineHeight: 20, marginTop: espace.xs },
  pied: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: 12 },
  quantite: { fontSize: 22, fontWeight: '700', color: couleurs.texte, marginTop: 2, marginBottom: 10 },
  seuil: { fontSize: 13, color: couleurs.texteDoux, marginTop: espace.s },
  vide: { textAlign: 'center', color: couleurs.texteDoux, marginTop: espace.xl },
}));
