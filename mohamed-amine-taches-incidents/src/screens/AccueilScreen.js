import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { getSessionToken, saveSessionToken, clearSessionToken } from '../services/sessionStorage';
import { login } from '../services/authService';

export default function AccueilScreen() {
  const [token, setToken] = useState('');
  const [saisi, setSaisi] = useState('');
  const [nom, setNom] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [connexion, setConnexion] = useState(false);
  useEffect(() => {
    getSessionToken().then((value) => setToken(value || '')).catch(() => {});
  }, []);

  const enregistrer = async () => {
    const valeur = saisi.trim();
    if (!valeur) {
      Alert.alert('Jeton requis', 'Collez le jeton Bearer fourni par le module d’authentification.');
      return;
    }
    try {
      await saveSessionToken(valeur);
      setToken(valeur);
      setSaisi('');
      Alert.alert('Session enregistrée', 'Le jeton sera envoyé aux routes protégées.');
    } catch (error) {
      Alert.alert('Erreur', error.message || 'Impossible d’enregistrer le jeton.');
    }
  };

  const connecter = async () => {
    if (!nom.trim() || !motDePasse) {
      Alert.alert('Champs requis', 'Saisissez votre nom et votre mot de passe.');
      return;
    }
    setConnexion(true);
    try {
      const utilisateur = await login(nom, motDePasse);
      setToken('session-active');
      setMotDePasse('');
      Alert.alert('Connexion réussie', `Bienvenue ${utilisateur?.nom || nom}.`);
    } catch (error) {
      Alert.alert('Connexion impossible', error.message || 'Vérifiez vos identifiants et l’API.');
    } finally {
      setConnexion(false);
    }
  };

  const deconnecter = async () => {
    await clearSessionToken();
    setToken('');
  };

  return (
    <View style={styles.conteneur}>
      <Text style={styles.titre}>Session API</Text>
      {token ? (
        <>
          <Text style={styles.info}>Jeton enregistré ({token.slice(0, 6)}…)</Text>
          <TouchableOpacity style={styles.boutonSession} onPress={deconnecter}>
            <Text style={styles.texte}>Déconnecter</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.info}>Connectez-vous avec votre compte chantier.</Text>
          <TextInput style={styles.input} value={nom} onChangeText={setNom} placeholder="Nom d’utilisateur" autoCapitalize="none" />
          <TextInput style={styles.input} value={motDePasse} onChangeText={setMotDePasse} placeholder="Mot de passe" secureTextEntry />
          <TouchableOpacity style={styles.boutonSession} onPress={connecter} disabled={connexion}>
            <Text style={styles.texte}>{connexion ? 'Connexion…' : 'Se connecter'}</Text>
          </TouchableOpacity>
          <Text style={styles.info}>Ou collez un jeton déjà fourni par l’administrateur :</Text>
          <TextInput
            style={styles.input}
            value={saisi}
            onChangeText={setSaisi}
            placeholder="Jeton Bearer"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <TouchableOpacity style={styles.boutonSession} onPress={enregistrer}>
            <Text style={styles.texte}>Enregistrer le jeton</Text>
          </TouchableOpacity>
        </>
      )}
      <TouchableOpacity style={styles.bouton} onPress={() => router.push('/taches')}>
        <Text style={styles.texte}>📋 Tâches</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.bouton, { backgroundColor: '#c62828' }]}
        onPress={() => router.push('/incidents')}
      >
        <Text style={styles.texte}>⚠️ Incidents</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: '#f4f6f8' },
  titre: { fontSize: 20, fontWeight: '700', color: '#222' },
  info: { color: '#555' },
  input: { backgroundColor: '#fff', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  boutonSession: { backgroundColor: '#455a64', padding: 14, borderRadius: 10, alignItems: 'center' },
  bouton: { backgroundColor: '#1565c0', padding: 20, borderRadius: 12, alignItems: 'center' },
  texte: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
