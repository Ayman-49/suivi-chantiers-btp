// Écran d'attente pour les modules des autres membres.
// Chaque membre remplace l'écran de son onglet dans src/navigation/AppNavigator.js.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { couleurs, espace } from '../theme';

export default function PlaceholderScreen({ route }) {
  const { titre, responsable, icone } = route.params || {};
  return (
    <View style={styles.page}>
      <Ionicons name={icone || 'hammer-outline'} size={56} color={couleurs.primaire} />
      <Text style={styles.titre}>{titre}</Text>
      <Text style={styles.texte}>Module en cours de développement</Text>
      {responsable ? <Text style={styles.responsable}>Responsable : {responsable}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.fond, padding: espace.l },
  titre: { fontSize: 22, fontWeight: '800', color: couleurs.texte, marginTop: espace.m },
  texte: { fontSize: 15, color: couleurs.texteDoux, marginTop: espace.xs },
  responsable: { fontSize: 13, color: couleurs.texteDoux, marginTop: espace.m },
});
