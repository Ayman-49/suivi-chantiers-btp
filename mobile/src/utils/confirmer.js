import { Alert } from 'react-native';

// Demande une confirmation avant une suppression définitive
export function confirmerSuppression(message, onConfirmer) {
  Alert.alert('Supprimer', message, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: onConfirmer },
  ]);
}
