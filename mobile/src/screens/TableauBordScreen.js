import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { chantierService } from '../api/chantierService';
import { Carte, Chargement, MessageErreur } from '../components/ui';
import { BadgeStatut, BarreProgression } from '../components/chantier';
import { Scene3D } from '../components/Batiment3D';
import { espace, largeurMax } from '../theme';
import { creerStyles } from '../context/ThemeContext';
import { STATUTS } from '../utils/format';
import { disposer } from '../utils/scene3d';

// Indicateur chiffré ; en rouge quand il signale un problème
function Indicateur({ valeur, libelle, alerte }) {
  const { styles, couleurs } = useStyles();
  return (
    <View style={styles.indicateur}>
      <Text style={[styles.valeur, alerte && valeur > 0 && { color: couleurs.erreur }]}>{valeur}</Text>
      <Text style={styles.libelle}>{libelle}</Text>
    </View>
  );
}

export default function TableauBordScreen() {
  const { styles } = useStyles();
  const [stats, setStats] = useState(null);
  const [erreur, setErreur] = useState('');
  const [rafraichissement, setRafraichissement] = useState(false);

  const charger = useCallback(async () => {
    try {
      setErreur('');
      setStats(await chantierService.statistiques());
    } catch (e) {
      setErreur(e.message);
    } finally {
      setRafraichissement(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  // un immeuble par chantier : hauteur construite = avancement, toit = couleur du statut
  const ville = useMemo(
    () =>
      disposer(
        (stats?.chantiers || []).map((c, i) => ({
          etages: 7,
          avancement: c.avancement,
          toit: STATUTS[c.statut]?.couleur,
          numero: i + 1,
        }))
      ),
    [stats]
  );

  if (!stats) {
    return erreur ? (
      <View style={{ padding: espace.m }}>
        <MessageErreur message={erreur} />
      </View>
    ) : (
      <Chargement />
    );
  }

  const incidents = stats.incidents_ouverts;
  const totalIncidents = incidents.faible + incidents.moyenne + incidents.critique;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ ...largeurMax, padding: espace.m, paddingBottom: espace.xl }}
      refreshControl={
        <RefreshControl
          refreshing={rafraichissement}
          onRefresh={() => {
            setRafraichissement(true);
            charger();
          }}
        />
      }
    >
      <MessageErreur message={erreur} />

      <Carte>
        <View style={styles.ligneTitre}>
          <Text style={styles.titre}>Avancement moyen</Text>
          <Text style={styles.doux}>{stats.nb_chantiers} chantiers</Text>
        </View>
        <Text style={styles.principal}>{stats.avancement_moyen} %</Text>
        <BarreProgression valeur={stats.avancement_moyen} />
      </Carte>

      {ville.length > 0 && (
        <>
          <Text style={styles.section}>Vos chantiers en 3D</Text>
          <Carte>
            <Scene3D immeubles={ville} hauteur={290} description="Vue 3D des chantiers selon leur avancement" />
            <View style={styles.legende}>
              {stats.chantiers.map((c, i) => (
                <Text key={c.id} style={styles.doux}>
                  <Text style={styles.numero}>{i + 1}</Text>  {c.nom} · {c.avancement} %
                </Text>
              ))}
            </View>
          </Carte>
        </>
      )}

      <Text style={styles.section}>À surveiller</Text>
      <View style={styles.grille}>
        <Indicateur valeur={stats.chantiers_en_retard} libelle="Chantiers en retard" alerte />
        <Indicateur valeur={stats.taches_en_retard} libelle="Tâches en retard" alerte />
        <Indicateur valeur={totalIncidents} libelle="Incidents ouverts" alerte />
        <Indicateur valeur={incidents.critique} libelle="Incidents critiques" alerte />
        <Indicateur valeur={stats.alertes_stock} libelle="Alertes de stock" alerte />
        <Indicateur valeur={stats.presents} libelle="Ouvriers présents" />
      </View>

      <Text style={styles.section}>Répartition par statut</Text>
      <Carte>
        <View style={styles.repartition}>
          {Object.entries(STATUTS).map(([cle, s]) =>
            stats.par_statut[cle] > 0 ? (
              <View key={cle} style={{ flex: Number(stats.par_statut[cle]), backgroundColor: s.couleur }} />
            ) : null
          )}
        </View>
        {Object.keys(STATUTS).map((cle) => (
          <View key={cle} style={styles.statut}>
            <BadgeStatut statut={cle} />
            <Text style={styles.nombre}>{stats.par_statut[cle]}</Text>
          </View>
        ))}
      </Carte>

      <Text style={styles.section}>Avancement par chantier</Text>
      <Carte style={{ paddingVertical: 0 }}>
        {stats.chantiers.map((c, i) => (
          <View key={c.id} style={[styles.chantier, i > 0 && styles.separe]}>
            <View style={styles.ligneTitre}>
              <Text style={styles.nom} numberOfLines={1}>{c.nom}</Text>
              <Text style={styles.nombre}>{c.avancement} %</Text>
            </View>
            <BarreProgression valeur={c.avancement} />
            {c.en_retard ? <Text style={styles.retard}>En retard</Text> : null}
          </View>
        ))}
      </Carte>
    </ScrollView>
  );
}

const useStyles = creerStyles((couleurs) => ({
  page: { flex: 1, backgroundColor: couleurs.fond },
  ligneTitre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: espace.s },
  titre: { fontSize: 14, fontWeight: '500', color: couleurs.texte },
  doux: { fontSize: 13, color: couleurs.texteDoux },
  principal: { fontSize: 40, fontWeight: '700', letterSpacing: -1, color: couleurs.texte, marginBottom: 12 },
  section: { fontSize: 15, fontWeight: '600', color: couleurs.texte, marginTop: espace.l, marginBottom: espace.s },
  legende: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6, marginTop: 12 },
  numero: { fontWeight: '700', color: couleurs.texte },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  indicateur: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 150,
    padding: 14,
    backgroundColor: couleurs.carte,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  valeur: { fontSize: 26, fontWeight: '700', color: couleurs.texte },
  libelle: { fontSize: 13, color: couleurs.texteDoux, marginTop: 2 },
  repartition: {
    flexDirection: 'row',
    gap: 2,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: couleurs.neutre,
    marginBottom: espace.s,
  },
  statut: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7 },
  nombre: { fontSize: 14, fontWeight: '600', color: couleurs.texte, fontVariant: ['tabular-nums'] },
  chantier: { paddingVertical: 14 },
  separe: { borderTopWidth: 1, borderColor: couleurs.bordure },
  nom: { flex: 1, fontSize: 14, fontWeight: '500', color: couleurs.texte, marginRight: 12 },
  retard: { fontSize: 13, fontWeight: '600', color: couleurs.erreur, marginTop: 6 },
}));
