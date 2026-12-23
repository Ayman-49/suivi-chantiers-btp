// Petit moteur 3D : transforme des immeubles en tracés SVG.
// Repère : x et y au sol, z vers le haut. Projection orthographique, caméra en hauteur.
const INCLINAISON = 0.5; // angle de la caméra (radians)
const ETAGE = 0.42; // hauteur d'un étage
const SIN = Math.sin(INCLINAISON);
const COS = Math.cos(INCLINAISON);

// Mélange deux couleurs hexadécimales (t = 0 : a, t = 1 : b)
function melanger(a, b, t) {
  const canal = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(canal(a, i) * (1 - t) + canal(b, i) * t).toString(16).padStart(2, '0'))
    .join('')}`;
}

const chemin = (points, fermer = true) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${fermer ? 'Z' : ''}`;

// Place les immeubles sur une grille carrée centrée
export function disposer(immeubles) {
  const colonnes = Math.ceil(Math.sqrt(immeubles.length)) || 1;
  const rangees = Math.ceil(immeubles.length / colonnes) || 1;
  const pas = 2.5;
  return immeubles.map((im, i) => ({
    ...im,
    x: ((i % colonnes) - (colonnes - 1) / 2) * pas,
    y: (Math.floor(i / colonnes) - (rangees - 1) / 2) * pas,
  }));
}

/**
 * immeubles : [{ x, y, etages, avancement (0-100), toit?, numero? }]
 * croissance : 0 à 1, sert à faire monter les immeubles à l'ouverture
 * Retourne { traces: [{ d, fill, stroke, ... }], numeros: [{ x, y, texte }] }
 */
export function construireScene({ immeubles, angle, croissance = 1, largeur, hauteur, teintes, sol = true, grue = true }) {
  const traces = [];
  const numeros = [];
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  // Dimensions de la scène, pour qu'elle tienne dans le cadre quel que soit l'angle
  const demi = 0.8; // demi-largeur d'un immeuble
  const bord = Math.max(...immeubles.map((im) => Math.max(Math.abs(im.x), Math.abs(im.y)))) + demi + 0.45;
  const rayon = bord * Math.SQRT2;
  const enTravaux = (im) => im.avancement > 0 && im.avancement < 100;
  const haut = Math.max(...immeubles.map((im) => im.etages * ETAGE + (grue && enTravaux(im) ? 0.9 : 0.35)));
  const echelle = Math.min(largeur / (2 * rayon), (hauteur - (immeubles[0].numero ? 30 : 8)) / (2 * rayon * SIN + haut * COS));
  const cx = largeur / 2;
  const cy = hauteur - 6 - rayon * SIN * echelle;

  const profondeur = (x, y) => x * sinA + y * cosA;
  const projeter = (x, y, z) => [
    cx + (x * cosA - y * sinA) * echelle,
    cy + (profondeur(x, y) * SIN - z * COS) * echelle,
  ];
  const carre = (x, y, r, z) =>
    [[-r, -r], [r, -r], [r, r], [-r, r]].map(([dx, dy]) => projeter(x + dx, y + dy, z));

  // Les 4 faces : normale et arête (de a vers b)
  const faces = [
    { n: [0, 1], a: [-1, 1], b: [1, 1] },
    { n: [1, 0], a: [1, 1], b: [1, -1] },
    { n: [0, -1], a: [1, -1], b: [-1, -1] },
    { n: [-1, 0], a: [-1, -1], b: [-1, 1] },
  ];
  const visibles = faces
    .filter((f) => profondeur(...f.n) > 0.001)
    // lumière venant de la gauche de la caméra
    .map((f) => ({ ...f, ombre: 0.5 + 0.5 * (f.n[0] * cosA - f.n[1] * sinA) }));

  const boite = (x, y, r, z0, z1, clair, fonce, dessus) => {
    visibles.forEach((f) => {
      const p = (s, z) => projeter(x + s[0] * r, y + s[1] * r, z);
      traces.push({ d: chemin([p(f.a, z0), p(f.b, z0), p(f.b, z1), p(f.a, z1)]), fill: melanger(clair, fonce, f.ombre) });
    });
    traces.push({ d: chemin(carre(x, y, r, z1)), fill: dessus });
  };

  if (sol) {
    boite(0, 0, bord, -0.14, 0, teintes.solCote, teintes.solCoteOmbre, teintes.sol);
    let grille = '';
    for (let i = 1; i < 6; i += 1) {
      const t = -bord + (2 * bord * i) / 6;
      grille += chemin([projeter(t, -bord, 0), projeter(t, bord, 0)], false);
      grille += chemin([projeter(-bord, t, 0), projeter(bord, t, 0)], false);
    }
    traces.push({ d: grille, stroke: teintes.grille, strokeWidth: 1 });
  }

  // du plus éloigné au plus proche
  [...immeubles]
    .sort((a, b) => profondeur(a.x, a.y) - profondeur(b.x, b.y))
    .forEach((im) => {
      const { x, y } = im;
      const total = im.etages * ETAGE;
      const construit = (total * im.avancement * croissance) / 100;
      if (sol) traces.push({ d: chemin(carre(x, y, demi * 1.18, 0)), fill: teintes.ombreSol });

      if (construit > 0.01) {
        boite(x, y, demi, 0, construit, teintes.mur, teintes.murOmbre, im.toit || teintes.toit);

        // fenêtres des étages terminés, regroupées en deux tracés par face
        visibles.forEach((f) => {
          let allumees = '';
          let eteintes = '';
          for (let e = 0; (e + 0.86) * ETAGE < construit; e += 1) {
            for (let c = 0; c < 4; c += 1) {
              const point = (u, v) => {
                const s = [f.a[0] + (f.b[0] - f.a[0]) * u, f.a[1] + (f.b[1] - f.a[1]) * u];
                return projeter(x + s[0] * demi, y + s[1] * demi, (e + v) * ETAGE);
              };
              const u = 0.09 + c * 0.22;
              const d = chemin([point(u, 0.28), point(u + 0.15, 0.28), point(u + 0.15, 0.8), point(u, 0.8)]);
              const face = faces.findIndex((g) => g.n[0] === f.n[0] && g.n[1] === f.n[1]);
              if ((e * 7 + c * 5 + face * 3) % 4 === 0) allumees += d;
              else eteintes += d;
            }
          }
          if (eteintes) traces.push({ d: eteintes, fill: teintes.vitre });
          if (allumees) traces.push({ d: allumees, fill: teintes.vitreAllumee });
        });
      }

      // ossature des étages restant à construire
      if (im.avancement < 100) {
        let ossature = '';
        for (let e = Math.floor(construit / ETAGE + 0.001) + 1; e <= im.etages; e += 1) {
          ossature += chemin(carre(x, y, demi, e * ETAGE));
        }
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([dx, dy]) => {
          ossature += chemin([projeter(x + dx * demi, y + dy * demi, construit), projeter(x + dx * demi, y + dy * demi, total)], false);
        });
        traces.push({ d: ossature, stroke: teintes.ossature, strokeWidth: 1 });
      }

      // grue au-dessus des chantiers en cours
      if (grue && enTravaux(im)) {
        const z = total + 0.5;
        const rot = -angle * 1.6 + x;
        const bras = (r, h) => projeter(x + Math.cos(rot) * r, y + Math.sin(rot) * r, h);
        const sommet = projeter(x, y, z + 0.3);
        const d =
          chemin([projeter(x, y, construit), sommet], false) +
          chemin([bras(-0.55, z), bras(1.35, z)], false) +
          chemin([bras(-0.55, z), sommet, bras(1.35, z)], false) +
          chemin([bras(1.1, z), bras(1.1, z - 0.45)], false);
        traces.push({ d, stroke: teintes.grue, strokeWidth: Math.max(1.4, echelle * 0.055) });
        traces.push({ d: chemin([bras(1.0, z - 0.45), bras(1.2, z - 0.45), bras(1.2, z - 0.58), bras(1.0, z - 0.58)]), fill: teintes.grue });
      }

      if (im.numero) {
        // au-dessus de l'immeuble (et de sa grue), pour rester visible sous tous les angles
        const [px, py] = projeter(x, y, total + (grue && enTravaux(im) ? 0.8 : 0.2));
        numeros.push({ x: px, y: Math.max(py - 11, 10), texte: String(im.numero) });
      }
    });

  return { traces, numeros };
}
