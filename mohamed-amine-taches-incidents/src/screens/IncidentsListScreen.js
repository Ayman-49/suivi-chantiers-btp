import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getIncidents, resoudreIncident } from '../services/incidentsService';
import { getChantiers } from '../services/chantiersService';

const FILTRES_GRAVITE = [
  { label: 'Toutes', valeur: '' },
  { label: 'Faible', valeur: 'faible' },
  { label: 'Moyenne', valeur: 'moyenne' },
  { label: 'Élevée', valeur: 'elevee' },
  { label: 'Critique', valeur: 'critique' },
];
const FILTRES_STATUT = [
  { label: 'Tous', valeur: '' },
  { label: 'Ouverts', valeur: 'ouvert' },
  { label: 'Résolus', valeur: 'resolu' },
];

const COULEURS = {
  faible: '#2e7d32',
  moyenne: '#f9a825',
  elevee: '#ef6c00',
  critique: '#c62828',
};

const LIBELLES = {
  faible: 'Faible',
  moyenne: 'Moyenne',
  elevee: 'Élevée',
  critique: 'Critique',
};

export default function IncidentsListScreen() {
  const [incidents, setIncidents] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [graviteFiltre, setGraviteFiltre] = useState('');
  const [statutFiltre, setStatutFiltre] = useState('');
  const [resolutionEnCours, setResolutionEnCours] = useState(null);
  const [chantiers, setChantiers] = useState([]);
  const [chantierId, setChantierId] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const data = await getIncidents({ gravite: graviteFiltre, statut: statutFiltre, chantier_id: chantierId });
      setIncidents(Array.isArray(data) ? data : []);
    } catch (e) {
      setErreur(e.message || 'Impossible de charger les incidents.');
    } finally {
      setChargement(false);
    }
  }, [graviteFiltre, statutFiltre, chantierId]);

  const resoudre = async (incident) => {
    setResolutionEnCours(incident.id);
    try {
      await resoudreIncident(incident.id);
      await charger();
    } catch (e) {
      setErreur(e.message || 'Impossible de résoudre cet incident.');
    } finally {
      setResolutionEnCours(null);
    }
  };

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

  const renderIncident = ({ item }) => {
    const gravite = String(item.gravite || '').toLowerCase();
    const resolu = item.statut === 'resolu' || item.statut === 'résolu' || item.resolu === true;

    return (
      <View style={styles.carte}>
        <View style={styles.ligne}>
          <Text style={styles.titre}>{item.titre || 'Incident sans titre'}</Text>
          <Text style={[styles.badge, { backgroundColor: COULEURS[gravite] || '#757575' }]}>
            {LIBELLES[gravite] || item.gravite || 'Non précisée'}
          </Text>
        </View>
        {!!item.description && <Text style={styles.description}>{item.description}</Text>}
        <Text style={[styles.statut, resolu ? styles.statutResolu : styles.statutOuvert]}>
          {resolu ? 'Résolu' : 'Ouvert'}
        </Text>
        {!resolu && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Résoudre l’incident ${item.titre || ''}`}
            style={[styles.resoudre, resolutionEnCours === item.id && styles.desactive]}
            disabled={resolutionEnCours !== null}
            onPress={() => resoudre(item)}
          >
            <Text style={styles.resoudreTexte}>
              {resolutionEnCours === item.id ? 'Résolution…' : 'Marquer comme résolu'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.conteneur}>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.bouton}
        onPress={() => router.push('/incidents/nouveau')}
      >
        <Text style={styles.boutonTexte}>+ Signaler un incident</Text>
      </TouchableOpacity>

      <View style={styles.filtres}>
        {FILTRES_GRAVITE.map((filtre) => (
          <TouchableOpacity
            key={filtre.valeur || 'toutes'}
            accessibilityRole="button"
            accessibilityState={{ selected: graviteFiltre === filtre.valeur }}
            style={[styles.filtre, graviteFiltre === filtre.valeur && styles.filtreActif]}
            onPress={() => setGraviteFiltre(filtre.valeur)}
          >
            <Text style={[styles.filtreTexte, graviteFiltre === filtre.valeur && styles.filtreTexteActif]}>
              {filtre.label}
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
              style={[styles.filtre, String(chantierId) === String(chantier.id) && styles.filtreActifStatut]}
              onPress={() => setChantierId(chantier.id)}
            >
              <Text style={[styles.filtreTexte, String(chantierId) === String(chantier.id) && styles.filtreTexteActif]}>
                {chantier.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <View style={styles.filtres}>
        {FILTRES_STATUT.map((filtre) => (
          <TouchableOpacity key={filtre.valeur || 'tous-statuts'} accessibilityRole="button"
            accessibilityState={{ selected: statutFiltre === filtre.valeur }}
            style={[styles.filtre, statutFiltre === filtre.valeur && styles.filtreActifStatut]}
            onPress={() => setStatutFiltre(filtre.valeur)}>
            <Text style={[styles.filtreTexte, statutFiltre === filtre.valeur && styles.filtreTexteActif]}>{filtre.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {chargement ? (
        <ActivityIndicator size="large" style={styles.chargement} />
      ) : erreur ? (
        <View style={styles.centre}>
          <Text style={styles.erreur}>{erreur}</Text>
          <TouchableOpacity style={styles.boutonSecondaire} onPress={charger}>
            <Text style={styles.boutonSecondaireTexte}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={incidents}
          keyExtractor={(item, index) => String(item.id ?? index)}
          renderItem={renderIncident}
          contentContainerStyle={styles.liste}
          ListEmptyComponent={<Text style={styles.vide}>Aucun incident trouvé.</Text>}
          refreshing={chargement}
          onRefresh={charger}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: '#f4f6f8' },
  bouton: { margin: 12, marginBottom: 0, backgroundColor: '#c62828', padding: 14, borderRadius: 8, alignItems: 'center' },
  boutonTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
  liste: { padding: 12, flexGrow: 1 },
  filtres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  filtre: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 18, backgroundColor: '#e0e0e0' },
  filtreActif: { backgroundColor: '#c62828' },
  filtreActifStatut: { backgroundColor: '#1565c0' },
  filtreTexte: { color: '#333' },
  filtreTexteActif: { color: '#fff', fontWeight: '600' },
  carte: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, elevation: 2 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titre: { flex: 1, marginRight: 8, fontSize: 16, fontWeight: '600', color: '#222' },
  badge: { color: '#fff', fontSize: 12, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, overflow: 'hidden' },
  description: { marginTop: 8, color: '#555' },
  statut: { alignSelf: 'flex-start', marginTop: 10, fontSize: 12, fontWeight: '600' },
  statutOuvert: { color: '#c62828' },
  statutResolu: { color: '#2e7d32' },
  resoudre: { alignSelf: 'flex-start', marginTop: 12, backgroundColor: '#2e7d32', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 7 },
  resoudreTexte: { color: '#fff', fontWeight: '600' },
  desactive: { opacity: 0.55 },
  chargement: { marginTop: 40 },
  centre: { alignItems: 'center', padding: 20, marginTop: 24 },
  erreur: { color: '#c62828', textAlign: 'center', marginBottom: 12 },
  boutonSecondaire: { backgroundColor: '#1565c0', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8 },
  boutonSecondaireTexte: { color: '#fff' },
  vide: { textAlign: 'center', marginTop: 40, color: '#666' },
});
