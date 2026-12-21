// Stockage local (exigé par les consignes)
// - le jeton est sensible : il va dans SecureStore (stockage chiffré du téléphone)
// - le profil et les préférences vont dans AsyncStorage
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const CLE_JETON = 'jeton';
const CLE_UTILISATEUR = 'utilisateur';
const CLE_DERNIER_EMAIL = 'dernier_email';

// SecureStore n'existe que sur téléphone : dans le navigateur (touche "w" d'Expo) on se rabat sur AsyncStorage
const coffre =
  Platform.OS === 'web'
    ? {
        setItemAsync: (cle, valeur) => AsyncStorage.setItem(cle, valeur),
        getItemAsync: (cle) => AsyncStorage.getItem(cle),
        deleteItemAsync: (cle) => AsyncStorage.removeItem(cle),
      }
    : SecureStore;

export async function sauverSession(jeton, utilisateur) {
  await coffre.setItemAsync(CLE_JETON, jeton);
  await AsyncStorage.setItem(CLE_UTILISATEUR, JSON.stringify(utilisateur));
}

export async function sauverUtilisateur(utilisateur) {
  await AsyncStorage.setItem(CLE_UTILISATEUR, JSON.stringify(utilisateur));
}

export async function lireSession() {
  const jeton = await coffre.getItemAsync(CLE_JETON);
  const texte = await AsyncStorage.getItem(CLE_UTILISATEUR);
  return { jeton, utilisateur: texte ? JSON.parse(texte) : null };
}

export async function effacerSession() {
  await coffre.deleteItemAsync(CLE_JETON);
  await AsyncStorage.removeItem(CLE_UTILISATEUR);
}

// Préférence : pré-remplir l'email au prochain lancement
export async function sauverDernierEmail(email) {
  await AsyncStorage.setItem(CLE_DERNIER_EMAIL, email);
}

export async function lireDernierEmail() {
  return (await AsyncStorage.getItem(CLE_DERNIER_EMAIL)) || '';
}
