const MAP: [RegExp, string][] = [
  [/funghi/, '🍄'],
  [/pulled|porchetta/, '🐖'],
  [/bacon|crudo/, '🥓'],
  [/bresaola/, '🥩'],
  [/pollo|cotoletta|bocconcini/, '🍗'],
  [/veggie/, '🥦'],
  [/frigitelli/, '🫑'],
  [/guacamole/, '🥑'],
  [/hamburger/, '🍔'],
  [/stracciatella|mozz|scamorza|provola|burrat|cheddar|grana/, '🧀'],
  [/valeriana|rucola|insalata|basilico|origano|cime di rapa/, '🥬'],
  [/pomodor|datterin/, '🍅'],
  [/peperoncino|n'duja|piccante/, '🌶️'],
  [/maionese/, '🥚'],
  [/cipolla/, '🧅'],
  [/salsa/, '🥫'],
  [/tonno|alici/, '🐟'],
  [/olive/, '🫒'],
  [/patatine|patate/, '🥔'],
  [/nutella|tronky/, '🍫'],
  [/nocciola/, '🌰'],
  [/pistacchio/, '🥜'],
  [/crocchett/, '🥔'],
  [/calzon/, '🥟'],
  [/pittul/, '🍩'],
  [/arancin/, '🍙'],
  [/pezzi/, '🔢'],
];

export function emojiFor(ing: string): string {
  const s = ing.toLowerCase();
  for (const [re, e] of MAP) if (re.test(s)) return e;
  return '🍽️';
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const V = 'aeiouàèéìòù';
const C = 'bcdfglmnpqrstvz';
/**
 * Punti di a capo morbidi nelle parole lunghe ("Prosciut-to", "Carcio-fini"): si vedono solo se la parola non ci sta.
 * Serve perché non tutti i telefoni sanno sillabare l'italiano, e senza si spezza una lettera a caso.
 */
export const soft = (s: string) =>
  s.replace(/[a-zàèéìòù]{8,}/gi, (w) =>
    w
      .replace(new RegExp(`([${C}])(?=\\1)`, 'gi'), '$1­')
      .replace(new RegExp(`([${V}][lmnr])(?=[bcdfgpqstvz][h${V}lr])`, 'gi'), '$1­')
      .replace(new RegExp(`([${V}])(?=(?:[bcdfgptv][lr]|[cg]h|gn|gl|s[cpt]|[${C}])[${V}])`, 'gi'), '$1­')
      // mai una lettera sola da un lato
      .replace(/^(.)­/, '$1')
      .replace(/­(.)$/, '$1'),
  );
