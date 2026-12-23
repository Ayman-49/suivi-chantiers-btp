import { useLayoutEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { userService } from '../api/userService';
import { useAuth } from '../context/AuthContext';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { espace, largeurMax, ROLES } from '../theme';
import { creerStyles } from '../context/ThemeContext';

// Même écran pour créer (pas de paramètre) ou modifier (paramètre "utilisateur")
export default function UserFormScreen({ navigation, route }) {
  const { styles, couleurs } = useStyles();
  const existant = route.params?.utilisateur;
  const { utilisateur: moi } = useAuth();
  const estMoi = existant?.id === moi.id;

  const [nom, setNom] = useState(existant?.nom || '');
  const [email, setEmail] = useState(existant?.email || '');
  const [telephone, setTelephone] = useState(existant?.telephone || '');
  const [role, setRole] = useState(existant?.role || 'ouvrier');
  const [actif, setActif] = useState(existant ? existant.actif : true);
  const [motDePasse, setMotDePasse] = useState('');
  const [erreurs, setErreurs] = useState({});
  const [erreurServeur, setErreurServeur] = useState('');
  const [chargement, setChargement] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: existant ? 'Modifier le compte' : 'Nouveau compte' });
  }, [navigation, existant]);

  function valider() {
    const e = {};
    if (nom.trim().length < 2) e.nom = 'Au moins 2 caractères';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Adresse email invalide';
    if (telephone && !/^\+?[0-9 ]{8,20}$/.test(telephone.trim())) e.telephone = 'Numéro invalide';
    if (!existant && motDePasse.length < 6) e.motDePasse = 'Au moins 6 caractères';
    if (existant && motDePasse && motDePasse.length < 6) e.motDePasse = 'Au moins 6 caractères';
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  async function enregistrer() {
    setErreurServeur('');
    if (!valider()) return;
    setChargement(true);
    const donnees = {
      nom: nom.trim(),
      email: email.trim(),
      telephone: telephone.trim(),
      role,
      actif,
      mot_de_passe: motDePasse,
    };
    try {
      if (existant) {
        await userService.modifier(existant.id, donnees);
      } else {
        await userService.creer(donnees);
      }
      navigation.goBack();
    } catch (e) {
      setErreurServeur(e.message);
      setChargement(false);
    }
  }

  function supprimer() {
    Alert.alert('Supprimer', `Supprimer définitivement le compte de ${existant.nom} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await userService.supprimer(existant.id);
            navigation.goBack();
          } catch (e) {
            setErreurServeur(e.message);
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <MessageErreur message={erreurServeur} />
        <Carte>
          <Champ libelle="Nom complet" value={nom} onChangeText={setNom} erreur={erreurs.nom} />
          <Champ
            libelle="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            erreur={erreurs.email}
          />
          <Champ
            libelle="Téléphone (facultatif)"
            value={telephone}
            onChangeText={setTelephone}
            keyboardType="phone-pad"
            erreur={erreurs.telephone}
          />
          <Champ
            libelle={existant ? 'Nouveau mot de passe (laisser vide pour garder)' : 'Mot de passe'}
            value={motDePasse}
            onChangeText={setMotDePasse}
            secureTextEntry
            erreur={erreurs.motDePasse}
          />

          <Text style={styles.libelle}>Rôle</Text>
          <View style={styles.roles}>
            {Object.entries(ROLES).map(([cle, r]) => (
              <Pressable
                key={cle}
                disabled={estMoi}
                onPress={() => setRole(cle)}
                style={[styles.role, role === cle && { borderColor: r.couleur, backgroundColor: `${r.couleur}14` }]}
              >
                <Text style={[styles.roleTexte, role === cle && { color: r.couleur }]}>{r.libelle}</Text>
              </Pressable>
            ))}
          </View>

          {existant && !estMoi && (
            <View style={styles.actif}>
              <View style={{ flex: 1 }}>
                <Text style={styles.libelle}>Compte actif</Text>
                <Text style={styles.aide}>Un compte désactivé ne peut plus se connecter.</Text>
              </View>
              <Switch
                value={actif}
                onValueChange={setActif}
                trackColor={{ true: couleurs.primaire, false: couleurs.bordure }}
                thumbColor={couleurs.blanc}
              />
            </View>
          )}
        </Carte>

        <View style={{ marginTop: espace.l }}>
          <Bouton titre="Enregistrer" onPress={enregistrer} chargement={chargement} />
        </View>
        {existant && !estMoi && (
          <View style={{ marginTop: espace.m }}>
            <Bouton titre="Supprimer le compte" variante="danger" onPress={supprimer} icone="trash-outline" />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: espace.xs },
  aide: { fontSize: 12, color: couleurs.texteDoux },
  roles: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: espace.s },
  role: {
    borderWidth: 1.5,
    borderColor: couleurs.bordure,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: espace.s,
    marginBottom: espace.s,
  },
  roleTexte: { fontWeight: '600', color: couleurs.texteDoux },
  actif: { flexDirection: 'row', alignItems: 'center', marginTop: espace.s },
}));
