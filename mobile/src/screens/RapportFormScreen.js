// Nouveau rapport journalier, ou modification (paramètre "rapport")
import { useLayoutEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { rapportService } from '../api/rapportService';
import { Bouton, Carte, Champ, MessageErreur } from '../components/ui';
import { Choix } from '../components/chantier';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { aujourdhui } from '../utils/format';

const METEOS = ['Ensoleillé', 'Nuageux', 'Pluie', 'Vent fort'].map((m) => ({ cle: m, libelle: m }));
// base64 demandé pour l'envoi ; qualité réduite pour un envoi rapide
const OPTIONS_PHOTO = { mediaTypes: ['images'], base64: true, quality: 0.4 };

export default function RapportFormScreen({ navigation, route }) {
  const { styles, couleurs } = useStyles();
  const { rapport, chantierId } = route.params;
  // identifiant connu après le premier enregistrement : évite de créer un doublon si une photo échoue
  const [rapportId, setRapportId] = useState(rapport?.id || null);
  const [date, setDate] = useState(rapport?.date_rapport || aujourdhui());
  const [description, setDescription] = useState(rapport?.description || '');
  const [meteo, setMeteo] = useState(rapport?.meteo || 'Ensoleillé');
  const [effectif, setEffectif] = useState(rapport ? String(rapport.nb_ouvriers) : '');
  const [photos, setPhotos] = useState([]);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: rapport ? 'Modifier le rapport' : 'Nouveau rapport' });
  }, [navigation, rapport]);

  async function ajouterPhoto(camera) {
    setErreur('');
    try {
      if (camera) {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) throw new Error('Autorisez l’appareil photo dans les réglages du téléphone.');
      }
      const resultat = camera
        ? await ImagePicker.launchCameraAsync(OPTIONS_PHOTO)
        : await ImagePicker.launchImageLibraryAsync(OPTIONS_PHOTO);
      if (!resultat.canceled) setPhotos((p) => [...p, resultat.assets[0]]);
    } catch (e) {
      setErreur(e.message);
    }
  }

  async function enregistrer() {
    setErreur('');
    setEnvoi(true);
    const donnees = {
      chantier_id: chantierId,
      date_rapport: date,
      description,
      meteo,
      nb_ouvriers: effectif,
    };
    try {
      let id = rapportId;
      if (id) {
        await rapportService.modifier(id, donnees);
      } else {
        id = (await rapportService.creer(donnees)).id;
        setRapportId(id);
      }
      // Les photos partent une par une ; celles déjà envoyées sont retirées de la liste
      for (const photo of photos) {
        await rapportService.envoyerPhoto(id, photo.base64);
        setPhotos((p) => p.filter((x) => x !== photo));
      }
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
          <Champ libelle="Date (AAAA-MM-JJ)" value={date} onChangeText={setDate} />
          <Champ
            libelle="Travaux réalisés"
            value={description}
            onChangeText={setDescription}
            multiline
            style={styles.zone}
          />
          <Champ libelle="Effectif présent" value={effectif} onChangeText={setEffectif} keyboardType="number-pad" />
          <Text style={styles.libelle}>Météo</Text>
          <Choix options={METEOS} valeur={meteo} onChange={setMeteo} />
        </Carte>

        <Text style={styles.section}>Photos à ajouter ({photos.length})</Text>
        <View style={styles.photos}>
          {photos.map((p) => (
            <Pressable key={p.uri} onPress={() => setPhotos((l) => l.filter((x) => x !== p))}>
              <Image source={{ uri: p.uri }} style={styles.photo} />
              <Ionicons name="close-circle" size={22} color={couleurs.erreur} style={styles.retirer} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: espace.s }}>
          <View style={{ flex: 1 }}>
            <Bouton titre="Caméra" icone="camera-outline" variante="secondaire" onPress={() => ajouterPhoto(true)} />
          </View>
          <View style={{ flex: 1 }}>
            <Bouton titre="Galerie" icone="images-outline" variante="secondaire" onPress={() => ajouterPhoto(false)} />
          </View>
        </View>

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
  zone: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlignVertical: 'top',
    color: couleurs.texte,
  },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: espace.s },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: espace.s, marginBottom: espace.s },
  photo: { width: 96, height: 96, borderRadius: 10 },
  retirer: { position: 'absolute', top: 2, right: 2 },
}));
