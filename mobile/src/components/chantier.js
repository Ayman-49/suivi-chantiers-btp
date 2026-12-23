// Composants partagés par les écrans Chantiers, Journal, Matériaux et Utilisateurs
import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { espace } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { STATUTS } from '../utils/format';

export { CarteGeo } from './CarteGeo';

// Fait apparaître son contenu en fondu
export function Apparition({ children, rang = 0, style }) {
  const valeur = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(valeur, { toValue: 1, duration: 220, delay: Math.min(rang, 6) * 40, useNativeDriver: true }).start();
  }, [valeur, rang]);
  const translateY = valeur.interpolate({ inputRange: [0, 1], outputRange: [6, 0] });
  return <Animated.View style={[style, { opacity: valeur, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

export function BarreProgression({ valeur, couleur }) {
  const { styles, couleurs } = useStyles();
  const largeur = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(largeur, { toValue: valeur, duration: 500, useNativeDriver: false }).start();
  }, [largeur, valeur]);
  return (
    <View style={styles.barre}>
      <Animated.View
        style={[
          styles.barreRemplie,
          { backgroundColor: couleur || couleurs.primaire, width: largeur.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) },
        ]}
      />
    </View>
  );
}

export function Badge({ libelle, couleur, icone }) {
  const { styles } = useStyles();
  return (
    <View style={[styles.badge, { backgroundColor: `${couleur}1A` }]}>
      {icone && <Ionicons name={icone} size={13} color={couleur} style={{ marginRight: 4 }} />}
      <Text style={[styles.badgeTexte, { color: couleur }]}>{libelle}</Text>
    </View>
  );
}

// Point de couleur et libellé (statut, gravité)
export function Etiquette({ libelle, couleur }) {
  const { styles } = useStyles();
  return (
    <View style={styles.statut}>
      <View style={[styles.point, { backgroundColor: couleur }]} />
      <Text style={styles.statutTexte}>{libelle}</Text>
    </View>
  );
}

// Statut d'un chantier
export function BadgeStatut({ statut }) {
  const { couleurs } = useStyles();
  return <Etiquette {...(STATUTS[statut] || { libelle: statut, couleur: couleurs.texteDoux })} />;
}

// Petite information secondaire : icône grise et texte
export function Info({ icone, texte }) {
  const { styles, couleurs } = useStyles();
  return (
    <View style={styles.info}>
      <Ionicons name={icone} size={15} color={couleurs.texteDoux} />
      <Text style={styles.infoTexte}>{texte}</Text>
    </View>
  );
}

// Rangée de choix : options = [{ cle, libelle }]
export function Choix({ options, valeur, onChange, defilant = false }) {
  const { styles, couleurs } = useStyles();
  const puces = options.map((o) => (
    <Pressable key={String(o.cle)} onPress={() => onChange(o.cle)} style={[styles.puce, valeur === o.cle && styles.puceActive]}>
      <Text style={[styles.puceTexte, valeur === o.cle && { color: couleurs.surAction }]}>{o.libelle}</Text>
    </Pressable>
  ));
  return defilant ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espace.s }}>
      {puces}
    </ScrollView>
  ) : (
    <View style={styles.puces}>{puces}</View>
  );
}

// Sélecteur à segments : options = [{ cle, libelle, icone? }]
export function Segments({ options, valeur, onChange }) {
  const { styles, couleurs } = useStyles();
  return (
    <View style={styles.segments}>
      {options.map((o) => {
        const actif = valeur === o.cle;
        return (
          <Pressable key={o.cle} onPress={() => onChange(o.cle)} style={[styles.segment, actif && styles.segmentActif]}>
            {o.icone && <Ionicons name={o.icone} size={16} color={actif ? couleurs.texte : couleurs.texteDoux} />}
            <Text style={[styles.segmentTexte, actif && { color: couleurs.texte }]}>{o.libelle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Recherche({ valeur, onChange, indication }) {
  const { styles, couleurs } = useStyles();
  return (
    <View style={styles.recherche}>
      <Ionicons name="search" size={18} color={couleurs.texteDoux} />
      <TextInput
        value={valeur}
        onChangeText={onChange}
        placeholder={indication}
        placeholderTextColor={couleurs.texteDoux}
        autoCapitalize="none"
        style={styles.rechercheChamp}
      />
      {valeur ? (
        <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Effacer la recherche">
          <Ionicons name="close-circle" size={18} color={couleurs.texteDoux} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function BoutonFlottant({ icone, libelle, onPress }) {
  const { styles, couleurs } = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.flottant, pressed && { opacity: 0.85 }]}
      onPress={onPress}
    >
      <Ionicons name={icone} size={20} color={couleurs.sombre} />
      <Text style={styles.flottantTexte}>{libelle}</Text>
    </Pressable>
  );
}

const useStyles = creerStyles((couleurs) => ({
  barre: { height: 6, borderRadius: 3, backgroundColor: couleurs.neutre, overflow: 'hidden' },
  barreRemplie: { height: 6, borderRadius: 3 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeTexte: { fontSize: 12, fontWeight: '600' },
  statut: { flexDirection: 'row', alignItems: 'center' },
  point: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statutTexte: { fontSize: 13, fontWeight: '500', color: couleurs.texte },
  info: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoTexte: { fontSize: 13, color: couleurs.texteDoux },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: espace.s },
  puce: {
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 8,
    backgroundColor: couleurs.carte,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  puceActive: { backgroundColor: couleurs.action, borderColor: couleurs.action },
  puceTexte: { fontSize: 13, fontWeight: '500', color: couleurs.texte },
  segments: { flexDirection: 'row', backgroundColor: couleurs.neutre, borderRadius: 10, padding: 3 },
  segment: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentActif: { backgroundColor: couleurs.carte },
  segmentTexte: { fontSize: 14, fontWeight: '600', color: couleurs.texteDoux },
  recherche: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.saisie,
  },
  rechercheChamp: { flex: 1, height: 42, marginLeft: espace.s, fontSize: 15, color: couleurs.texte, outlineWidth: 0 },
  flottant: {
    position: 'absolute',
    right: espace.m,
    bottom: espace.m,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espace.s,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: couleurs.primaire,
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  flottantTexte: { fontSize: 15, fontWeight: '600', color: couleurs.sombre },
}));
