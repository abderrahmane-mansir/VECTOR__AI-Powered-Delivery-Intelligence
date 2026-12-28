// Synthetic probabilities for the PFE demonstration.
export function predict(id: number) {
  const seed = (id * id * 137 + id * 47 + 239) % 997;
  return Math.round(4 + 91 * (seed / 997) ** 7);
}
export const reasons = [
  "Congestion prévue",
  "Destinataire absent",
  "Accès difficile",
];
export const actions = [
  "Décaler le créneau",
  "Confirmer la présence",
  "Préciser le point de dépôt",
];
