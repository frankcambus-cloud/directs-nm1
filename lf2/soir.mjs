// Dit "oui" tant qu'un match du jour attend son score : de 2 h 30 avant le coup d'envoi à 4 h après.
import { readFile } from 'node:fs/promises';
const now = process.env.NOW ? new Date(process.env.NOW) : new Date();
const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
const jour = `${p.year}-${p.month}-${p.day}`, min = +p.hour * 60 + +p.minute;
const { matchs } = JSON.parse(await readFile(new URL('../site/lf2/data.json', import.meta.url), 'utf8'));
console.log(matchs.some(m => { const [h, n] = m.h.split(':'), e = min - (+h * 60 + +n); return m.d == jour && !m.s && e > -150 && e < 240; }) ? 'oui' : 'non');
