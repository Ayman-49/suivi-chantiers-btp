// Mise en forme des dates, montants et statuts
export const STATUTS = {
  planifie: { libelle: 'Planifié', couleur: '#3B82F6' },
  en_cours: { libelle: 'En cours', couleur: '#D97706' },
  suspendu: { libelle: 'Suspendu', couleur: '#EF4444' },
  termine: { libelle: 'Terminé', couleur: '#10B981' },
};

export const STATUTS_TACHE = {
  a_faire: { libelle: 'À faire', couleur: '#94A3B8' },
  en_cours: { libelle: 'En cours', couleur: '#D97706' },
  terminee: { libelle: 'Terminée', couleur: '#10B981' },
};

export const GRAVITES = {
  faible: { libelle: 'Faible', couleur: '#3B82F6' },
  moyenne: { libelle: 'Moyenne', couleur: '#D97706' },
  critique: { libelle: 'Critique', couleur: '#EF4444' },
};

// '2026-12-14' -> '14/12/2026'
export function formatDate(date) {
  if (!date) return '—';
  const [a, m, j] = date.slice(0, 10).split('-');
  return `${j}/${m}/${a}`;
}

// Date du jour du téléphone au format AAAA-MM-JJ
export function aujourdhui() {
  const d = new Date();
  const deux = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

export function formatBudget(montant) {
  if (montant === null || montant === undefined) return '—';
  return `${String(Math.round(montant)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DH`;
}
