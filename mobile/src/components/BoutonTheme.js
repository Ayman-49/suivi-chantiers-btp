// Bouton de l'en-tête : passe du mode clair au mode sombre et inversement
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { creerStyles, useTheme } from '../context/ThemeContext';

export default function BoutonTheme() {
  const { styles, couleurs } = useStyles();
  const { mode, basculer } = useTheme();
  const sombre = mode === 'sombre';
  return (
    <Pressable
      onPress={basculer}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={sombre ? 'Passer en mode clair' : 'Passer en mode sombre'}
      style={({ pressed }) => [styles.bouton, pressed && { backgroundColor: couleurs.neutre }]}
    >
      <Ionicons name={sombre ? 'sunny-outline' : 'moon-outline'} size={19} color={couleurs.texte} />
    </Pressable>
  );
}

const useStyles = creerStyles((couleurs) => ({
  bouton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
}));
