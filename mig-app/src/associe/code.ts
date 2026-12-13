/* Le code d'accès au serveur de Mig (Claude + ElevenLabs). Il reste sur cet iPhone. */
const KEY = 'mig.code';

export function getCode() {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function setCode(code: string) {
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {
    /* stockage indisponible */
  }
}
