// Dans le navigateur, Alert.alert ne fait rien : on la remplace par les boîtes du navigateur,
// sinon les confirmations de suppression ne répondraient pas
import { Alert } from 'react-native';

Alert.alert = (titre, message, boutons = []) => {
  const texte = [titre, message].filter(Boolean).join('\n\n');
  const action = boutons.find((b) => b.style !== 'cancel');
  if (boutons.length < 2) {
    window.alert(texte);
    action?.onPress?.();
  } else if (window.confirm(texte)) {
    action?.onPress?.();
  } else {
    boutons.find((b) => b.style === 'cancel')?.onPress?.();
  }
};
