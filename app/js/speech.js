// Wymowa przez głosy systemowe: działa bez sieci i bez kluczy.
const synth = globalThis.speechSynthesis;
let voices = [];
const refresh = () => { voices = synth?.getVoices() ?? []; };
refresh();
synth?.addEventListener?.('voiceschanged', refresh);

const lang = (v) => v.lang.replace('_', '-');

function pickVoice(accent) {
  const exact = voices.filter((v) => lang(v) === accent);
  const pool = exact.length ? exact : voices.filter((v) => lang(v).startsWith('en'));
  return pool.find((v) => /natural|premium|enhanced|google/i.test(v.name)) ?? pool[0];
}

/** Zwraca false, gdy urządzenie nie ma angielskiego głosu. */
export function speak(text, accent, slow = false) {
  if (!synth) return false;
  if (!voices.length) refresh();
  const voice = pickVoice(accent);
  if (voices.length && !voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice ? lang(voice) : accent;
  if (voice) u.voice = voice;
  u.rate = slow ? 0.55 : 0.95;
  synth.cancel();
  synth.speak(u);
  return true;
}
