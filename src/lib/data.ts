import type { Category, Dish } from './types';

/** il nome dell'app e quello, generico, scritto sull'insegna della pizzeria */
export const APP_NAME = 'Pizzamente';
export const SIGN = 'PIZZERIA';

const ALL_CATEGORIES: { id: Category; name: string; short: string; emoji: string; color: string }[] = [
  { id: 'hamburger', name: 'Hamburger', short: 'Hamburger', emoji: '🍔', color: '#c65a3c' },
  { id: 'insalatone', name: 'Insalatone', short: 'Insalatona', emoji: '🥗', color: '#6f9a6a' },
  { id: 'focacce', name: 'Focacce', short: 'Focaccia', emoji: '🥪', color: '#e3a83a' },
  { id: 'classiche', name: 'Pizze classiche', short: 'Pizza', emoji: '🍕', color: '#b8432f' },
  { id: 'speciali', name: 'Pizze speciali', short: 'Pizza speciale', emoji: '⭐', color: '#4f7f6a' },
  { id: 'dolci', name: 'Pizze dolci', short: 'Pizza dolce', emoji: '🍫', color: '#8a6aa0' },
  { id: 'fritti', name: 'Friggitoria', short: 'Fritti', emoji: '🍟', color: '#5b8db8' },
];

/**
 * Le categorie accese. Le altre sono spente per ora: ricette e statistiche restano salvate ma non si vedono
 * da nessuna parte. Per riaccenderne una basta aggiungerla qui.
 */
const ACTIVE: Category[] = ['classiche', 'speciali'];
export const isActive = (c: Category) => ACTIVE.includes(c);
/** quelle da mostrare e contare: il resto dell'app usa solo questa lista */
export const CATEGORIES = ALL_CATEGORIES.filter((c) => isActive(c.id));
export const HAS_PANINI = isActive('hamburger') || isActive('focacce');
/** un piatto che si gioca: in menu e di una categoria accesa */
export const inMenu = (x: Dish) => !x.off && isActive(x.category);

export const catOf = (id: Category) => ALL_CATEGORIES.find((c) => c.id === id)!;

const d = (
  id: string,
  name: string,
  category: Category,
  ingredients: string[],
  verify = false,
): Dish => ({ id, name, category, ingredients, ...(verify ? { verify } : {}) });

export const MENU_VERSION = 5;

/** nomi doppi dello stesso ingrediente -> nome unico (si applica anche ai salvataggi) */
export const ING_ALIASES: Record<string, string> = {
  'nutella nera': 'nutella',
  'insalata iceberg': 'insalata',
  'crocchette di patate': 'crocchette',
  'patatine fritte': 'patatine',
  'olive leccine': 'olive',
  'olive leccino': 'olive',
  'mortadella igp': 'mortadella',
  'frigitelli piccanti fritti': 'frigitelli',
};

/** altri modi di scrivere un ingrediente, accettati solo nella sfida scritta (le ricette non cambiano) */
export const TYPED_ALIASES: Record<string, string> = {
  olio: 'olio EVO',
  "olio d'oliva": 'olio EVO',
  'olio extravergine': 'olio EVO',
  "olio all'aglio": "olio EVO all'aglio",
  'san marzano': 'pomodoro',
  'pomodoro san marzano': 'pomodoro',
  'pomodoro giallo': 'datterino giallo',
  datterini: 'datterini rossi',
  'datterino rosso': 'datterini rossi',
  pomodorini: 'datterini rossi',
  acciughe: 'alici di Cetara',
  salamino: 'salame piccante',
  'salamino piccante': 'salame piccante',
  burrata: 'burratina',
  bufala: 'mozzarella di bufala',
  friarielli: 'cime di rapa',
  scamorza: 'scamorza affumicata',
  provola: 'provola affumicata',
  pepe: 'mix di pepi',
  pesto: 'pesto di basilico',
  'crema di parmigiana': 'cremoso di parmigiana',
  grana: 'chips di Grana Padano',
  'cialde di grana': 'chips di Grana Padano',
  'chips di grana': 'chips di Grana Padano',
  mozzarella: 'fior di latte',
  'cipolla rossa': 'cipolla rossa di Tropea',
  'cipolla di tropea': 'cipolla rossa di Tropea',
  'prosciutto crudo': 'crudo di Parma',
  'prosciutto di parma': 'crudo di Parma',
  'verdure alla griglia': 'verdure grigliate',
  'polvere di olive': 'polvere di olive nere',
};

/** vecchie ricette di default, per aggiornarle nei salvataggi solo se l'utente non le ha modificate */
export const OLD_DEFAULTS: Record<string, string[][]> = {
  bueno: [['nutella', 'nutella bianca', 'nocciola']],
  tronky: [['nutella', 'pistacchio', 'tronky']],
};

/**
 * BOZZA da far controllare: cosa si mette sulla pizza all'uscita dal forno.
 * Regola usata: crudi, formaggi freschi, erbe, olio e glasse, e i fritti preparati a parte.
 */
export const AFTER_OVEN = new Set([
  'basilico', 'olio evo', "olio evo all'aglio", 'crudo di parma', 'burratina', 'rucola', 'pesto di basilico',
  'cremoso di parmigiana', 'chips di grana padano', 'polvere di olive nere', 'mix di pepi',
]);

export const isPizza = (c: Category) => c === 'classiche' || c === 'speciali';
/** panini dove conta l'ordine: hamburger e focacce farcite (non quelle "condimenti a scelta") */
const orderedByDefault = (x: Dish) => (x.category === 'hamburger' || x.category === 'focacce') && x.ingredients.length >= 3;

/** aggiunge alla ricetta di default i dati "come al lavoro": ordine e uscita dal forno, segnati come bozza */
function asAtWork(x: Dish): Dish {
  if (isPizza(x.category)) {
    const after = x.ingredients.filter((i) => AFTER_OVEN.has(i.toLowerCase()));
    const before = x.ingredients.filter((i) => !AFTER_OVEN.has(i.toLowerCase()));
    return { ...x, ingredients: [...before, ...after], after, draft: true };
  }
  if (orderedByDefault(x)) return { ...x, ordered: true, draft: true };
  return x;
}

const MENU: Dish[] = [
  // Hamburger (panini buns, serviti con patatine fritte)
  d('esplosivo', 'Esplosivo', 'hamburger', ['valeriana', 'pulled pork', 'stracciatella', 'pomodori secchi', 'peperoncino']),
  d('senza-fine', 'Senza Fine', 'hamburger', ['insalata', 'pomodoro', 'hamburger di fassona', 'cheddar', 'bacon', 'maionese']),
  d('tenero', 'Tenero', 'hamburger', ['insalata', 'bocconcini di pollo', 'scamorza', 'bacon', 'salsa boscaiola']),
  d('esagerato', 'Esagerato', 'hamburger', ['valeriana', 'pomodoro', 'hamburger di fassona', 'cheddar', 'bacon', 'anelli di cipolla', 'salsa burger']),
  d('esagerato-pollo', 'Esagerato Pollo', 'hamburger', ['valeriana', 'pomodoro', 'cotoletta di pollo', 'cheddar', 'bacon', 'anelli di cipolla', 'salsa BBQ']),
  d('buono-cosi', 'Buono Così', 'hamburger', ['insalata', 'veggie burger', 'frigitelli', 'salsa guacamole']),
  // Insalatone (servite con pane pizza)
  d('rustica', 'Rustica', 'insalatone', ['insalata', 'pomodorini', 'tonno', 'olive']),
  d('chicken', 'Chicken', 'insalatone', ['insalata', 'valeriana', 'pomodori', 'pollo fritto', 'grana', 'salsa caesar']),
  d('delicata', 'Delicata', 'insalatone', ['insalata', 'pomodori', 'bresaola', 'mozzarella']),
  // Focacce (impasto di pizza)
  d('cotoletta-focaccia', 'Cotoletta', 'focacce', ['cotoletta', 'condimenti a scelta']),
  d('kebab', 'Kebab', 'focacce', ['kebab', 'condimenti a scelta']),
  d('hamburger-classico', 'Hamburger Classico', 'focacce', ['insalata', 'pomodori', 'hamburger', 'cheddar', 'maionese'], true),
  d('italiana', 'Italiana', 'focacce', ['fior di latte', 'crudo', 'pomodori', 'rucola', 'grana', 'olio']),
  d('sfiziosa', 'Sfiziosa', 'focacce', ['crema di funghi', 'porchetta di Ariccia', 'patate saltate', 'pomodori secchi', 'valeriana']),
  d('hot-dog', 'Hot Dog', 'focacce', ['insalata', 'würstel', 'cheddar', 'bacon', 'cipolla croccante', 'salsa hamburger']),
  // Menu di settembre 2026. I nomi sono quelli del menu senza marche e sigle (Fiorucci, Armatore, DOP…):
  // "pomodoro" è il San Marzano DOP, "datterino giallo" la passata, "olive" le Leccino.
  d('cl-margherita', 'Margherita', 'classiche', ['pomodoro', 'fior di latte', 'olio EVO', 'basilico']),
  d('cl-marinara', 'Marinara', 'classiche', ['pomodoro', 'origano', "olio EVO all'aglio"]),
  d('cl-napoli', 'Napoli', 'classiche', ['pomodoro', 'fior di latte', 'alici di Cetara', 'origano', 'basilico']),
  d('cl-prosciutto', 'Prosciutto', 'classiche', ['pomodoro', 'fior di latte', 'prosciutto cotto', 'basilico']),
  d('cl-prosciutto-funghi', 'Prosciutto e funghi', 'classiche', ['pomodoro', 'fior di latte', 'prosciutto cotto', 'funghi champignon', 'basilico']),
  d('cl-tonno-cipolla', 'Tonno e cipolla', 'classiche', ['pomodoro', 'fior di latte', 'tonno', 'cipolla rossa di Tropea']),
  d('cl-diavola', 'Diavola', 'classiche', ['pomodoro', 'fior di latte', 'salame piccante', 'basilico']),
  d('cl-quattro-stagioni', 'Quattro stagioni', 'classiche', ['pomodoro', 'fior di latte', 'funghi champignon', 'carciofi', 'olive', 'prosciutto cotto']),
  d('cl-parma', 'Parma', 'classiche', ['pomodoro', 'fior di latte', 'crudo di Parma']),
  d('cl-bufalina', 'Bufalina', 'classiche', ['pomodoro', 'datterini rossi', 'mozzarella di bufala', 'basilico', 'olio EVO']),
  d('cl-bonta-orto', "Bontà dell'orto", 'classiche', ['pomodoro', 'fior di latte', 'verdure grigliate', 'olio EVO']),
  d('cl-calzone', 'Calzone classico', 'classiche', ['pomodoro', 'fior di latte', 'prosciutto cotto', 'basilico']),
  // "Pizze d'autore" sul menu
  d('sp-margherita-gialla', 'Margherita gialla', 'speciali', ['datterino giallo', 'scamorza affumicata', 'datterini rossi', 'mix di pepi', 'pesto di basilico', 'olio EVO']),
  d('sp-parmigiana', 'Parmigiana', 'speciali', ['fior di latte', 'provola affumicata', 'cremoso di parmigiana', 'chips di Grana Padano', 'olio EVO', 'basilico']),
  d('sp-napoli-2', 'Napoli 2.0', 'speciali', ['datterino giallo', 'alici di Cetara', 'capperi', 'olive', 'origano', "olio EVO all'aglio"]),
  d('sp-burratina', 'Burratina', 'speciali', ['pomodoro', 'crudo di Parma', 'burratina', 'rucola', 'basilico', 'olio EVO']),
  d('sp-friarielli-salsiccia', 'Friarielli e salsiccia', 'speciali', ['scamorza affumicata', 'cime di rapa', 'salsiccia', 'olio EVO']),
  d('sp-nduja', "N'duja", 'speciali', ['pomodoro', "n'duja", 'cipolla rossa di Tropea', 'burratina', 'polvere di olive nere', 'olio EVO', 'basilico']),
  // Pizze dolci
  d('bacio', 'Pizza Bacio', 'dolci', ['nutella']),
  d('bueno', 'Pizza Bueno', 'dolci', ['nutella', 'nutella bianca', 'kinder bueno', 'granella di nocciola']),
  d('tronky', 'Pizza Tronky Green', 'dolci', ['nutella', 'crema di pistacchio', 'tronky', 'scaglie di cioccolato bianco']),
  d('calzone-maxi', 'Calzone maxi', 'dolci', ['nutella']),
  d('pasta-fritta', 'Pasta fritta', 'dolci', ['nutella']),
  // Friggitoria (porzioni)
  d('mista', 'Friggitoria mista (11 pz)', 'fritti', ['2 crocchette', '2 calzoncini', '3 pittule', '4 mini arancini']),
  d('friggitoria-max', 'Friggitoria Max', 'fritti', ['patatine', '3 crocchette', '3/4 pittule', '3/4 calzoncini', '4/5 mini arancini']),
  d('anelli', 'Anelli di cipolla', 'fritti', ['8 pezzi']),
  d('bocconcini', 'Bocconcini pollo', 'fritti', ['10 pezzi']),
  d('pittule', 'Pittule', 'fritti', ['11 pezzi']),
  d('panzerotti', 'Panzerotti', 'fritti', ['11 pezzi']),
];

/** ingredienti in ordine di montaggio: panini dal basso, pizze prima il forno poi l'uscita (bozza da controllare) */
export const DEFAULT_DISHES: Dish[] = MENU.map(asAtWork);

/** pizze del menu di prima (fino alla versione 4): nei salvataggi vanno fuori menu, con le loro statistiche */
export const RETIRED = new Set([
  'margherita', 'diavola', 'napoli', 'bufala', 'fume', 'tonno-cipolla', 'pata-wurstel', 'cotto-funghi', 'caprese', 'italiana',
  'quattro-stagioni', 'vegetariana', 'salsiccia-friarielli', 'quattro-formaggi', 'principessa', 'core-a-core', 'boscaiola',
  'bologna', 'alpina', 'panzerottina', 'selvatica', 'scoglio', 'autunno', 'paesana', 'romantica', 'romana', 'extra-regina',
  'estate', 're-ciccia', 'ciociara', 'travolgente', 'principino', 'core-roll', 'inaspettata',
].map((x) => `pz-${x}`));

/** tutti gli ingredienti delle pizze del menu: sono quelli che stanno sul banco */
export const PIZZA_INGREDIENTS: string[] = [...new Set(MENU.filter((x) => isPizza(x.category)).flatMap((x) => x.ingredients))];
