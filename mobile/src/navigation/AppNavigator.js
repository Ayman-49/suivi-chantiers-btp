// Navigation de l'application (React Navigation)
// - pas connecté  -> écran de connexion
// - connecté      -> onglets du bas ; l'onglet "Utilisateurs" n'apparaît que pour l'administrateur
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Chargement } from '../components/ui';
import { couleurs } from '../theme';
import LoginScreen from '../screens/LoginScreen';
import ProfileScreen from '../screens/ProfileScreen';
import UsersListScreen from '../screens/UsersListScreen';
import UserFormScreen from '../screens/UserFormScreen';
import PlaceholderScreen from '../screens/PlaceholderScreen';

const Stack = createNativeStackNavigator();
const Onglets = createBottomTabNavigator();

const enteteSombre = {
  headerStyle: { backgroundColor: couleurs.sombre },
  headerTintColor: couleurs.blanc,
  headerTitleStyle: { fontWeight: '700' },
};

const ICONES = {
  Chantiers: 'business',
  Taches: 'checkbox',
  Rapports: 'document-text',
  Utilisateurs: 'people',
  Profil: 'person-circle',
};

function OngletsPrincipaux() {
  const { utilisateur } = useAuth();
  return (
    <Onglets.Navigator
      screenOptions={({ route }) => ({
        ...enteteSombre,
        tabBarActiveTintColor: couleurs.primaireFonce,
        tabBarInactiveTintColor: couleurs.texteDoux,
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? ICONES[route.name] : `${ICONES[route.name]}-outline`} size={size} color={color} />
        ),
      })}
    >
      {/* Modules des autres membres : remplacer PlaceholderScreen par leur écran */}
      <Onglets.Screen
        name="Chantiers"
        component={PlaceholderScreen}
        initialParams={{ titre: 'Chantiers', responsable: 'Amouchal Housam', icone: 'business-outline' }}
      />
      <Onglets.Screen
        name="Taches"
        component={PlaceholderScreen}
        options={{ title: 'Tâches' }}
        initialParams={{ titre: 'Tâches et incidents', responsable: 'Mouh Mohamed Amine', icone: 'checkbox-outline' }}
      />
      <Onglets.Screen
        name="Rapports"
        component={PlaceholderScreen}
        initialParams={{ titre: 'Rapports et matériaux', responsable: 'Kinana Souhail', icone: 'document-text-outline' }}
      />

      {utilisateur.role === 'admin' && (
        <Onglets.Screen name="Utilisateurs" component={UsersListScreen} />
      )}
      <Onglets.Screen name="Profil" component={ProfileScreen} options={{ title: 'Mon profil' }} />
    </Onglets.Navigator>
  );
}

export default function AppNavigator() {
  const { utilisateur, chargement } = useAuth();

  if (chargement) return <Chargement />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={enteteSombre}>
        {utilisateur ? (
          <>
            <Stack.Screen name="Principal" component={OngletsPrincipaux} options={{ headerShown: false }} />
            <Stack.Screen name="FormulaireUtilisateur" component={UserFormScreen} />
          </>
        ) : (
          <Stack.Screen name="Connexion" component={LoginScreen} options={{ headerShown: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
