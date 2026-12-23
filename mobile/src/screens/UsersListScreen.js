import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { userService } from '../api/userService';
import { useAuth } from '../context/AuthContext';
import { BadgeRole, Chargement, Initiales, MessageErreur } from '../components/ui';
import { BoutonFlottant, Choix, Recherche } from '../components/chantier';
import { espace, largeurMax, ROLES } from '../theme';
import { creerStyles } from '../context/ThemeContext';

const FILTRES = [{ cle: '', libelle: 'Tous' }, ...Object.entries(ROLES).map(([cle, r]) => ({ cle, libelle: r.libelle }))];

export default function UsersListScreen({ navigation }) {
  const { styles, couleurs } = useStyles();
  const { utilisateur: moi } = useAuth();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [role, setRole] = useState('');
  const [recherche, setRecherche] = useState('');
  const [rechercheDifferee, setRechercheDifferee] = useState('');
  const [chargement, setChargement] = useState(true);
  const [rafraichissement, setRafraichissement] = useState(false);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setUtilisateurs(await userService.liste({ role, recherche: rechercheDifferee }));
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
      setRafraichissement(false);
    }
  }, [role, rechercheDifferee]);

  // Recharge quand on revient sur l'écran (après un ajout ou une modification)
  // et quand le filtre ou la recherche change
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  // Petite attente pendant la saisie pour ne pas appeler l'API à chaque lettre
  useEffect(() => {
    const t = setTimeout(() => setRechercheDifferee(recherche.trim()), 400);
    return () => clearTimeout(t);
  }, [recherche]);

  function supprimer(u) {
    Alert.alert('Supprimer', `Supprimer le compte de ${u.nom} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await userService.supprimer(u.id);
            setUtilisateurs((liste) => liste.filter((x) => x.id !== u.id));
          } catch (e) {
            Alert.alert('Erreur', e.message);
          }
        },
      },
    ]);
  }

  if (chargement) return <Chargement />;

  return (
    <View style={styles.page}>
      <View style={styles.barre}>
        <View style={styles.barreContenu}>
          <Recherche valeur={recherche} onChange={setRecherche} indication="Nom ou email" />
          <Choix options={FILTRES} valeur={role} onChange={setRole} defilant />
        </View>
      </View>

      <FlatList
        data={utilisateurs}
        keyExtractor={(u) => String(u.id)}
        contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: 96 }}
        refreshControl={
          <RefreshControl
            refreshing={rafraichissement}
            onRefresh={() => {
              setRafraichissement(true);
              charger();
            }}
          />
        }
        ListHeaderComponent={<MessageErreur message={erreur} />}
        ListEmptyComponent={!erreur ? <Text style={styles.vide}>Aucun utilisateur trouvé.</Text> : null}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.ligne, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('FormulaireUtilisateur', { utilisateur: item })}
            onLongPress={() => item.id !== moi.id && supprimer(item)}
          >
            <Initiales nom={item.nom} />
            <View style={{ flex: 1, marginLeft: espace.m }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.nom} numberOfLines={1}>{item.nom}</Text>
                {!item.actif && <Text style={styles.inactif}>Désactivé</Text>}
              </View>
              <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
              <View style={{ marginTop: 6 }}>
                <BadgeRole role={item.role} />
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={couleurs.texteDoux} />
          </Pressable>
        )}
      />

      <BoutonFlottant
        icone="person-add-outline"
        libelle="Nouvel utilisateur"
        onPress={() => navigation.navigate('FormulaireUtilisateur', {})}
      />
    </View>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  barre: { backgroundColor: couleurs.entete, borderBottomWidth: 1, borderColor: couleurs.bordure },
  barreContenu: { ...largeurMax, paddingHorizontal: espace.m, paddingTop: espace.xs, paddingBottom: 12, gap: 10 },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: couleurs.carte,
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  nom: { fontSize: 15, fontWeight: '600', color: couleurs.texte, flexShrink: 1 },
  email: { fontSize: 13, color: couleurs.texteDoux, marginTop: 2 },
  inactif: { marginLeft: espace.s, fontSize: 12, fontWeight: '600', color: couleurs.erreur },
  vide: { textAlign: 'center', color: couleurs.texteDoux, marginTop: espace.xl },
}));
