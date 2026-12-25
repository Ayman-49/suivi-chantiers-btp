import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'token';

export async function getSessionToken() {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    // Expo Go can ship a native SecureStore module that does not match this JS bundle.
    return AsyncStorage.getItem(TOKEN_KEY);
  }
}

export async function saveSessionToken(token) {
  if (!token) throw new Error('Le jeton de session est vide.');
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // Keep development usable when the Expo Go native module is stale.
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }
}

export async function clearSessionToken() {
  await Promise.allSettled([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    AsyncStorage.removeItem(TOKEN_KEY),
  ]);
}
