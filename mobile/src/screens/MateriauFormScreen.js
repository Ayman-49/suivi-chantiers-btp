// Ajouter un matériau, ou mettre à jour son stock (paramètre "materiau")
import { useLayoutEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { materiauService } from '../api/materiauService';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { Choix } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';

const MOUVEMENTS = [-10, -1, 1, 10].map((n) => ({ cle: n, libelle: n > 0 ? `+${n}` : String(n) }));

export default function MateriauFormScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { materiau, chantierId } = route.params;
  const [nom, setNom] = useState(materiau?.nom || '');
  const [unite, setUnite] = useState(materiau?.unite || '');
  const [quantite, setQuantite] = useState(materiau ? String(materiau.quantite_stock) : '');
  const [seuil, setSeuil] = useState(materiau ? String(materiau.seuil_alerte) : '');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: materiau ? 'Mettre à jour le stock' : 'Nouveau matériau' });
  }, [navigation, materiau]);

  // Entrée ou sortie de stock rapide, sans jamais descendre sous zéro
  function ajuster(n) {
    const actuel = Number(quantite.replace(',', '.')) || 0;
    setQuantite(String(Math.max(0, Math.round((actuel + n) * 100) / 100)));
  }

  async function enregistrer() {
    setErreur('');
    setEnvoi(true);
    const donnees = { chantier_id: chantierId, nom, unite, quantite_stock: quantite, seuil_alerte: seuil };
    try {
      if (materiau) await materiauService.modifier(materiau.id, donnees);
      else await materiauService.creer(donnees);
      navigation.goBack();
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  }

  function supprimer() {
    Alert.alert('Supprimer', `Supprimer ${materiau.nom} du stock ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await materiauService.supprimer(materiau.id);
            navigation.goBack();
          } catch (e) {
            setErreur(e.message);
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={{ ...largeurMax, padding: espace.m }} keyboardShouldPersistTaps="handled">
        <MessageErreur message={erreur} />
        <Carte>
          <Champ libelle="Matériau" value={nom} onChangeText={setNom} />
          <Champ libelle="Unité (sac, tonne, m3…)" value={unite} onChangeText={setUnite} autoCapitalize="none" />
          <Champ libelle="Quantité en stock" value={quantite} onChangeText={setQuantite} keyboardType="decimal-pad" />
          <Choix options={MOUVEMENTS} valeur={null} onChange={ajuster} />
          <View style={{ marginTop: espace.m }}>
            <Champ libelle="Seuil d'alerte" value={seuil} onChangeText={setSeuil} keyboardType="decimal-pad" />
          </View>
        </Carte>
        <View style={{ marginTop: espace.l, gap: espace.s }}>
          <Bouton titre="Enregistrer" onPress={enregistrer} chargement={envoi} />
          {materiau && <Bouton titre="Supprimer" icone="trash-outline" variante="danger" onPress={supprimer} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
}));
