/**
 * localStorage sans risque : en navigation privée, avec les cookies bloqués ou un quota plein,
 * l'accès lève une exception. L'outil doit alors marcher quand même, simplement sans mémoire.
 */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Écrit `value`, ou efface la clé si `value` vaut null. Échec silencieux. */
export function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible */
  }
}
