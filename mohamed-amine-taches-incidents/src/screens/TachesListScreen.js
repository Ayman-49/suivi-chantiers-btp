import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getTaches } from '../services/tachesService';
import { getChantiers } from '../services/chantiersService';

const FILTRES = [
  { label: 'Toutes', valeur: '' },
  { label: 'À faire', valeur: 'a_faire' },
  { label: 'En cours', valeur: 'en_cours' },
  { label: 'Terminées', valeur: 'terminee' },
];

const LIBELLES = { a_faire: 'À faire', en_cours: 'En cours', terminee: 'Terminée' };
const COULEURS = { a_faire: '#9e9e9e', en_cours: '#f9a825', terminee: '#2e7d32' };

export default function TachesListScreen() {
  const [taches, setTaches] = useState([]);
  const [statut, setStatut] = useState('');
  const [chantiers, setChantiers] = useState([]);
  const [chantierId, setChantierId] = useState('');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const data = await getTaches({ statut, chantier_id: chantierId });
      setTaches(data);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }, [statut, chantierId]);

  // Recharge la liste à chaque fois que l'écran reprend le focus
  // (au premier affichage, au retour du détail, ou quand le filtre change)
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  useFocusEffect(
    useCallback(() => {
      let actif = true;
      getChantiers().then((data) => {
        if (actif) setChantiers(Array.isArray(data) ? data : []);
      }).catch(() => {});
      return () => { actif = false; };
    }, [])
  );

  const renderTache = ({ item }) => (
    <TouchableOpacity
      style={styles.carte}
      onPress={() => router.push(`/taches/${item.id}`)}
    >
      <View style={styles.ligne}>
        <Text style={styles.titre}>{item.titre}</Text>
        <Text style={[styles.badge, { backgroundColor: COULEURS[item.statut] }]}>
          {LIBELLES[item.statut]}
        </Text>
      </View>
      <View style={styles.barreFond}>
        <View style={[styles.barre, { width: `${item.avancement}%` }]} />
      </View>
      <Text style={styles.pourcent}>{item.avancement} %</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.conteneur}>
      <View style={styles.filtres}>
        {FILTRES.map((f) => (
          <TouchableOpacity
            key={f.valeur}
            style={[styles.filtre, statut === f.valeur && styles.filtreActif]}
            onPress={() => setStatut(f.valeur)}
          >
            <Text style={[styles.filtreTexte, statut === f.valeur && styles.filtreTexteActif]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {chantiers.length > 1 && (
        <View style={styles.filtres}>
          {[{ id: '', nom: 'Tous les chantiers' }, ...chantiers].map((chantier) => (
            <TouchableOpacity
              key={String(chantier.id || 'tous')}
              accessibilityRole="button"
              accessibilityState={{ selected: String(chantierId) === String(chantier.id) }}
              style={[styles.filtre, String(chantierId) === String(chantier.id) && styles.filtreActif]}
              onPress={() => setChantierId(chantier.id)}
            >
              <Text style={[styles.filtreTexte, String(chantierId) === String(chantier.id) && styles.filtreTexteActif]}>
                {chantier.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {chargement ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : erreur ? (
        <View style={styles.centre}>
          <Text style={styles.erreur}>{erreur}</Text>
          <TouchableOpacity onPress={charger} style={styles.bouton}>
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={taches}
          keyExtractor={(t) => String(t.id)}
          renderItem={renderTache}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={<Text style={styles.vide}>Aucune tâche trouvée.</Text>}
          refreshing={chargement}
          onRefresh={charger}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/taches/nouveau')}>
  <Text style={styles.fabTexte}>＋ Nouvelle tâche</Text>
</TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#f4f6f8' },
  filtres: { flexDirection: 'row', padding: 12, gap: 8, flexWrap: 'wrap' },
  filtre: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#e0e0e0' },
  filtreActif: { backgroundColor: '#1565c0' },
  filtreTexte: { color: '#333' },
  filtreTexteActif: { color: '#fff', fontWeight: '600' },
  carte: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, elevation: 2 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titre: { fontSize: 16, fontWeight: '600', flex: 1, marginRight: 8 },
  badge: { color: '#fff', fontSize: 12, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 12, overflow: 'hidden' },
  barreFond: { height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, marginTop: 10 },
  barre: { height: 8, backgroundColor: '#1565c0', borderRadius: 4 },
  pourcent: { marginTop: 4, fontSize: 12, color: '#666' },
  centre: { alignItems: 'center', marginTop: 40, padding: 20 },
  erreur: { color: '#c62828', textAlign: 'center', marginBottom: 12 },
  bouton: { backgroundColor: '#1565c0', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8 },
  boutonTexte: { color: '#fff' },
  vide: { textAlign: 'center', marginTop: 40, color: '#666' },
  fab: { position: 'absolute', right: 16, bottom: 24, backgroundColor: '#1565c0', paddingVertical: 14, paddingHorizontal: 22, borderRadius: 30, elevation: 4 },
fabTexte: { color: '#fff', fontWeight: '700' },
});
