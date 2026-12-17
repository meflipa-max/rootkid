# Pizzamente — note per Claude

## Progetto
- App: gioco React + Vite per memorizzare le ricette della pizzeria; 3D con three.js / React Three Fiber v8 in `src/three/`.
- Comandi: `npm run dev`, `npm run build` (fa anche `tsc --noEmit`).
- Testi dell'interfaccia e commenti in italiano.
- Git: si lavora sempre su `main`, niente branch separati.

## PWA e accessibilità — 20 ottobre 2026

- Impostazioni nuove in `Settings`: `text` (1/2/3, applicata come `data-text` su `<html>`), `calm`, `setup`.
  Chi non ha ancora fatto la scelta vede il benvenuto (`components/Welcome.tsx`).
- **Le dimensioni dei caratteri in `styles.css` sono in `rem`**: quelle nuove vanno scritte in rem, se no
  non seguono la grandezza scelta. Minimo 13 px (0.8125rem).
- Service worker con `registerType: 'prompt'`: l'aggiornamento lo applica `src/lib/pwa.ts` quando nessuno
  lo trattiene; se si aggiunge una schermata dove un ricaricamento farebbe perdere qualcosa, usare
  `useHoldUpdate(true)` lì dentro.
- Da provare su un telefono vero: installazione su Android (pulsante) e iPhone (passi da Safari).

## Dispensa e sfida scritta — 21 ottobre 2026

- (Superato il 26 ottobre: vedi sotto.) Il bancone dipende dalla fase del piatto (`trayLevelFor`).
- Il riconoscimento del testo scritto è `matchIngredient` in `src/lib/pantry.ts`; i ripiani sono regole a
  parole chiave (`RULES`): un ingrediente nuovo che finisce in "Altro" va aggiunto lì.

## Modelli CC0 — stato al 19 ottobre 2026

Nella sessione cloud i siti degli asset erano bloccati, quindi la grafica 3D era tutta in codice.
In locale la rete è libera: personaggi e arredi ora vengono da pacchetti CC0. Fonti, licenze e
come rigenerare i file: **`public/models/CREDITS.md`**.

### Fatto

- **Pipeline** `tools/prepare-models.mjs`: alleggerisce i `.glb` (animazioni inutili via, texture
  incorporata, geometria quantizzata) e riduce l'HDRI. I pacchetti originali **non** stanno nel
  repo: si riscaricano a mano, le istruzioni sono in CREDITS.md. Serve `@gltf-transform/*`, già
  fra le devDependencies.
- **Personaggi** (`src/three/Person3D.tsx`): Kenney Mini Characters, 12 varianti riggate in
  `public/models/characters/`. Il modello si sceglie dall'aspetto del cliente (stesso aspetto ⇒
  sempre lo stesso modello). Le animazioni stanno solo in `character-male-a.glb` e si riusano su
  tutti, perché lo scheletro è identico. Le pose del gioco sono mappate sulle animazioni del
  pacchetto nella tabella `CLIP`. I modelli vengono riportati all'altezza `TALL` misurandoli a
  runtime. Cappello da cuoco, grembiule e corona VIP restano quelli disegnati a mano e si
  agganciano alle ossa `head` e `torso` con `createPortal`.
- **Ripiego**: la versione fatta a mano è ora `src/three/PersonMesh.tsx`. `Person3D` la mostra
  mentre i modelli caricano e ci resta per sempre se il caricamento fallisce (c'è un error
  boundary). Stesse props di prima, le chiamate nel resto del gioco non sono cambiate.
- **Luce** (`src/three/look.tsx`): `EnvLight` parte con il `RoomEnvironment` di prima e passa
  all'HDRI di Poly Haven appena arriva; se l'HDRI non si carica resta il ripiego. La mappa cotta
  è in cache per renderer (`WeakMap`), così i tre Canvas non la rifanno ogni volta.
- **Arredo** (`src/three/Kit.tsx` + `Pizzeria.tsx`): componente `Kit` che carica un modello, lo
  centra, lo appoggia a terra e lo porta all'altezza chiesta, con `spare` = l'oggetto disegnato a
  mano come ripiego. Usato per le sedie del dehors, le piante e il frigo.

### Da riprendere

1. **Guardare bene la resa** con il browser largo: nell'ultima sessione le schermate erano troppo
   piccole per giudicare. Da controllare in particolare il **frigo** (sembra un parallelepipedo
   bianco slavato) e la **pianta** (sembra un cactus: forse `pottedPlant` non è il pezzo giusto,
   nel Furniture Kit ci sono alternative). Se stonano, meglio tornare al ripiego fatto a mano:
   basta togliere il `Kit` e lasciare il contenuto di `spare`.
2. **Sedie del dehors**: verificare l'orientamento (`rotation={[0, s * Math.PI * 0.5, 0]}`), non è
   stato possibile vederle da vicino.
3. **Cappello e grembiule del cuoco**: le posizioni (`position={[0, 0.3, -0.02]}` sulla testa,
   `[0, -0.04, 0.17]` sul torso) sono a occhio, da rifinire guardando il cuoco grande nel
   Guardaroba (Home → Guardaroba).
4. **Umore dei clienti**: i modelli hanno la faccia dipinta, quindi `mood` non cambia più
   l'espressione — ora si legge solo dalla posa e dal fumetto. Se si vuole recuperare, si può
   scambiare la texture o mettere un'icona sopra la testa.
5. **Ingredienti**: *non* sostituiti, ed è una scelta. `buildIng` in `src/three/ingredients.ts` è
   sincrono e lo usano piatto, anteprime e layout; passare ai `.glb` vorrebbe dire renderlo
   asincrono e toccare il cuore del gioco. In più metà del menu è roba locale (pittule, Tronky,
   stracciatella…) che nei pacchetti non esiste. Se un giorno si vuole fare, serve una cache
   precaricata e sincrona, non `useGLTF`.
6. **Prova su telefono** (`?q=low`) e misura del peso: i personaggi sono ~120 kB l'uno.

### Attenzione

- Il server di sviluppo di Vite va riavviato dopo un `npm install`: la scheda del browser rimasta
  aperta dalla sessione prima mostra errori finti (“Invalid hook call”, due copie di React) finché
  non si apre una scheda nuova.

## Memoria onesta e ricette come al lavoro — 26 ottobre 2026

Piano e stato in **`PIANO.md`**. In breve:
- Ogni risposta ha un **voto** (`Grade` in `store.tsx`): 0 studio (ricetta visibile: non fa salire), 1 non lo sapevi
  (anche premere Aiuto), 2 difficile (correzioni o lento), 3 bene, 4 facile. Le **fasi** 0–5 (Nuovo, Riconosci,
  Ricorda, A memoria, Distingui, Oro) dicono cosa hai dimostrato; **FSRS** (`lib/fsrs.ts`) dice quanto è fresco e
  quando è da ripassare. Oltre la fase 2 si sale solo dopo l'attesa minima (`ripe`).
- Aiuto per ordine: `planFor` in `Game.tsx` (fase + freschezza + difficoltà automatica `ease`). Fase 1 = numero
  visibile e bancone piccolo, 2 = niente numero e bancone largo, ≥3 = dispensa.
- **Campanello onesto**: serve quando il numero torna, giusto o sbagliato. Le migliorie non devono mai dare risposte.
- Dati delle ricette: `ingredients` è in ordine di montaggio; `after` (pizze, uscita dal forno), `ordered` (panini),
  `draft` (bozza mia da far controllare), `popular`, `why`. Nuovi campi → `MENU_VERSION` e `migrateMenu`.
- Gli effetti collaterali non vanno dentro le funzioni passate a `setState`: in sviluppo React le chiama due volte.

## Ingredienti in Blender e ingredienti uniti — 26 ottobre 2026

- **Modelli Blender degli ingredienti**: `tools/ingredients.py` (Blender in codice, gira anche col modulo `bpy` da
  pip, Blender 5.2) → `tools/pack-ingredients.mjs` (meshopt) → `public/models/ingredients/ingredients.glb`.
  Nel gioco: `src/three/models.ts` lo carica all'avvio in una cache sincrona; `buildIng` usa il modello se c'è
  (`MODEL_KEYS` = quale nome usa quale modello, `ICON_ONLY` = solo icona, sulla pizza resta il disegno in codice),
  altrimenti il disegno di prima. Quando arriva il file le icone si rifanno (`onModels` in `thumbs.ts`).
- Regola per i disegni: ogni ingrediente **diverso dagli altri** e **come si vede al banco** (vaschetta d'acciaio
  per il fior di latte, burrata sulle foglie, salsiccia a ruota cruda, panzerotti di patate = crocchette…).
  Per controllare: fogli con tutte le icone (thumbOf) renderizzati con Playwright, vedi PIANO.md.
- **Ingredienti uniti** (Impostazioni → Ingredienti → tocca il nome): `mergeIngredient` in `store.tsx`, alias
  dell'utente in `save.aliases` applicati al caricamento, agli aggiornamenti del menu e alla lista delle pizze
  (`lib/aliases.ts`).
- **Piatti fuori menu** (`dish.off`): per giocare e contare usare `menu` dal contesto (`useApp().menu`), non
  `save.dishes`, che contiene anche i piatti spenti (servono solo a Impostazioni e alle unioni di ingredienti).
- **I miei banchi** (`settings.banchi`, manca = tutte le categorie): per *contare* (titolo, menu a memoria,
  statistiche, missioni, Prima del turno, Sabato sera) usare `mine` dal contesto; per *giocare* una categoria
  scelta usare `menu`. Missioni con `cats`/`minCats` escono solo se possibili coi banchi scelti.

## Costruzione e locale che cresce — 26 ottobre 2026

- Migliorie (`lib/build.ts`): `priceOf` = costo con l'offerta del giorno (`dealOf`, −30%, una al giorno, `save.dealUsed`);
  `goalOf` = prossimo acquisto (scelto con "Punta" → `save.goal`, se no il più economico). Comprando: `bought` in Home →
  `Diorama show={{id, n}}` fa volare la camera (`Fly`, punti in `SPOTS`/`GROWTH_SPOTS`) e fa esultare cuoco e cliente.
- **Il locale cresce solo con la memoria** (`lib/growth.ts` → `three/Growth.tsx`): angoli dei banchi con grado 0–4 dai piatti
  in fase ≥ 3, parete dei piatti d'oro (fase 5). Non si comprano. `save.seenGrowth` = ultimo stato visto, per la festa.
- **Stelle del locale** (`lib/stars.ts`): servono migliorie *e* piatti a memoria dei miei banchi. Effetti nel turno
  (`tipChance`, `tipExtra`, `vipChance`, `criticReward`): solo monete e comodità. Il critico (`Cust.critic`) da 3★.
- **Sorprese** (`lib/rare.ts` → `three/Rare.tsx`): pezzi rari in `save.rare` (fornitore a fine turno = `supplier()`,
  set trattoria in `upgrade()`), addobbi da `seasonOf()`, `renew()` = rinnovo (palette pareti `PALETTES` in Pizzeria,
  +10% monete per rinnovo). Le novità del locale (stelle, pezzi rari, banchi, oro) fanno festa in Home via `growthNews`.
- Le divise colorano i materiali di Giuseppe per nome (`berretto`, `maglietta`, `logo`, `cuciture`; Blender aggiunge `.001`).
- Nel browser di prova senza scheda video i fotogrammi sono lentissimi: per vedere la camera della festa allungare per
  un momento `HOLD` in `Diorama.tsx`.

## Pizzamente, menu nuovo e categorie spente — 17 dicembre 2026

- L'app si chiama **Pizzamente** (prima aveva il nome del vecchio locale); l'insegna nel gioco è generica: "PIZZERIA".
  Costanti `APP_NAME` e `SIGN` in `lib/data.ts`; il nome è anche in `index.html`, `vite.config.ts` e nei testi di `Share`/`Welcome`.
  La chiave di `localStorage` resta `pizzamaster-v1`: cambiarla azzererebbe i progressi.
- **Categorie accese**: `ACTIVE` in `lib/data.ts` (ora `classiche` e `speciali`). `CATEGORIES` contiene solo quelle accese ed è
  l'elenco da usare ovunque; `catOf` trova anche le spente. Piatto giocabile = `inMenu(d)` (non `off` e categoria accesa).
  I testi sui panini escono solo con `HAS_PANINI`.
- **Menu di settembre 2026** (`MENU_VERSION` 5): id nuovi `cl-…` e `sp-…`, così la memoria riparte da zero sulle ricette nuove.
  Le pizze di prima (`RETIRED`) vanno fuori menu nei salvataggi. Nomi senza marche: "pomodoro" = San Marzano DOP,
  "datterino giallo" = passata, "olive" = Leccino. Il panzerotto fritto ('O fritto) non c'è: la friggitoria è spenta.
- `AFTER_OVEN` (cosa va all'uscita) è una **bozza** da far controllare. Prosciutto e Calzone classico hanno gli stessi ingredienti:
  è giusto così, e "Quale piatto è?" non li chiede.
- Modi diversi di scrivere un ingrediente nella sfida scritta: `TYPED_ALIASES` (non tocca le ricette, a differenza di `ING_ALIASES`).
- Titoli (`lib/levels.ts`): soglie in proporzione ai piatti dei propri banchi, non più numeri fissi.
- 20 modelli Blender nuovi in coda a `tools/ingredients.py` (aggiungere sempre in coda a `BUILDERS`: il generatore di numeri casuali
  va in ordine). Su Windows: `"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --python tools/ingredients.py -- <file>.raw.glb`.

## Controllo da telefono — 17 dicembre 2026

- **Tasto Indietro del telefono**: `useBack(fn, on?)` in `lib/back.ts` chiude l'ultima cosa aperta invece di uscire dal gioco.
  Ogni schermata, foglio o finestra nuova deve usarlo.
- **Fogli**: `<SheetX>` (la X, in `components/ui.tsx`) come primo figlio di `.modal-in`, pulsanti finali in `.modal-btns`
  (restano attaccati in basso). A tutta pagina il corrispondente è `.over-foot` (fine turno, Immagina, Scrivi).
- `.card` è un flex in colonna: testo misto a `<b>` o icone va messo dentro uno `<span>`, se no si spezza su più righe.
- Nomi lunghi nelle tessere: `soft()` in `lib/emoji.ts` (va a capo per sillabe).
- Testo bianco su colore: usare `--terra`, `--sage-b`, `--sky-b`, `--plum-b`, non le versioni chiare.
- **`styles.css`, in fondo**: i blocchi per tastiera aperta, 350 px, 420 px e schermi bassi (760 px) devono restare dopo le regole normali.
- Fumetti nella scena: la distanza fra i clienti (`Spread` in `Stage3D.tsx`, `MAX_GAP`) e la larghezza di `.stage.is3d .bubble` nel CSS
  usano la stessa formula: cambiarle insieme.
- Durante il turno: pausa da sola se si esce dall'app; con la tastiera aperta la scena si chiude (`.game.typing`).
- Misure provate nel browser: 320×568, 360×640, 390×844, 412×915, coi tre caratteri. Manca la prova su un telefono vero.
