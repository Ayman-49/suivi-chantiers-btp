import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { authService } from '../api/authService';
import { BadgeRole, Bouton, Carte, Champ, Initiales, MessageErreur } from '../components/ui';
import { couleurs, espace } from '../theme';

export default function ProfileScreen() {
  const { utilisateur, deconnexion, mettreAJourUtilisateur } = useAuth();

  const [nom, setNom] = useState(utilisateur.nom);
  const [telephone, setTelephone] = useState(utilisateur.telephone || '');
  const [erreurProfil, setErreurProfil] = useState('');
  const [enregistrement, setEnregistrement] = useState(false);

  const [ancien, setAncien] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreurMdp, setErreurMdp] = useState('');
  const [changementMdp, setChangementMdp] = useState(false);

  async function enregistrerProfil() {
    setErreurProfil('');
    if (nom.trim().length < 2) return setErreurProfil('Le nom doit contenir au moins 2 caractères');
    setEnregistrement(true);
    try {
      const u = await authService.modifierProfil(nom.trim(), telephone.trim());
      await mettreAJourUtilisateur(u);
      Alert.alert('Profil', 'Vos informations ont été enregistrées.');
    } catch (e) {
      setErreurProfil(e.message);
    } finally {
      setEnregistrement(false);
    }
  }

  async function changerMotDePasse() {
    setErreurMdp('');
    if (!ancien || !nouveau) return setErreurMdp('Remplissez tous les champs');
    if (nouveau.length < 6) return setErreurMdp('Au moins 6 caractères pour le nouveau mot de passe');
    if (nouveau !== confirmation) return setErreurMdp('La confirmation ne correspond pas');
    setChangementMdp(true);
    try {
      await authService.changerMotDePasse(ancien, nouveau);
      setAncien('');
      setNouveau('');
      setConfirmation('');
      Alert.alert('Mot de passe', 'Votre mot de passe a été modifié.');
    } catch (e) {
      setErreurMdp(e.message);
    } finally {
      setChangementMdp(false);
    }
  }

  function confirmerDeconnexion() {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: deconnexion },
    ]);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <Carte style={styles.entete}>
          <Initiales nom={utilisateur.nom} taille={64} />
          <View style={{ flex: 1, marginLeft: espace.m }}>
            <Text style={styles.nom}>{utilisateur.nom}</Text>
            <Text style={styles.email}>{utilisateur.email}</Text>
            <View style={{ marginTop: espace.s }}>
              <BadgeRole role={utilisateur.role} />
            </View>
          </View>
        </Carte>

        <Text style={styles.section}>Mes informations</Text>
        <Carte>
          <MessageErreur message={erreurProfil} />
          <Champ libelle="Nom complet" value={nom} onChangeText={setNom} />
          <Champ
            libelle="Téléphone"
            value={telephone}
            onChangeText={setTelephone}
            keyboardType="phone-pad"
            placeholder="06 12 34 56 78"
          />
          <Bouton titre="Enregistrer" onPress={enregistrerProfil} chargement={enregistrement} icone="save-outline" />
        </Carte>

        <Text style={styles.section}>Mot de passe</Text>
        <Carte>
          <MessageErreur message={erreurMdp} />
          <Champ libelle="Mot de passe actuel" value={ancien} onChangeText={setAncien} secureTextEntry />
          <Champ libelle="Nouveau mot de passe" value={nouveau} onChangeText={setNouveau} secureTextEntry />
          <Champ libelle="Confirmation" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
          <Bouton
            titre="Changer le mot de passe"
            variante="secondaire"
            onPress={changerMotDePasse}
            chargement={changementMdp}
            icone="key-outline"
          />
        </Carte>

        <View style={{ marginTop: espace.l }}>
          <Bouton titre="Se déconnecter" variante="danger" onPress={confirmerDeconnexion} icone="log-out-outline" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { padding: espace.m, paddingBottom: espace.xl },
  entete: { flexDirection: 'row', alignItems: 'center' },
  nom: { fontSize: 20, fontWeight: '800', color: couleurs.texte },
  email: { fontSize: 14, color: couleurs.texteDoux, marginTop: 2 },
  section: {
    fontSize: 13,
    fontWeight: '700',
    color: couleurs.texteDoux,
    textTransform: 'uppercase',
    marginTop: espace.l,
    marginBottom: espace.s,
    marginLeft: espace.xs,
  },
});
