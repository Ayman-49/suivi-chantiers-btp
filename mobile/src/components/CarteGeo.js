// Carte géographique sur téléphone ; si onChoisir est fourni, un appui place le repère
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { creerStyles } from '../context/ThemeContext';

export function CarteGeo({ latitude, longitude, titre, onChoisir }) {
  const { styles } = useStyles();
  const aUnePosition = latitude !== null && longitude !== null;
  const region = {
    latitude: aUnePosition ? latitude : 31.7917,
    longitude: aUnePosition ? longitude : -7.0926,
    latitudeDelta: aUnePosition ? 0.01 : 10,
    longitudeDelta: aUnePosition ? 0.01 : 10,
  };
  return (
    <View style={styles.carte}>
      <MapView
        // recrée la carte quand le repère change pour la recentrer
        key={`${latitude},${longitude}`}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        onPress={onChoisir ? (e) => onChoisir(e.nativeEvent.coordinate) : undefined}
      >
        {aUnePosition && <Marker coordinate={{ latitude, longitude }} title={titre} />}
      </MapView>
    </View>
  );
}

const useStyles = creerStyles((couleurs) => ({
  carte: { height: 200, borderRadius: 14, overflow: 'hidden', backgroundColor: couleurs.bordure },
}));
