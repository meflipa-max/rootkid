import { useEffect, useRef } from 'react';

/**
 * Il tasto (o il gesto) Indietro del telefono chiude quello che è aperto sopra — un foglio, il turno, una scheda —
 * invece di uscire dal gioco. Finché c'è qualcosa da chiudere teniamo un solo passo in più nella cronologia.
 */
const stack: { current: () => void }[] = [];
let guarded = false;
/** stiamo togliendo noi il passo in più: quel popstate non è dell'utente */
let removing = false;
let timer: ReturnType<typeof setTimeout> | undefined;

const sync = () => {
  clearTimeout(timer);
  // un attimo dopo: passando da una schermata all'altra la prima si chiude e la seconda si apre nello stesso momento
  timer = setTimeout(() => {
    if (removing) return;
    if (stack.length && !guarded) {
      history.pushState({ guard: true }, '');
      guarded = true;
    } else if (!stack.length && guarded) {
      removing = true;
      guarded = false;
      history.back();
    }
  }, 30);
};

if (typeof window !== 'undefined') {
  guarded = !!(history.state as { guard?: boolean } | null)?.guard;
  window.addEventListener('popstate', () => {
    if (removing) removing = false;
    else {
      guarded = false;
      stack[stack.length - 1]?.current();
    }
    sync();
  });
  if (guarded) sync();
}

/** finché `on` è vero, Indietro chiama `fn` (vince l'ultimo aperto) */
export function useBack(fn: () => void, on = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    stack.push(ref);
    sync();
    return () => {
      stack.splice(stack.lastIndexOf(ref), 1);
      sync();
    };
  }, [on]);
}
