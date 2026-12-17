import type { DishStat } from './types';

/**
 * Il titolo dice quanti piatti sai davvero (fase "A memoria" o oltre), non quanto hai giocato:
 * salire di titolo vuol dire sapere il menu. Le soglie sono una parte dei piatti dei tuoi banchi (1 = tutti),
 * così ogni titolo è raggiungibile anche con un menu corto.
 */
const TITLES: [number, string][] = [
  [0, 'Garzone'], [0.1, 'Apprendista'], [0.2, 'Pizzaiolo'], [0.35, 'Primo pizzaiolo'], [0.5, 'Capo turno'], [0.7, 'Maestro'], [0.85, 'Chef'], [1, 'Leggenda'],
];
export const knownCount = (stats: Record<string, DishStat>, ids: string[]) => ids.filter((id) => (stats[id]?.box ?? 0) >= 3 && stats[id]?.seen).length;
export function titleFor(known: number, total: number) {
  const need = (k: number) => (k ? Math.max(1, Math.ceil(TITLES[k][0] * total)) : 0);
  let i = 0;
  while (i + 1 < TITLES.length && known >= need(i + 1)) i++;
  const next = TITLES[i + 1];
  return { title: TITLES[i][1], next: next ? { title: next[1], need: need(i + 1) } : null };
}

/** cosa sblocca ogni livello: tipi di ordine nuovi, che pagano di più e usano solo i piatti pronti */
export type Unlock = 'tavolo' | 'varianti' | 'asporto' | 'controllo' | 'sabato';
export const UNLOCKS: { lvl: number; id: Unlock; name: string; text: string }[] = [
  { lvl: 2, id: 'tavolo', name: 'Tavolo da due', text: 'Un cliente ordina due piatti: preparali uno dopo l\'altro (monete ×1.3)' },
  { lvl: 3, id: 'varianti', name: 'Varianti', text: '«Diavola senza basilico», «Margherita con burratina»: devi sapere cosa c\'è dentro (punti ×1.3)' },
  { lvl: 4, id: 'asporto', name: 'Asporto al telefono', text: 'La comanda si legge per pochi secondi e poi sparisce (punti ×1.5)' },
  { lvl: 5, id: 'controllo', name: 'Controllo qualità', text: 'Giuseppe ha preparato un piatto: trova l\'errore prima che esca' },
  { lvl: 6, id: 'sabato', name: 'Sabato sera', text: 'Turno lungo da 12 clienti con tutto il menu mischiato (monete ×1.5)' },
];
export const unlocked = (lvl: number, id: Unlock) => lvl >= (UNLOCKS.find((u) => u.id === id)?.lvl ?? 99);
export const unlocksAt = (lvl: number) => UNLOCKS.filter((u) => u.lvl === lvl);

/** forziere di ogni livello: a volte piccolo, a volte un jackpot */
export const levelChest = (lvl: number) => {
  const r = Math.random();
  return Math.round((r > 0.9 ? 300 : r > 0.6 ? 150 : 70 + Math.random() * 50) * (1 + lvl * 0.1));
};
