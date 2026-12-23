// Navigation de l'application (React Navigation)
// - pas connecté  -> écran de connexion
// - connecté      -> onglets du bas ; l'onglet "Utilisateurs" n'apparaît que pour l'administrateur
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Chargement } from '../components/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import BoutonTheme from '../components/BoutonTheme';
import LoginScreen from '../screens/LoginScreen';
import ProfileScreen from '../screens/ProfileScreen';
import UsersListScreen from '../screens/UsersListScreen';
import UserFormScreen from '../screens/UserFormScreen';
import TachesScreen from '../screens/TachesScreen';
import TacheDetailScreen from '../screens/TacheDetailScreen';
import TacheFormScreen from '../screens/TacheFormScreen';
import IncidentFormScreen from '../screens/IncidentFormScreen';
import { ChantiersProvider } from '../context/ChantiersContext';
import ChantiersScreen from '../screens/ChantiersScreen';
import ChantierDetailScreen from '../screens/ChantierDetailScreen';
import ChantierFormScreen from '../screens/ChantierFormScreen';
import TableauBordScreen from '../screens/TableauBordScreen';
import PointageScreen from '../screens/PointageScreen';
import RapportsScreen from '../screens/RapportsScreen';
import RapportDetailScreen from '../screens/RapportDetailScreen';
import RapportFormScreen from '../screens/RapportFormScreen';
import MateriauFormScreen from '../screens/MateriauFormScreen';

const Stack = createNativeStackNavigator();
const Onglets = createBottomTabNavigator();

// En-tête commun, avec le bouton de changement de mode
const optionsEntete = (couleurs) => ({
  headerStyle: { backgroundColor: couleurs.entete },
  headerTintColor: couleurs.texte,
  headerTitleStyle: { fontSize: 18, fontWeight: '600', color: couleurs.texte },
  headerShadowVisible: false,
  headerRight: () => <BoutonTheme />,
});

const ICONES = {
  Chantiers: 'business',
  Taches: 'checkbox',
  Rapports: 'document-text',
  Utilisateurs: 'people',
  Profil: 'person',
};

function OngletsPrincipaux() {
  const { utilisateur } = useAuth();
  const { couleurs } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Onglets.Navigator
      screenOptions={({ route }) => ({
        ...optionsEntete(couleurs),
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: 22, fontWeight: '700', color: couleurs.texte },
        tabBarActiveTintColor: couleurs.primaireFonce,
        tabBarInactiveTintColor: couleurs.texteDoux,
        tabBarStyle: { backgroundColor: couleurs.carte, borderTopColor: couleurs.bordure, height: 60 + bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? ICONES[route.name] : `${ICONES[route.name]}-outline`} size={22} color={color} />
        ),
      })}
    >
      <Onglets.Screen name="Chantiers" component={ChantiersScreen} />
      <Onglets.Screen name="Taches" component={TachesScreen} options={{ title: 'Tâches' }} />
      {/* Journal et matériaux : réservés au chef de chantier et à l'administrateur */}
      {utilisateur.role !== 'ouvrier' && <Onglets.Screen name="Rapports" component={RapportsScreen} />}
      {utilisateur.role === 'admin' && (
        <Onglets.Screen name="Utilisateurs" component={UsersListScreen} />
      )}
      <Onglets.Screen name="Profil" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Onglets.Navigator>
  );
}

export default function AppNavigator() {
  const { utilisateur, chargement } = useAuth();
  const { couleurs, mode } = useTheme();

  if (chargement) return <Chargement />;

  const base = mode === 'sombre' ? DarkTheme : DefaultTheme;
  const themeNavigation = {
    ...base,
    colors: {
      ...base.colors,
      primary: couleurs.primaireFonce,
      background: couleurs.fond,
      card: couleurs.carte,
      text: couleurs.texte,
      border: couleurs.bordure,
    },
  };

  return (
    <ChantiersProvider>
      <NavigationContainer theme={themeNavigation}>
        <Stack.Navigator screenOptions={optionsEntete(couleurs)}>
          {utilisateur ? (
            <>
              <Stack.Screen name="Principal" component={OngletsPrincipaux} options={{ headerShown: false }} />
              <Stack.Screen name="FormulaireUtilisateur" component={UserFormScreen} />
              <Stack.Screen name="DetailChantier" component={ChantierDetailScreen} options={{ title: 'Chantier' }} />
              <Stack.Screen name="FormulaireChantier" component={ChantierFormScreen} />
              <Stack.Screen name="TableauBord" component={TableauBordScreen} options={{ title: 'Tableau de bord' }} />
              <Stack.Screen name="DetailTache" component={TacheDetailScreen} options={{ title: 'Tâche' }} />
              <Stack.Screen name="FormulaireTache" component={TacheFormScreen} />
              <Stack.Screen name="FormulaireIncident" component={IncidentFormScreen} options={{ title: 'Signaler un incident' }} />
              <Stack.Screen name="Pointage" component={PointageScreen} />
              <Stack.Screen name="DetailRapport" component={RapportDetailScreen} options={{ title: 'Rapport' }} />
              <Stack.Screen name="FormulaireRapport" component={RapportFormScreen} />
              <Stack.Screen name="FormulaireMateriau" component={MateriauFormScreen} />
            </>
          ) : (
            <Stack.Screen name="Connexion" component={LoginScreen} options={{ headerShown: false }} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </ChantiersProvider>
  );
}
