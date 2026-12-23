// Planifier une tâche, ou la modifier (paramètre "tache")
import { useEffect, useLayoutEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { chantierService } from '../api/chantierService';
import { tacheService } from '../api/tacheService';
import { useChantiers } from '../context/ChantiersContext';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { Choix } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';

export default function TacheFormScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { tache } = route.params;
  const { chantiers } = useChantiers();
  const [chantierId, setChantierId] = useState(
    tache?.chantier_id || route.params.chantierId || (chantiers.length === 1 ? chantiers[0].id : null)
  );
  const [titre, setTitre] = useState(tache?.titre || '');
  const [description, setDescription] = useState(tache?.description || '');
  const [echeance, setEcheance] = useState(tache?.date_echeance || '');
  const [assigne, setAssigne] = useState(tache?.assigne_a || null);
  const [equipe, setEquipe] = useState([]);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: tache ? 'Modifier la tâche' : 'Nouvelle tâche' });
  }, [navigation, tache]);

  // Seuls les ouvriers de l'équipe du chantier peuvent recevoir la tâche
  useEffect(() => {
    if (!chantierId) return undefined;
    let actif = true;
    chantierService
      .detail(chantierId)
      .then((c) => actif && setEquipe(c.equipe))
      .catch((e) => actif && setErreur(e.message));
    return () => {
      actif = false;
    };
  }, [chantierId]);

  function changerChantier(id) {
    setChantierId(id);
    setEquipe([]);
    setAssigne(null);
  }

  async function enregistrer() {
    if (!chantierId) return setErreur('Choisissez un chantier');
    setErreur('');
    setEnvoi(true);
    const donnees = { chantier_id: chantierId, titre, description, date_echeance: echeance, assigne_a: assigne };
    try {
      if (tache) await tacheService.modifier(tache.id, donnees);
      else await tacheService.creer(donnees);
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
          {!tache && (
            <View style={{ marginBottom: espace.m }}>
              <Text style={styles.libelle}>Chantier</Text>
              <Choix options={chantiers.map((c) => ({ cle: c.id, libelle: c.nom }))} valeur={chantierId} onChange={changerChantier} />
            </View>
          )}
          <Champ libelle="Titre" value={titre} onChangeText={setTitre} placeholder="Coulage de la dalle" />
          <Champ
            libelle="Description (facultatif)"
            value={description}
            onChangeText={setDescription}
            multiline
            style={styles.zone}
          />
          <Champ libelle="Échéance (AAAA-MM-JJ, facultatif)" value={echeance} onChangeText={setEcheance} placeholder="2027-01-20" />
          <Text style={styles.libelle}>Assigner à</Text>
          <Choix
            options={[
              { cle: null, libelle: 'Personne' },
              // l'ouvrier déjà assigné reste proposé même s'il a quitté l'équipe
              ...(tache?.assigne_a && !equipe.some((m) => m.id === tache.assigne_a)
                ? [{ cle: tache.assigne_a, libelle: tache.assigne_nom }]
                : []),
              ...equipe.map((m) => ({ cle: m.id, libelle: m.nom })),
            ]}
            valeur={assigne}
            onChange={setAssigne}
          />
          {chantierId && equipe.length === 0 ? (
            <Text style={styles.aide}>Pour assigner la tâche, ajoutez d’abord des ouvriers à l’équipe du chantier.</Text>
          ) : null}
        </Carte>
        <View style={{ marginTop: espace.l }}>
          <Bouton titre="Enregistrer" onPress={enregistrer} chargement={envoi} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  libelle: { fontSize: 14, fontWeight: '500', color: couleurs.texte, marginBottom: espace.s },
  zone: { height: 100, paddingTop: 12, textAlignVertical: 'top' },
  aide: { fontSize: 13, color: couleurs.texteDoux, marginTop: espace.s },
}));
