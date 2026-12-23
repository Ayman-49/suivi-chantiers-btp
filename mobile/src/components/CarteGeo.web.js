// Version navigateur : react-native-maps n'existe pas sur le web, on affiche OpenStreetMap
import { Text, View } from 'react-native';
import { espace } from '../theme';
import { creerStyles } from '../context/ThemeContext';

export function CarteGeo({ latitude, longitude, titre, onChoisir }) {
  const { styles } = useStyles();
  const aUnePosition = latitude !== null && longitude !== null;
  // zone affichée : ouest, sud, est, nord (le Maroc entier si aucune position)
  const zone = aUnePosition
    ? [longitude - 0.008, latitude - 0.005, longitude + 0.008, latitude + 0.005]
    : [-13.2, 27.6, -1.0, 35.9];
  const repere = aUnePosition ? `&marker=${latitude},${longitude}` : '';
  return (
    <View>
      <View style={styles.carte}>
        <iframe
          title={titre || 'Carte'}
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${zone.join(',')}&layer=mapnik${repere}`}
          style={{ border: 0, width: '100%', height: '100%' }}
        />
      </View>
      {onChoisir && <Text style={styles.aide}>Dans le navigateur, utilisez le bouton « Utiliser ma position ».</Text>}
    </View>
  );
}

const useStyles = creerStyles((couleurs) => ({
  carte: { height: 200, borderRadius: 14, overflow: 'hidden', backgroundColor: couleurs.bordure },
  aide: { color: couleurs.texteDoux, fontSize: 12, marginTop: espace.xs },
}));
