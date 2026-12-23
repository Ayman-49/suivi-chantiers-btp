import { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { rapportService } from '../api/rapportService';
import { useAuth } from '../context/AuthContext';
import { Bouton, Carte, Chargement, MessageErreur } from '../components/ui';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { formatDate } from '../utils/format';
import { exporterRapport } from '../utils/pdf';

export default function RapportDetailScreen({ navigation, route }) {
  const { styles } = useStyles();
  const { id } = route.params;
  const { utilisateur } = useAuth();
  const chef = utilisateur.role === 'chef_chantier';
  const [rapport, setRapport] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [erreur, setErreur] = useState('');
  const [export_, setExport] = useState(false);
  const [photosPretes, setPhotosPretes] = useState(false);

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setPhotosPretes(false);
      const r = await rapportService.detail(id);
      setRapport(r);
      setPhotos(await Promise.all(r.photos.map((p) => rapportService.photo(p.id))));
      setPhotosPretes(true);
    } catch (e) {
      setErreur(e.message);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  async function exporter() {
    setErreur('');
    setExport(true);
    try {
      await exporterRapport(rapport, photos);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setExport(false);
    }
  }

  function confirmer(titre, message, action) {
    Alert.alert(titre, message, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await action();
          } catch (e) {
            setErreur(e.message);
          }
        },
      },
    ]);
  }

  const supprimerRapport = () =>
    confirmer('Supprimer', 'Supprimer ce rapport et ses photos ?', async () => {
      await rapportService.supprimer(id);
      navigation.goBack();
    });

  const supprimerPhoto = (photoId) =>
    confirmer('Photo', 'Supprimer cette photo ?', async () => {
      await rapportService.supprimerPhoto(photoId);
      await charger();
    });

  if (!rapport) {
    return erreur ? (
      <View style={{ padding: espace.m }}>
        <MessageErreur message={erreur} />
      </View>
    ) : (
      <Chargement />
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: espace.xl }}>
      <MessageErreur message={erreur} />
      <Carte>
        <Text style={styles.date}>{formatDate(rapport.date_rapport)}</Text>
        <Text style={styles.doux}>{rapport.chantier_nom} · {rapport.auteur_nom || '—'}</Text>
        <Text style={styles.doux}>Météo : {rapport.meteo || '—'} · Effectif : {rapport.nb_ouvriers}</Text>
        <Text style={styles.description}>{rapport.description}</Text>
      </Carte>

      <Text style={styles.section}>Photos ({rapport.photos.length})</Text>
      {!photosPretes && !erreur && <Text style={styles.doux}>Chargement des photos…</Text>}
      {photos.map((p) => (
        <Pressable key={p.id} disabled={!chef} onLongPress={() => supprimerPhoto(p.id)}>
          <Image source={{ uri: p.image }} style={styles.photo} />
        </Pressable>
      ))}
      {chef && photos.length > 0 && <Text style={styles.doux}>Appui long sur une photo pour la supprimer.</Text>}

      <View style={{ marginTop: espace.l, gap: espace.s }}>
        <Bouton
          titre="Exporter en PDF"
          icone="share-outline"
          onPress={exporter}
          chargement={export_}
          disabled={!photosPretes}
        />
        {chef && (
          <>
            <Bouton
              titre="Modifier / ajouter des photos"
              icone="create-outline"
              variante="secondaire"
              onPress={() => navigation.navigate('FormulaireRapport', { rapport, chantierId: rapport.chantier_id })}
            />
            <Bouton titre="Supprimer le rapport" icone="trash-outline" variante="danger" onPress={supprimerRapport} />
          </>
        )}
      </View>
    </ScrollView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  date: { fontSize: 22, fontWeight: '700', color: couleurs.texte },
  doux: { color: couleurs.texteDoux, marginTop: espace.xs },
  description: { color: couleurs.texte, fontSize: 16, lineHeight: 23, marginTop: espace.m },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  photo: { width: '100%', height: 220, borderRadius: 12, marginBottom: espace.s, backgroundColor: couleurs.bordure },
}));
