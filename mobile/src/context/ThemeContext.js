// Mode clair / sombre : suit le réglage du téléphone tant que l'utilisateur n'a rien choisi,
// puis garde son choix (préférence stockée avec AsyncStorage)
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palettes } from '../theme';

const CLE_THEME = 'theme';
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systeme = useColorScheme();
  const [choix, setChoix] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(CLE_THEME)
      .then((v) => palettes[v] && setChoix(v))
      .catch(() => {});
  }, []);

  const mode = choix || (systeme === 'dark' ? 'sombre' : 'clair');

  const choisir = useCallback((nouveau) => {
    setChoix(nouveau);
    AsyncStorage.setItem(CLE_THEME, nouveau).catch(() => {});
  }, []);

  const valeur = useMemo(
    () => ({ mode, couleurs: palettes[mode], choisir, basculer: () => choisir(mode === 'clair' ? 'sombre' : 'clair') }),
    [mode, choisir]
  );

  return (
    <ThemeContext.Provider value={valeur}>
      <StatusBar style={mode === 'sombre' ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const contexte = useContext(ThemeContext);
  if (!contexte) throw new Error('useTheme doit être utilisé dans ThemeProvider');
  return contexte;
}

// Équivalent de StyleSheet.create dont les couleurs suivent le mode actif
export function creerStyles(fabrique) {
  const cache = {};
  return function useStyles() {
    const { mode, couleurs } = useTheme();
    if (!cache[mode]) cache[mode] = StyleSheet.create(fabrique(couleurs));
    return { styles: cache[mode], couleurs, mode };
  };
}
