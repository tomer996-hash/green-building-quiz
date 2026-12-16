// בדיקות לאתר עצמו (index.html): שאלות, טבלה 1, ניקוד רב-בחירה ותרגיל 3 הסעיפים.
// הרצה מתיקיית site:  node tests/site.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const engineSrc = scripts.find(s => s.trimStart().startsWith('// calc_engine.js'));
const uiSrc = scripts[scripts.indexOf(engineSrc) + 1];
const data = JSON.parse(html.match(/<script id="qdata" type="application\/json">([\s\S]*?)<\/script>/)[1]);

const names = ['CONFIG', 'TABLE1', 'ZONES', 'requiredR', 'GENERATORS', 'genExamComposite', 'checkCompositePart', 'mcqScore', 'mcqCorrect', 'validAnswer', 'isMulti', 'checkAnswer'];
const ctx = vm.createContext({ Math, console });
vm.runInContext(engineSrc + `\n;globalThis.__E={${names.join(',')}};`, ctx);
const E = ctx.__E;

let fail = 0, n = 0;
const ok = (name, cond, info = '') => { n++; if (!cond) { fail++; console.log('XX', name, info); } };

// ── מבנה ה-UI תקין תחבירית
try { new vm.Script(uiSrc); ok('ui script compiles', true); } catch (e) { ok('ui script compiles', false, e.message); }

// ── שאלות
const Q = data.questions;
ok('175 questions', Q.length === 175, Q.length);
ok('count field', data.count === Q.length);
ok('unique ids', new Set(Q.map(q => q.id)).size === Q.length);
for (const q of Q) {
  ok(`${q.id} answer valid`, E.validAnswer(q), JSON.stringify(q.answer));
  ok(`${q.id} has fields`, q.topic && q.source && q.question && q.explanation && Array.isArray(q.options));
  ok(`${q.id} 4-5 options`, q.options.length >= 4 && q.options.length <= 5);
}
const multi = Q.filter(q => Array.isArray(q.answer));
ok('12 multi-select questions', multi.length === 12, multi.length);
for (const q of multi) ok(`${q.id} 2-3 correct`, q.answer.length >= 2 && q.answer.length <= 3);
ok('multi covers every topic', new Set(multi.map(q => q.topic)).size === Object.keys(data.topics).length);
const topicCount = {}; Q.forEach(q => topicCount[q.topic] = (topicCount[q.topic] || 0) + 1);
ok('topics field matches', JSON.stringify(topicCount) === JSON.stringify(data.topics));

// validAnswer דוחה מערכים לא תקינים
const opt4 = ['a', 'b', 'c', 'd'];
ok('reject single-item array', !E.validAnswer({ options: opt4, answer: [1] }));
ok('reject duplicates', !E.validAnswer({ options: opt4, answer: [1, 1] }));
ok('reject out of range', !E.validAnswer({ options: opt4, answer: [0, 4] }));
ok('reject all correct', !E.validAnswer({ options: opt4, answer: [0, 1, 2, 3] }));
ok('accept [0,2]', E.validAnswer({ options: opt4, answer: [0, 2] }));

// ── ניקוד רב-בחירה
ok('single right', E.mcqScore(2, 2) === 1);
ok('single wrong', E.mcqScore(2, 1) === 0);
ok('aon exact', E.mcqScore([0, 2], [2, 0], 'all-or-nothing') === 1);
ok('aon missing one', E.mcqScore([0, 2, 3], [0, 2], 'all-or-nothing') === 0);
ok('aon extra wrong', E.mcqScore([0, 2], [0, 1, 2], 'all-or-nothing') === 0);
ok('partial 2/3', Math.abs(E.mcqScore([0, 2, 3], [0, 2], 'partial') - 2 / 3) < 1e-9);
ok('partial 2 right 1 wrong of 3', Math.abs(E.mcqScore([0, 2, 3], [0, 2, 1], 'partial') - 1 / 3) < 1e-9);
ok('partial floor 0', E.mcqScore([0, 2], [1, 3, 0], 'partial') === 0);
ok('partial empty', E.mcqScore([0, 2], [], 'partial') === 0);
ok('default is all-or-nothing', E.CONFIG.multiSelectScoring === 'all-or-nothing');
ok('mcqCorrect strict', !E.mcqCorrect([0, 2], [0]) && E.mcqCorrect([0, 2], [0, 2]));
ok('exam structure 9+2, 63/37', E.CONFIG.mockExam.single === 9 && E.CONFIG.mockExam.multi === 2 && E.CONFIG.mockExam.mcqPoints + E.CONFIG.mockExam.calcPoints === 100);
ok('mock exam timer 60 minutes (ש-009)', E.CONFIG.mockExam.minutes === 60);
ok('requirement method stays interpolate (ש-007)', E.CONFIG.requirementMethod === 'interpolate');

// ── טבלה 1 – בדיוק כמו בבוחן (גרסת 2019)
const OFFICIAL = {
  exteriorWall: [[300, 200, 150, 100], [[0.60, 0.70, 0.80, 0.90], [0.80, 0.90, 1.00, 1.00], [1.00, 1.10, 1.20, 1.20], [1.25, 1.50, 1.50, 1.50]]],
  separationWall: [[200, 100, 50], [[0.45, 0.55, 0.75, 0.60], [0.60, 0.80, 1.00, 1.00], [1.25, 1.25, 1.25, 1.50]]],
  topCeiling: [null, [[1.50, 1.50, 1.50, 1.50]]],
  ceilingUnderRoof: [null, [[1.25, 1.35, 1.35, 1.65]]],
  floorOverOpen: [[200, 100], [[0.60, 0.75, 1.05, 1.00], [1.25, 1.25, 1.25, 1.50]]],
  floorOverClosed: [[200, 100], [[0.45, 0.50, 0.80, 0.50], [1.00, 1.00, 1.00, 1.00]]],
};
const T19 = E.TABLE1['2019'];
ok('table1 rows', JSON.stringify(Object.keys(T19)) === JSON.stringify(Object.keys(OFFICIAL)));
for (const [k, [masses, rows]] of Object.entries(OFFICIAL)) {
  ok(`${k} masses`, JSON.stringify(T19[k].masses) === JSON.stringify(masses));
  rows.forEach((row, i) => E.ZONES.forEach((z, zi) => {
    const v = masses ? T19[k].values[z][i] : T19[k].values[z];
    ok(`${k}[${masses ? masses[i] : '-'}][${z}]`, v === row[zi], `${v} ≠ ${row[zi]}`);
  }));
}

// ── תרגיל 3 סעיפים
// הדוגמה הפתורה מהרצאה 4: בידוד חיצוני, אזור ב, בטון 20, פוליסטירן 3
const ex = E.genExamComposite({ zone: 'ב', position: 'external', tConc: 20, tIns: 3, ins: 'eps' });
const near = (a, b, t) => Math.abs(a - b) <= t;
ok('3 parts', ex.parts.length === 3 && ex.parts.map(p => p.key).join('') === 'אבג');
ok('א mass 535', near(ex.parts[0].answers.mass, 535, 1), ex.parts[0].answers.mass);
ok('ב R 1.29', near(ex.parts[1].answers.R, 1.29, 0.01));
ok('ב U 0.77', near(ex.parts[1].answers.U, 0.77, 0.01));
ok('ג req 0.70', near(ex.parts[2].answers.req, 0.70, 1e-9));
ok('ג pass', ex.parts[2].answers.pass === true);
ok('every part has steps & tolerance', ex.parts.every(p => p.steps.length >= 2 && Object.keys(p.tolerance).length));
// טעות בסעיף א לא מפילה את ב ו-ג
const a = E.checkCompositePart(ex, 0, { mass: '480' });
const b = E.checkCompositePart(ex, 1, { R: '1.29', U: '0.775' });
const c = E.checkCompositePart(ex, 2, { req: '0.7', pass: true });
ok('wrong א', a.frac === 0);
ok('ב independent', b.frac === 1);
ok('ג checked vs correct mass', c.frac === 1);
ok('half part', E.checkCompositePart(ex, 1, { R: '1.29', U: '2' }).frac === 0.5);
ok('empty part', E.checkCompositePart(ex, 2, {}).frac === 0);
// בידוד פנימי: מסה 295, ביון ליניארי באזור ב
const ex2 = E.genExamComposite({ zone: 'ב', position: 'internal', tConc: 20, tIns: 3, ins: 'eps' });
ok('internal mass 295', near(ex2.parts[0].answers.mass, 295, 1));
ok('internal req interpolated', near(ex2.parts[2].answers.req, E.requiredR('exteriorWall', 'ב', ex2.parts[0].answers.mass).value, 1e-12));
// 300 הרצות אקראיות: מספרים סופיים, ו-req תמיד מהמסה הנכונה
for (let i = 0; i < 300; i++) {
  const x = E.genExamComposite();
  const fin = Object.values(x.answers).every(v => typeof v === 'boolean' || isFinite(v));
  const reqOk = x.parts[2].answers.req === E.requiredR('exteriorWall', x.zone, x.parts[0].answers.mass).value;
  if (!fin || !reqOk) { ok('random composite ' + i, false, JSON.stringify(x.answers)); break; }
}
ok('in GENERATORS', E.GENERATORS.examComposite === E.genExamComposite);

console.log(fail ? `\n${fail} כשלונות מתוך ${n} בדיקות` : `\nכל ${n} הבדיקות עברו (${Q.length} שאלות, ${multi.length} רב-בחירה)`);
process.exit(fail ? 1 : 0);
