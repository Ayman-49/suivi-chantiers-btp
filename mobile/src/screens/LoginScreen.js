import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { lireDernierEmail } from '../storage/session';
import BoutonTheme from '../components/BoutonTheme';
import { Scene3D } from '../components/Batiment3D';
import { Bouton, Champ, MessageErreur } from '../components/ui';
import { espace } from '../theme';
import { creerStyles } from '../context/ThemeContext';

const IMMEUBLES = [{ x: 0, y: 0, etages: 8, avancement: 62 }];

export default function LoginScreen() {
  const { styles, couleurs } = useStyles();
  const { connexion } = useAuth();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [voirMotDePasse, setVoirMotDePasse] = useState(false);
  const [erreurs, setErreurs] = useState({});
  const [erreurServeur, setErreurServeur] = useState('');
  const [chargement, setChargement] = useState(false);

  // Préférence locale : on pré-remplit le dernier email utilisé
  useEffect(() => {
    lireDernierEmail().then(setEmail);
  }, []);

  function valider() {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Adresse email invalide';
    if (!motDePasse) e.motDePasse = 'Mot de passe obligatoire';
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  async function seConnecter() {
    setErreurServeur('');
    if (!valider()) return;
    setChargement(true);
    try {
      await connexion(email, motDePasse);
    } catch (e) {
      setErreurServeur(e.message);
      setChargement(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.coin}>
        <BoutonTheme />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          <View style={styles.entete}>
            <Scene3D immeubles={IMMEUBLES} hauteur={250} description="Immeuble en construction en 3D" />
            <Text style={styles.titre}>Suivi Chantiers</Text>
            <Text style={styles.sousTitre}>Connectez-vous pour accéder à vos chantiers.</Text>
          </View>

          <View>
            <MessageErreur message={erreurServeur} />
            <Champ
              libelle="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="nom@entreprise.ma"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              erreur={erreurs.email}
            />
            <View>
              <Champ
                libelle="Mot de passe"
                value={motDePasse}
                onChangeText={setMotDePasse}
                placeholder="Votre mot de passe"
                secureTextEntry={!voirMotDePasse}
                erreur={erreurs.motDePasse}
                onSubmitEditing={seConnecter}
              />
              <Pressable
                style={styles.oeil}
                onPress={() => setVoirMotDePasse((v) => !v)}
                hitSlop={10}
              >
                <Ionicons name={voirMotDePasse ? 'eye-off' : 'eye'} size={20} color={couleurs.texteDoux} />
              </Pressable>
            </View>
            <Bouton titre="Se connecter" onPress={seConnecter} chargement={chargement} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.carte },
  contenu: { flexGrow: 1, justifyContent: 'center', padding: espace.l, width: '100%', maxWidth: 448, alignSelf: 'center' },
  coin: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: espace.m },
  entete: { marginBottom: espace.l },
  titre: { marginTop: espace.m, fontSize: 28, fontWeight: '700', letterSpacing: -0.4, color: couleurs.texte },
  sousTitre: { fontSize: 15, color: couleurs.texteDoux, marginTop: 6 },
  oeil: { position: 'absolute', right: 14, top: 37 },
}));
