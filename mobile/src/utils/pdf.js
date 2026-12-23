// Export du rapport journalier en PDF puis partage (WhatsApp, email, Drive…)
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { formatDate } from './format';

// Empêche un texte saisi d'être interprété comme du HTML
const echapper = (t) =>
  String(t ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function htmlRapport(rapport, photos) {
  return `<html><head><meta charset="utf-8"><style>
    body { font-family: Helvetica, Arial, sans-serif; color: #111827; padding: 24px; }
    header { border-bottom: 6px solid #F59E0B; padding-bottom: 12px; }
    h1 { margin: 0; font-size: 22px; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; }
    td { border: 1px solid #E5E7EB; padding: 8px; }
    td:first-child { width: 30%; background: #F3F4F6; font-weight: bold; }
    p { white-space: pre-wrap; line-height: 1.5; }
    img { width: 48%; margin: 0 1% 12px 0; border-radius: 6px; page-break-inside: avoid; }
  </style></head><body>
    <header><h1>Rapport journalier de chantier</h1><div>${echapper(rapport.chantier_nom)}</div></header>
    <table>
      <tr><td>Date</td><td>${formatDate(rapport.date_rapport)}</td></tr>
      <tr><td>Rédigé par</td><td>${echapper(rapport.auteur_nom)}</td></tr>
      <tr><td>Météo</td><td>${echapper(rapport.meteo)}</td></tr>
      <tr><td>Effectif</td><td>${rapport.nb_ouvriers} ouvriers</td></tr>
    </table>
    <h2>Travaux réalisés</h2><p>${echapper(rapport.description)}</p>
    ${photos.length ? `<h2>Photos</h2>${photos.map((p) => `<img src="${p.image}">`).join('')}` : ''}
  </body></html>`;
}

export async function exporterRapport(rapport, photos) {
  // Navigateur : on ouvre le rapport dans un onglet, puis "Enregistrer en PDF" dans la fenêtre d'impression
  if (Platform.OS === 'web') {
    const fenetre = window.open('', '_blank');
    if (!fenetre) throw new Error('Autorisez les fenêtres pop-up pour exporter le PDF.');
    fenetre.document.write(htmlRapport(rapport, photos));
    fenetre.document.close();
    fenetre.onload = () => fenetre.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html: htmlRapport(rapport, photos) });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Le partage n’est pas disponible sur cet appareil.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
