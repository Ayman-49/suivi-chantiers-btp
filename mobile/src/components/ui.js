// Composants d'interface réutilisables
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { couleurs, espace, ROLES } from '../theme';

export function Bouton({ titre, onPress, chargement = false, variante = 'primaire', icone, disabled }) {
  const style = styles[`bouton_${variante}`];
  const couleurTexte = variante === 'primaire' ? couleurs.sombre : variante === 'danger' ? couleurs.erreur : couleurs.texte;
  return (
    <Pressable
      onPress={onPress}
      disabled={chargement || disabled}
      style={({ pressed }) => [styles.bouton, style, (pressed || disabled) && { opacity: 0.7 }]}
    >
      {chargement ? (
        <ActivityIndicator color={couleurTexte} />
      ) : (
        <View style={styles.ligne}>
          {icone && <Ionicons name={icone} size={18} color={couleurTexte} style={{ marginRight: espace.s }} />}
          <Text style={[styles.boutonTexte, { color: couleurTexte }]}>{titre}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Champ({ libelle, erreur, ...props }) {
  return (
    <View style={{ marginBottom: espace.m }}>
      <Text style={styles.libelle}>{libelle}</Text>
      <TextInput
        placeholderTextColor={couleurs.texteDoux}
        style={[styles.champ, erreur && { borderColor: couleurs.erreur }]}
        {...props}
      />
      {erreur ? <Text style={styles.erreurChamp}>{erreur}</Text> : null}
    </View>
  );
}

export function MessageErreur({ message }) {
  if (!message) return null;
  return (
    <View style={styles.erreurBloc}>
      <Ionicons name="alert-circle" size={18} color={couleurs.erreur} />
      <Text style={styles.erreurTexte}>{message}</Text>
    </View>
  );
}

export function BadgeRole({ role }) {
  const r = ROLES[role] || { libelle: role, couleur: couleurs.texteDoux };
  return (
    <View style={[styles.badge, { backgroundColor: `${r.couleur}1A` }]}>
      <Text style={[styles.badgeTexte, { color: r.couleur }]}>{r.libelle}</Text>
    </View>
  );
}

export function Chargement() {
  return (
    <View style={styles.centre}>
      <ActivityIndicator size="large" color={couleurs.primaire} />
    </View>
  );
}

export function Carte({ children, style }) {
  return <View style={[styles.carte, style]}>{children}</View>;
}

export function Initiales({ nom, taille = 44 }) {
  const lettres = (nom || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0].toUpperCase())
    .join('');
  return (
    <View style={[styles.avatar, { width: taille, height: taille, borderRadius: taille / 2 }]}>
      <Text style={[styles.avatarTexte, { fontSize: taille * 0.38 }]}>{lettres}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center' },
  bouton: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espace.m,
  },
  bouton_primaire: { backgroundColor: couleurs.primaire },
  bouton_secondaire: { backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.bordure },
  bouton_danger: { backgroundColor: couleurs.erreurFond },
  boutonTexte: { fontSize: 16, fontWeight: '700' },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: espace.xs },
  champ: {
    height: 48,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: couleurs.blanc,
    color: couleurs.texte,
  },
  erreurChamp: { color: couleurs.erreur, fontSize: 13, marginTop: espace.xs },
  erreurBloc: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: couleurs.erreurFond,
    padding: 12,
    borderRadius: 10,
    marginBottom: espace.m,
  },
  erreurTexte: { color: couleurs.erreur, marginLeft: espace.s, flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  badgeTexte: { fontSize: 12, fontWeight: '700' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.fond },
  carte: {
    backgroundColor: couleurs.carte,
    borderRadius: 14,
    padding: espace.m,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  avatar: { backgroundColor: couleurs.sombre, alignItems: 'center', justifyContent: 'center' },
  avatarTexte: { color: couleurs.primaire, fontWeight: '800' },
});
