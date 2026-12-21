import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { lireDernierEmail } from '../storage/session';
import { Bouton, Champ, MessageErreur } from '../components/ui';
import { couleurs, espace } from '../theme';

export default function LoginScreen() {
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          <View style={styles.entete}>
            <View style={styles.logo}>
              <Ionicons name="construct" size={40} color={couleurs.sombre} />
            </View>
            <Text style={styles.titre}>Suivi Chantiers</Text>
            <Text style={styles.sousTitre}>Le suivi de vos chantiers BTP, sur le terrain.</Text>
          </View>

          <View style={styles.formulaire}>
            <Text style={styles.titreForm}>Connexion</Text>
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
            <Bouton titre="Se connecter" onPress={seConnecter} chargement={chargement} icone="log-in-outline" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: couleurs.sombre },
  contenu: { flexGrow: 1, justifyContent: 'center', padding: espace.l },
  entete: { alignItems: 'center', marginBottom: espace.xl },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: couleurs.primaire,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espace.m,
  },
  titre: { fontSize: 28, fontWeight: '800', color: couleurs.blanc },
  sousTitre: { fontSize: 15, color: '#D1D5DB', marginTop: espace.xs, textAlign: 'center' },
  formulaire: { backgroundColor: couleurs.fond, borderRadius: 20, padding: espace.l },
  titreForm: { fontSize: 20, fontWeight: '700', color: couleurs.texte, marginBottom: espace.m },
  oeil: { position: 'absolute', right: 14, top: 38 },
});
