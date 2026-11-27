"""Typographie française : espace insécable avant : ; ? ! % (quand la source a une espace) et dans « ».
Usage : python scripts/fr-typo.py <fichier.md>
        python scripts/fr-typo.py <fichier.ts> --section-start "const fr:" --section-end "export const"
Dans un .md, l'en-tête YAML n'est corrigé que dans les valeurs, jamais dans les clés."""
import re
import sys

NBSP = ' '
SPACES = '   '


def fix(text: str) -> str:
    text = re.sub(f'[{SPACES}]+([;:?!%»])', NBSP + r'\1', text)
    return re.sub(f'«[{SPACES}]*', '«' + NBSP, text)


path = sys.argv[1]
src = open(path, encoding='utf8').read()
if '--section-start' in sys.argv:
    start = src.index(sys.argv[sys.argv.index('--section-start') + 1])
    end = src.index(sys.argv[sys.argv.index('--section-end') + 1], start)
    out = src[:start] + fix(src[start:end]) + src[end:]
else:
    head, sep, body = src.partition('\n---\n')
    head = re.sub(r'(?m)^(\s*(?:- )?\w+:)(.*)$', lambda m: m.group(1) + fix(m.group(2)), head)
    out = head + sep + fix(body)
open(path, 'w', encoding='utf8').write(out)
print('ok', path)
