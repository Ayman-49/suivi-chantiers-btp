import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { createTache } from '../services/tachesService';
import { getChantiers } from '../services/chantiersService';
import { getUtilisateurs } from '../services/utilisateursService';
import { router } from 'expo-router';

const FORMAT_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function TacheFormScreen() {
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [chantiers, setChantiers] = useState([]);
  const [chantierId, setChantierId] = useState(null);
  const [ouvriers, setOuvriers] = useState([]);
  const [assigneA, setAssigneA] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = async () => {
    try {
      const [listeChantiers, listeOuvriers] = await Promise.all([
        getChantiers(),
        getUtilisateurs('ouvrier'),
      ]);
      setChantiers(listeChantiers);
      setOuvriers(listeOuvriers);
      if (listeChantiers.length > 0) setChantierId(listeChantiers[0].id);
      setErreur(null);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => {
    let actif = true;
    Promise.all([getChantiers(), getUtilisateurs('ouvrier')])
      .then(([listeChantiers, listeOuvriers]) => {
        if (!actif) return;
        setChantiers(listeChantiers);
        setOuvriers(listeOuvriers);
        if (listeChantiers.length > 0) setChantierId(listeChantiers[0].id);
        setErreur(null);
      })
      .catch((e) => {
        if (actif) setErreur(e.message);
      })
      .finally(() => {
        if (actif) setChargement(false);
      });

    return () => {
      actif = false;
    };
  }, []);

  const reessayerChargement = () => {
    setChargement(true);
    charger();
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
    if (dateDebut && !FORMAT_DATE.test(dateDebut)) {
      Alert.alert('Date invalide', 'Format attendu : AAAA-MM-JJ (ex : 2027-01-15).');
      return;
    }
    if (dateFin && !FORMAT_DATE.test(dateFin)) {
      Alert.alert('Date invalide', 'Format attendu : AAAA-MM-JJ (ex : 2027-02-01).');
      return;
    }
    if (dateDebut && dateFin && dateFin < dateDebut) {
      Alert.alert('Dates incohérentes', 'La date de fin doit être après la date de début.');
      return;
    }

    setEnvoi(true);
    try {
      await createTache({
        chantier_id: chantierId,
        titre: titre.trim(),
        description: description.trim(),
        assigne_a: assigneA,
        date_debut: dateDebut || null,
        date_fin: dateFin || null,
      });
      Alert.alert('Succès', 'Tâche créée.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) return <ActivityIndicator size="large" style={{ marginTop: 40 }} />;

  if (erreur) {
    return (
      <View style={styles.centre}>
        <Text style={styles.erreur}>{erreur}</Text>
        <TouchableOpacity onPress={reessayerChargement} style={styles.reessayer}>
          <Text style={styles.reessayerTexte}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.conteneur} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Chantier *</Text>
      <View style={styles.choix}>
        {chantiers.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.puce, chantierId === c.id && styles.puceActive]}
            onPress={() => setChantierId(c.id)}
          >
            <Text style={[styles.puceTexte, chantierId === c.id && styles.puceTexteActif]}>
              {c.nom}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Titre *</Text>
      <TextInput
        style={styles.input}
        value={titre}
        onChangeText={setTitre}
        placeholder="Ex : Pose des briques"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
        value={description}
        onChangeText={setDescription}
        placeholder="Détails de la tâche"
        multiline
      />

      <Text style={styles.label}>Assigner à</Text>
      <View style={styles.choix}>
        <TouchableOpacity
          style={[styles.puce, assigneA === null && styles.puceActive]}
          onPress={() => setAssigneA(null)}
        >
          <Text style={[styles.puceTexte, assigneA === null && styles.puceTexteActif]}>
            Personne
          </Text>
        </TouchableOpacity>
        {ouvriers.map((o) => (
          <TouchableOpacity
            key={o.id}
            style={[styles.puce, assigneA === o.id && styles.puceActive]}
            onPress={() => setAssigneA(o.id)}
          >
            <Text style={[styles.puceTexte, assigneA === o.id && styles.puceTexteActif]}>
              {o.nom}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Date de début (AAAA-MM-JJ)</Text>
      <TextInput
        style={styles.input}
        value={dateDebut}
        onChangeText={setDateDebut}
        placeholder="2027-01-15"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />

      <Text style={styles.label}>Date de fin (AAAA-MM-JJ)</Text>
      <TextInput
        style={styles.input}
        value={dateFin}
        onChangeText={setDateFin}
        placeholder="2027-02-01"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />

      <TouchableOpacity
        style={[styles.envoyer, envoi && { opacity: 0.5 }]}
        disabled={envoi}
        onPress={envoyer}
      >
        <Text style={styles.envoyerTexte}>{envoi ? 'Création...' : 'Créer la tâche'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, padding: 20, backgroundColor: '#f4f6f8' },
  label: { marginTop: 16, marginBottom: 6, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  choix: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2, borderColor: '#1565c0' },
  puceActive: { backgroundColor: '#1565c0' },
  puceTexte: { fontWeight: '600', color: '#333' },
  puceTexteActif: { color: '#fff' },
  centre: { alignItems: 'center', marginTop: 40, padding: 20 },
  erreur: { color: '#c62828', textAlign: 'center', marginBottom: 12 },
  reessayer: { backgroundColor: '#1565c0', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8 },
  reessayerTexte: { color: '#fff', fontWeight: '600' },
  envoyer: { backgroundColor: '#1565c0', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 28, marginBottom: 40 },
  envoyerTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
