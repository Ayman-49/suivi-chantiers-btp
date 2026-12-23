// Vues 3D de l'application (dessinées avec react-native-svg, compatible Expo Go et web)
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, Platform, Pressable, View } from 'react-native';
import Svg, { Circle, Path, Text as TexteSvg } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { construireScene } from '../utils/scene3d';

const TEINTES = {
  clair: {
    mur: '#F3F5F8', murOmbre: '#B9C2CF', toit: '#DDE2EA',
    vitre: '#7C8CA3', vitreAllumee: '#F59E0B',
    sol: '#E9ECF1', solCote: '#D3D9E2', solCoteOmbre: '#B4BDCA', grille: '#DADFE7', ombreSol: '#CBD2DC',
    ossature: '#98A4B5', grue: '#D97706',
  },
  sombre: {
    mur: '#4A5566', murOmbre: '#262E3A', toit: '#5A6678',
    vitre: '#1A212B', vitreAllumee: '#F5A524',
    sol: '#1C222B', solCote: '#2A323E', solCoteOmbre: '#161B22', grille: '#262E39', ombreSol: '#12161C',
    ossature: '#5E6B7E', grue: '#F5A524',
  },
};

function Dessin({ largeur, hauteur, ...options }) {
  const { mode, couleurs } = useTheme();
  const { traces, numeros } = construireScene({ largeur, hauteur, teintes: TEINTES[mode], ...options });
  return (
    <Svg width={largeur} height={hauteur}>
      {traces.map((t, i) => (
        <Path
          key={i}
          d={t.d}
          fill={t.fill || 'none'}
          stroke={t.stroke || 'none'}
          strokeWidth={t.strokeWidth || 0}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {numeros.map((n) => (
        <Circle key={`c${n.texte}`} cx={n.x} cy={n.y} r={9} fill={couleurs.action} />
      ))}
      {numeros.map((n) => (
        <TexteSvg key={`t${n.texte}`} x={n.x} y={n.y + 4} fontSize={11} fontWeight="700" fontFamily={Platform.OS === 'web' ? 'sans-serif' : undefined} textAnchor="middle" fill={couleurs.surAction}>
          {n.texte}
        </TexteSvg>
      ))}
    </Svg>
  );
}

// Scène animée : les immeubles montent, puis tournent lentement. On la fait pivoter en glissant le doigt.
export function Scene3D({ immeubles, hauteur = 240, description, ...options }) {
  const actif = useIsFocused();
  const [largeur, setLargeur] = useState(0);
  const [vue, setVue] = useState({ angle: 0.6, croissance: 0 });
  const etat = useRef({ angle: 0.6, croissance: 0, vitesse: 0, tenu: false }).current;
  const [reduit, setReduit] = useState(false);

  // respecte le réglage « réduire les animations » du téléphone
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduit).catch(() => {});
  }, []);

  useEffect(() => {
    if (!actif) return undefined;
    let image;
    let precedent = 0;
    function animer(temps) {
      image = requestAnimationFrame(animer);
      const ecart = temps - precedent;
      if (ecart < 30) return; // environ 30 images par seconde
      precedent = temps;
      const dt = Math.min(ecart, 60) / 1000;
      etat.croissance = reduit ? 1 : Math.min(1, etat.croissance + dt / 1.3);
      if (!etat.tenu) {
        etat.angle += (reduit ? 0 : 0.22 * dt) + etat.vitesse * dt;
        etat.vitesse *= 0.92;
      }
      const croissance = 1 - (1 - etat.croissance) ** 3;
      setVue((v) => (v.angle === etat.angle && v.croissance === croissance ? v : { angle: etat.angle, croissance }));
    }
    image = requestAnimationFrame(animer);
    return () => cancelAnimationFrame(image);
  }, [actif, reduit, etat]);

  const gestes = useMemo(() => {
    let depart = 0;
    const lacher = (_, g) => {
      etat.tenu = false;
      etat.vitesse = Math.max(-4, Math.min(4, -g.vx * 5));
    };
    return PanResponder.create({
      // seulement les gestes horizontaux, pour laisser la page défiler
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        depart = etat.angle;
        etat.tenu = true;
      },
      onPanResponderMove: (_, g) => {
        etat.angle = depart - g.dx * 0.011;
      },
      onPanResponderRelease: lacher,
      onPanResponderTerminate: lacher,
    });
  }, [etat]);

  return (
    <View
      {...gestes.panHandlers}
      accessible
      accessibilityRole="image"
      accessibilityLabel={description}
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      style={{ height: hauteur, userSelect: 'none', cursor: 'grab' }}
    >
      {largeur > 0 && <Dessin largeur={largeur} hauteur={hauteur} immeubles={immeubles} {...vue} {...options} />}
    </View>
  );
}

// Petit immeuble fixe pour les listes
export function MiniBatiment({ avancement, taille = 58 }) {
  const immeubles = useMemo(() => [{ x: 0, y: 0, etages: 5, avancement }], [avancement]);
  return <Dessin largeur={taille} hauteur={taille + 10} immeubles={immeubles} angle={0.62} grue={false} />;
}

// Carte qui s'incline en 3D vers le point touché
export function CarteInclinable({ onPress, style, children }) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const taille = useRef({ width: 1, height: 1 }).current;
  const aller = (vx, vy) =>
    Animated.parallel(
      [[x, vx], [y, vy]].map(([v, toValue]) => Animated.spring(v, { toValue, friction: 7, tension: 90, useNativeDriver: true }))
    ).start();
  const borner = (n) => Math.max(-1, Math.min(1, n));
  const angle = (v, max) => v.interpolate({ inputRange: [-1, 1], outputRange: [`${-max}deg`, `${max}deg`] });

  return (
    <Animated.View style={{ transform: [{ perspective: 700 }, { rotateX: angle(y, -9) }, { rotateY: angle(x, 7) }] }}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onLayout={(e) => Object.assign(taille, e.nativeEvent.layout)}
        onPressIn={({ nativeEvent: n }) =>
          aller(borner((n.locationX / taille.width) * 2 - 1), borner((n.locationY / taille.height) * 2 - 1))
        }
        onPressOut={() => aller(0, 0)}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
