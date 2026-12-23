// Signaler un incident de sécurité avec sa gravité
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { incidentService } from '../api/incidentService';
import { useChantiers } from '../context/ChantiersContext';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { Choix } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { GRAVITES } from '../utils/format';

const OPTIONS_GRAVITE = Object.entries(GRAVITES).map(([cle, g]) => ({ cle, libelle: g.libelle }));

export default function IncidentFormScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { chantiers } = useChantiers();
  const [chantierId, setChantierId] = useState(
    route.params?.chantierId || (chantiers.length === 1 ? chantiers[0].id : null)
  );
  const [description, setDescription] = useState('');
  const [gravite, setGravite] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function envoyer() {
    if (!chantierId) return setErreur('Choisissez un chantier');
    if (!gravite) return setErreur('Choisissez la gravité');
    setErreur('');
    setEnvoi(true);
    try {
      await incidentService.signaler({ chantier_id: chantierId, description, gravite });
      navigation.goBack();
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <MessageErreur message={erreur} />
        <Carte>
          <Text style={styles.libelle}>Chantier</Text>
          <Choix options={chantiers.map((c) => ({ cle: c.id, libelle: c.nom }))} valeur={chantierId} onChange={setChantierId} />
          <View style={{ marginTop: espace.m }}>
            <Champ
              libelle="Que s’est-il passé ?"
              value={description}
              onChangeText={setDescription}
              placeholder="Lieu précis, danger, personnes concernées"
              multiline
              style={styles.zone}
            />
          </View>
          <Text style={styles.libelle}>Gravité</Text>
          <Choix options={OPTIONS_GRAVITE} valeur={gravite} onChange={setGravite} />
        </Carte>
        <View style={{ marginTop: espace.l }}>
          <Bouton titre="Envoyer le signalement" onPress={envoyer} chargement={envoi} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  libelle: { fontSize: 14, fontWeight: '500', color: couleurs.texte, marginBottom: espace.s },
  zone: { height: 120, paddingTop: 12, textAlignVertical: 'top' },
}));
