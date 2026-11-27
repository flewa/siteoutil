/**
 * Vérifie qu'un fichier correspond à un attribut `accept` (« .heic,image/png,image/* »).
 * On teste l'extension en plus du type MIME : certains navigateurs laissent le type vide (HEIC sous Windows).
 */
export function matchesAccept(file: { name: string; type: string }, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}
