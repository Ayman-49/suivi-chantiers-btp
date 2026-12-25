import React from 'react';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Suivi des chantiers' }} />
      <Stack.Screen name="taches/index" options={{ title: 'Tâches' }} />
      <Stack.Screen name="taches/[id]" options={{ title: 'Détail de la tâche' }} />
      <Stack.Screen name="taches/nouveau" options={{ title: 'Nouvelle tâche' }} />
      <Stack.Screen name="incidents/index" options={{ title: 'Incidents' }} />
      <Stack.Screen name="incidents/nouveau" options={{ title: 'Signaler un incident' }} />
    </Stack>
  );
}
