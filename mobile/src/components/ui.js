// Composants d'interface réutilisables
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { espace, ROLES } from '../theme';
import { creerStyles } from '../context/ThemeContext';

export function Bouton({ titre, onPress, chargement = false, variante = 'primaire', icone, disabled }) {
  const { styles, couleurs } = useStyles();
  const style = styles[`bouton_${variante}`];
  const couleurTexte = variante === 'primaire' ? couleurs.surAction : variante === 'danger' ? couleurs.erreur : couleurs.texte;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={chargement || disabled}
      style={({ pressed }) => [styles.bouton, style, pressed && { opacity: 0.8 }, disabled && { opacity: 0.45 }]}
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

export function Champ({ libelle, erreur, style, ...props }) {
  const { styles, couleurs } = useStyles();
  const [actif, setActif] = useState(false);
  return (
    <View style={{ marginBottom: espace.m }}>
      <Text style={styles.libelle}>{libelle}</Text>
      <TextInput
        placeholderTextColor={couleurs.texteDoux}
        {...props}
        onFocus={() => setActif(true)}
        onBlur={() => setActif(false)}
        style={[styles.champ, actif && { borderColor: couleurs.texteDoux }, erreur && { borderColor: couleurs.erreur }, style]}
      />
      {erreur ? <Text style={styles.erreurChamp}>{erreur}</Text> : null}
    </View>
  );
}

export function MessageErreur({ message }) {
  const { styles, couleurs } = useStyles();
  if (!message) return null;
  return (
    <View style={styles.erreurBloc}>
      <Ionicons name="alert-circle" size={18} color={couleurs.erreur} />
      <Text style={styles.erreurTexte}>{message}</Text>
    </View>
  );
}

export function BadgeRole({ role }) {
  const { styles } = useStyles();
  const r = ROLES[role] || { libelle: role };
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeTexte}>{r.libelle}</Text>
    </View>
  );
}

export function Chargement() {
  const { styles, couleurs } = useStyles();
  return (
    <View style={styles.centre}>
      <ActivityIndicator size="large" color={couleurs.primaire} />
    </View>
  );
}

export function Carte({ children, style }) {
  const { styles } = useStyles();
  return <View style={[styles.carte, style]}>{children}</View>;
}

export function Initiales({ nom, taille = 44 }) {
  const { styles } = useStyles();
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

const useStyles = creerStyles((couleurs) => ({
  ligne: { flexDirection: 'row', alignItems: 'center' },
  bouton: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espace.m,
  },
  bouton_primaire: { backgroundColor: couleurs.action },
  bouton_secondaire: { backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.bordure },
  bouton_danger: { borderWidth: 1, borderColor: couleurs.bordure, backgroundColor: couleurs.carte },
  boutonTexte: { fontSize: 15, fontWeight: '600' },
  libelle: { fontSize: 14, fontWeight: '500', color: couleurs.texte, marginBottom: 6 },
  champ: {
    height: 48,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    outlineWidth: 0,
    backgroundColor: couleurs.saisie,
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
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: couleurs.neutre, alignSelf: 'flex-start' },
  badgeTexte: { fontSize: 12, fontWeight: '600', color: couleurs.texte },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.fond },
  carte: {
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    padding: espace.m,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  avatar: { backgroundColor: couleurs.neutre, alignItems: 'center', justifyContent: 'center' },
  avatarTexte: { color: couleurs.texte, fontWeight: '600' },
}));
