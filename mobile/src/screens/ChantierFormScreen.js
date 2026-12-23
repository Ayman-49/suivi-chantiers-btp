import { useEffect, useLayoutEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { chantierService } from '../api/chantierService';
import { userService } from '../api/userService';
import { useAuth } from '../context/AuthContext';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { CarteGeo, Choix } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { aujourdhui, STATUTS } from '../utils/format';

const OPTIONS_STATUT = Object.entries(STATUTS).map(([cle, s]) => ({ cle, libelle: s.libelle }));

export default function ChantierFormScreen({ navigation, route }) {
  const { styles } = useStyles();
  const existant = route.params?.chantier;
  const { utilisateur } = useAuth();
  const [valeurs, setValeurs] = useState({
    nom: existant?.nom || '',
    client: existant?.client || '',
    adresse: existant?.adresse || '',
    date_debut: existant?.date_debut || aujourdhui(),
    date_fin_prevue: existant?.date_fin_prevue || '',
    budget: existant?.budget != null ? String(existant.budget) : '',
    statut: existant?.statut || 'planifie',
    chef_id: existant?.chef_id || null,
    latitude: existant?.latitude ?? null,
    longitude: existant?.longitude ?? null,
  });
  const [chefs, setChefs] = useState([]);
  const [erreur, setErreur] = useState('');
  const [enregistrement, setEnregistrement] = useState(false);
  const [localisation, setLocalisation] = useState(false);

  const changer = (cle) => (valeur) => setValeurs((v) => ({ ...v, [cle]: valeur }));
  const placer = ({ latitude, longitude }) => setValeurs((v) => ({ ...v, latitude, longitude }));

  useLayoutEffect(() => {
    navigation.setOptions({ title: existant ? 'Modifier le chantier' : 'Nouveau chantier' });
  }, [navigation, existant]);

  useEffect(() => {
    if (utilisateur.role !== 'admin') return;
    userService
      .liste({ role: 'chef_chantier' })
      .then(setChefs)
      .catch((e) => setErreur(e.message));
  }, [utilisateur.role]);

  async function maPosition() {
    setErreur('');
    setLocalisation(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) throw new Error('Autorisez la localisation dans les réglages du téléphone.');
      const { coords } = await Location.getCurrentPositionAsync({});
      placer(coords);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setLocalisation(false);
    }
  }

  async function enregistrer() {
    setErreur('');
    setEnregistrement(true);
    const donnees = {
      ...valeurs,
      latitude: valeurs.latitude === null ? '' : valeurs.latitude.toFixed(7),
      longitude: valeurs.longitude === null ? '' : valeurs.longitude.toFixed(7),
    };
    try {
      if (existant) await chantierService.modifier(existant.id, donnees);
      else await chantierService.creer(donnees);
      navigation.goBack();
    } catch (e) {
      setErreur(e.message);
      setEnregistrement(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <MessageErreur message={erreur} />
        <Carte>
          <Champ libelle="Nom du chantier" value={valeurs.nom} onChangeText={changer('nom')} />
          <Champ libelle="Client" value={valeurs.client} onChangeText={changer('client')} />
          <Champ libelle="Adresse" value={valeurs.adresse} onChangeText={changer('adresse')} />
          <Champ libelle="Date de début (AAAA-MM-JJ)" value={valeurs.date_debut} onChangeText={changer('date_debut')} />
          <Champ libelle="Fin prévue (AAAA-MM-JJ)" value={valeurs.date_fin_prevue} onChangeText={changer('date_fin_prevue')} />
          <Champ libelle="Budget (DH)" value={valeurs.budget} onChangeText={changer('budget')} keyboardType="decimal-pad" />

          <Text style={styles.libelle}>Statut</Text>
          <Choix options={OPTIONS_STATUT} valeur={valeurs.statut} onChange={changer('statut')} />

          {utilisateur.role === 'admin' && (
            <>
              <Text style={[styles.libelle, { marginTop: espace.m }]}>Chef de chantier</Text>
              <Choix
                options={[{ cle: null, libelle: 'Aucun' }, ...chefs.map((c) => ({ cle: c.id, libelle: c.nom }))]}
                valeur={valeurs.chef_id}
                onChange={changer('chef_id')}
              />
            </>
          )}
        </Carte>

        <Text style={styles.section}>Position (touchez la carte)</Text>
        <CarteGeo latitude={valeurs.latitude} longitude={valeurs.longitude} titre={valeurs.nom} onChoisir={placer} />
        <View style={{ marginTop: espace.s }}>
          <Bouton titre="Utiliser ma position" icone="locate-outline" variante="secondaire" onPress={maPosition} chargement={localisation} />
        </View>

        <View style={{ marginTop: espace.l }}>
          <Bouton titre="Enregistrer" onPress={enregistrer} chargement={enregistrement} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { ...largeurMax, padding: espace.m, paddingBottom: espace.xl },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: espace.s },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
}));
