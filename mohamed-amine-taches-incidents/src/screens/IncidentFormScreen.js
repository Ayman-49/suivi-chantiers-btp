import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { createIncident } from '../services/incidentsService';
import { getChantiers } from '../services/chantiersService';
import { router } from 'expo-router';

const GRAVITES = [
  { label: 'Faible', valeur: 'faible', couleur: '#2e7d32' },
  { label: 'Moyenne', valeur: 'moyenne', couleur: '#f9a825' },
  { label: 'Élevée', valeur: 'elevee', couleur: '#ef6c00' },
  { label: 'Critique', valeur: 'critique', couleur: '#c62828' },
];

export default function IncidentFormScreen() {
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [gravite, setGravite] = useState('');
  const [chantiers, setChantiers] = useState([]);
  const [chantierId, setChantierId] = useState(null);
  const [chargementChantiers, setChargementChantiers] = useState(true);
  const [erreurChantiers, setErreurChantiers] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const chargerChantiers = async () => {
    try {
      const liste = await getChantiers();
      setChantiers(liste);
      if (liste.length > 0) setChantierId(liste[0].id);
      setErreurChantiers(null);
    } catch (e) {
      setErreurChantiers(e.message);
    } finally {
      setChargementChantiers(false);
    }
  };

  useEffect(() => {
    let actif = true;
    getChantiers()
      .then((liste) => {
        if (!actif) return;
        setChantiers(liste);
        if (liste.length > 0) setChantierId(liste[0].id);
        setErreurChantiers(null);
      })
      .catch((e) => {
        if (actif) setErreurChantiers(e.message);
      })
      .finally(() => {
        if (actif) setChargementChantiers(false);
      });

    return () => {
      actif = false;
    };
  }, []);

  const reessayerChargement = () => {
    setChargementChantiers(true);
    chargerChantiers();
  };

  const envoyer = async () => {
    if (chantierId === null) {
      Alert.alert('Champ manquant', 'Choisissez un chantier.');
      return;
    }
    if (titre.trim() === '') {
      Alert.alert('Champ manquant', 'Le titre est obligatoire.');
      return;
    }
    if (gravite === '') {
      Alert.alert('Champ manquant', 'Choisissez une gravité.');
      return;
    }
    setEnvoi(true);
    try {
      await createIncident({
        chantier_id: chantierId,
        titre: titre.trim(),
        description: description.trim(),
        gravite,
      });
      Alert.alert('Succès', 'Incident signalé.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <ScrollView style={styles.conteneur} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Chantier *</Text>
      {chargementChantiers ? (
        <ActivityIndicator style={{ alignSelf: 'flex-start' }} />
      ) : erreurChantiers ? (
        <View>
          <Text style={styles.erreur}>{erreurChantiers}</Text>
          <TouchableOpacity onPress={reessayerChargement} style={styles.reessayer}>
            <Text style={styles.reessayerTexte}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.gravites}>
          {chantiers.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[
                styles.gravite,
                { borderColor: '#1565c0' },
                chantierId === c.id && { backgroundColor: '#1565c0' },
              ]}
              onPress={() => setChantierId(c.id)}
            >
              <Text style={[styles.graviteTexte, chantierId === c.id && { color: '#fff' }]}>
                {c.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.label}>Titre *</Text>
      <TextInput
        style={styles.input}
        value={titre}
        onChangeText={setTitre}
        placeholder="Ex : Échafaudage instable"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
        value={description}
        onChangeText={setDescription}
        placeholder="Décrivez le problème"
        multiline
      />

      <Text style={styles.label}>Gravité *</Text>
      <View style={styles.gravites}>
        {GRAVITES.map((g) => (
          <TouchableOpacity
            key={g.valeur}
            style={[
              styles.gravite,
              { borderColor: g.couleur },
              gravite === g.valeur && { backgroundColor: g.couleur },
            ]}
            onPress={() => setGravite(g.valeur)}
          >
            <Text style={[styles.graviteTexte, gravite === g.valeur && { color: '#fff' }]}>
              {g.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.envoyer, envoi && { opacity: 0.5 }]}
        disabled={envoi}
        onPress={envoyer}
      >
        <Text style={styles.envoyerTexte}>{envoi ? 'Envoi...' : "Signaler l'incident"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, padding: 20, backgroundColor: '#f4f6f8' },
  label: { marginTop: 16, marginBottom: 6, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  gravites: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gravite: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2 },
  graviteTexte: { fontWeight: '600', color: '#333' },
  erreur: { color: '#c62828', marginBottom: 8 },
  reessayer: { alignSelf: 'flex-start', backgroundColor: '#1565c0', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 8 },
  reessayerTexte: { color: '#fff', fontWeight: '600' },
  envoyer: { backgroundColor: '#c62828', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 28, marginBottom: 40 },
  envoyerTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
