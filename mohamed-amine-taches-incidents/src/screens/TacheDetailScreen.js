import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator, Alert, StyleSheet,
} from 'react-native';
import { getTache, updateAvancement } from '../services/tachesService';
import { useLocalSearchParams } from 'expo-router';

const LIBELLES = { a_faire: 'À faire', en_cours: 'En cours', terminee: 'Terminée' };

export default function TacheDetailScreen() {
  const { id } = useLocalSearchParams();
  const [tache, setTache] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setTache(await getTache(id));
      } catch (e) {
        setErreur(e.message);
      } finally {
        setChargement(false);
      }
    })();
  }, [id]);

  const changerAvancement = async (delta) => {
    const nouvelle = Math.min(100, Math.max(0, tache.avancement + delta));
    if (nouvelle === tache.avancement) return;
    setEnregistrement(true);
    try {
      setTache(await updateAvancement(id, nouvelle));
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setEnregistrement(false);
    }
  };

  if (chargement) return <ActivityIndicator size="large" style={{ marginTop: 40 }} />;
  if (erreur) return <Text style={styles.erreur}>{erreur}</Text>;

  return (
    <View style={styles.conteneur}>
      <Text style={styles.titre}>{tache.titre}</Text>
      <Text style={styles.statut}>Statut : {LIBELLES[tache.statut]}</Text>

      <Text style={styles.label}>Description</Text>
      <Text style={styles.valeur}>{tache.description || 'Aucune description.'}</Text>

      <Text style={styles.label}>Période</Text>
      <Text style={styles.valeur}>
        {tache.date_debut || '—'} → {tache.date_fin || '—'}
      </Text>

      <Text style={styles.label}>Avancement</Text>
      <View style={styles.barreFond}>
        <View style={[styles.barre, { width: `${tache.avancement}%` }]} />
      </View>
      <Text style={styles.pourcent}>{tache.avancement} %</Text>

      <View style={styles.boutons}>
        <TouchableOpacity
          style={[styles.bouton, enregistrement && styles.desactive]}
          disabled={enregistrement}
          onPress={() => changerAvancement(-10)}
        >
          <Text style={styles.boutonTexte}>− 10 %</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.bouton, enregistrement && styles.desactive]}
          disabled={enregistrement}
          onPress={() => changerAvancement(10)}
        >
          <Text style={styles.boutonTexte}>+ 10 %</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, padding: 20, backgroundColor: '#f4f6f8' },
  titre: { fontSize: 22, fontWeight: '700' },
  statut: { marginTop: 4, color: '#555' },
  label: { marginTop: 18, fontWeight: '600', color: '#333' },
  valeur: { marginTop: 4, color: '#444' },
  barreFond: { height: 12, backgroundColor: '#e0e0e0', borderRadius: 6, marginTop: 8 },
  barre: { height: 12, backgroundColor: '#1565c0', borderRadius: 6 },
  pourcent: { marginTop: 6, fontSize: 18, fontWeight: '600' },
  boutons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  bouton: { flex: 1, backgroundColor: '#1565c0', padding: 14, borderRadius: 8, alignItems: 'center' },
  desactive: { opacity: 0.5 },
  boutonTexte: { color: '#fff', fontWeight: '600', fontSize: 16 },
  erreur: { color: '#c62828', textAlign: 'center', marginTop: 40 },
});
