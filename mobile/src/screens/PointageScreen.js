import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { chantierService } from '../api/chantierService';
import { useAuth } from '../context/AuthContext';
import { Bouton, Chargement, MessageErreur } from '../components/ui';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { formatDate } from '../utils/format';

export default function PointageScreen({ navigation, route }) {
  const { styles, couleurs } = useStyles();
  const { id, nom } = route.params;
  const { utilisateur } = useAuth();
  const ouvrier = utilisateur.role === 'ouvrier';
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: ouvrier ? 'Pointage' : 'Pointages' });
  }, [navigation, ouvrier]);

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setDonnees(await chantierService.pointages(id));
    } catch (e) {
      setErreur(e.message);
    }
  }, [id]);

  useEffect(() => {
    charger();
  }, [charger]);

  async function pointer(type) {
    setErreur('');
    setEnvoi(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) throw new Error('La localisation est nécessaire pour pointer.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setDonnees(await chantierService.pointer(id, type, coords));
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  if (!donnees && !erreur) return <Chargement />;

  const present = donnees?.present_ici;

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={{ ...largeurMax, padding: espace.m }}
      data={donnees?.historique || []}
      keyExtractor={(p) => String(p.id)}
      ListHeaderComponent={
        <>
          <MessageErreur message={erreur} />
          <Text style={styles.chantier}>{nom}</Text>
          {ouvrier && donnees && (
            <View style={styles.bloc}>
              <Ionicons
                name={present ? 'checkmark-circle-outline' : 'location-outline'}
                size={44}
                style={{ textAlign: 'center' }}
                color={present ? couleurs.succes : couleurs.texteDoux}
              />
              <Text style={styles.etat}>
                {present
                  ? 'Vous êtes présent sur ce chantier'
                  : donnees.present_ailleurs
                    ? 'Pointez d’abord la sortie de l’autre chantier'
                    : 'Vous n’avez pas pointé'}
              </Text>
              <Bouton
                titre={present ? 'Pointer ma sortie' : 'Pointer mon entrée'}
                icone={present ? 'log-out' : 'log-in'}
                chargement={envoi}
                disabled={donnees.present_ailleurs}
                onPress={() => pointer(present ? 'sortie' : 'entree')}
              />
            </View>
          )}
          <Text style={styles.section}>Historique</Text>
        </>
      }
      ListEmptyComponent={<Text style={styles.vide}>Aucun pointage.</Text>}
      renderItem={({ item }) => (
        <View style={styles.ligne}>
          <Ionicons
            name={item.type === 'entree' ? 'log-in-outline' : 'log-out-outline'}
            size={20}
            color={item.type === 'entree' ? couleurs.succes : couleurs.texteDoux}
          />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.nom}>{ouvrier ? (item.type === 'entree' ? 'Entrée' : 'Sortie') : item.nom}</Text>
            <Text style={styles.vide}>
              {formatDate(item.pointe_le)} à {item.pointe_le.slice(11, 16)}
            </Text>
          </View>
          {item.distance_m !== null && <Text style={styles.vide}>à {item.distance_m} m</Text>}
        </View>
      )}
    />
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  chantier: { fontSize: 20, fontWeight: '700', color: couleurs.texte },
  bloc: { backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.bordure, borderRadius: 12, padding: espace.l, marginTop: espace.m, alignItems: 'stretch' },
  etat: { textAlign: 'center', fontWeight: '600', color: couleurs.texte, marginVertical: espace.m },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: couleurs.carte,
    padding: 14,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    borderRadius: 12,
    marginBottom: espace.s,
  },
  nom: { fontWeight: '600', color: couleurs.texte },
  vide: { color: couleurs.texteDoux, fontSize: 13 },
}));
