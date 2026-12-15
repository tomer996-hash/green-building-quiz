// בדיקות מול הדוגמאות הפתורות בהרצאה 4. הרצה: node calc_engine.test.mjs
import * as E from './calc_engine.js';
let fail = 0;
const eq = (name, got, want, tol = 0.006) => {
  const ok = typeof want === 'boolean' ? got === want : Math.abs(got - want) <= tol;
  if (!ok) fail++;
  console.log(`${ok ? 'OK ' : 'XX '} ${name}: ${typeof got === 'number' ? E.round(got, 3) : got} (מצופה ${want})`);
};
const M = E.MATERIALS;

// דוגמה 1: קיר חוץ, בידוד חיצוני, אזור ב (שקפים 27–36)
let w = E.computeElement([{ ...M.plaster, t: 2 }, { ...M.eps, t: 3 }, { ...M.concrete, t: 20 }, { ...M.plaster, t: 2 }]);
eq('ex1 mass', w.mass, 535, 1); eq('ex1 r', w.r, 1.12, 0.01); eq('ex1 R', w.R, 1.29, 0.01); eq('ex1 U', w.U, 0.77, 0.01);
let req = E.requiredR('exteriorWall', 'ב', w.mass); eq('ex1 req', req.value, 0.70);
eq('ex1 pct', E.compliance(w.r, req.value).pct, 60.7, 0.2);

// דוגמה 2: בידוד פנימי, אזור ב (שקף 39) – המרצה כתבה דרישה 0.90
w = E.computeElement([{ ...M.plaster, t: 2 }, { ...M.concrete, t: 20 }, { ...M.eps, t: 3 }, { ...M.plaster, t: 2 }]);
eq('ex2 mass', w.mass, 295, 1);
eq('ex2 req (step)', E.requiredR('exteriorWall', 'ב', w.mass, { method: 'step' }).value, 0.90);
eq('ex2 pct (step)', E.compliance(w.r, 0.90).pct, 25.0, 0.2);
console.log('   ביון ליניארי היה נותן:', E.round(E.requiredR('exteriorWall', 'ב', w.mass, { method: 'interpolate' }).value, 3));

// דוגמה 3: תקרה עליונה, אזור ג (שקף 41). מסודר מלמעלה (חוץ) למטה (פנים)
w = E.computeElement([{ ...M.bitumen, t: 1 }, { ...M.tekel, t: 3 }, { ...M.xps, t: 5 }, { ...M.concrete, t: 20 }, { ...M.plaster, t: 2 }], { elementKind: 'ceiling' });
eq('ex3 mass', w.mass, 552, 1); eq('ex3 r', w.r, 1.83, 0.01); eq('ex3 R', w.R, 2.00, 0.01); eq('ex3 U', w.U, 0.50, 0.01);
eq('ex3 pct', E.compliance(w.r, E.requiredR('topCeiling', 'ג', w.mass).value).pct, 21.9, 0.3);

// דוגמה 4: רצפה מעל חלל סגור לא מחומם, אזור ג (שקף 42). מסודר מלמטה (צד לא מחומם) למעלה
w = E.computeElement([{ ...M.plaster, t: 2 }, { ...M.concrete, t: 20 }, { ...M.f30, t: 3 }, { ...M.sand, t: 5 }, { ...M.tit, t: 2 }, { ...M.ceramic, t: 1 }], { elementKind: 'floor' });
eq('ex4 mass', w.mass, 447, 1); eq('ex4 r', w.r, 1.07, 0.01); eq('ex4 R', w.R, 1.24, 0.01);
req = E.requiredR('floorOverClosed', 'ג', w.mass, { version: '2019' }); eq('ex4 req 2019', req.value, 0.80);
eq('ex4 pct', E.compliance(w.r, req.value).pct, 33.9, 0.5);
console.log('   לפי גיליון התיקון 2021 הדרישה הייתה:', E.requiredR('floorOverClosed', 'ג', w.mass, { version: '2021' }).value);

// שאר הפונקציות
eq('Np 10m2', E.designPersons(10), 2, 0); eq('Np 8m2', E.designPersons(8), 2, 0); eq('Np 7.9', E.designPersons(7.9), 1, 0);
const d = E.dewPoint({ zone: 'ב', areaM2: 10, heightM: 2.6 }); console.log('   dew ב 10m²:', E.round(d.pi, 0), 'Pa', E.round(d.td, 2), '°C');
eq('SP zone ג', E.passiveSP({ zone: 'ג', Sh: 500, Sc: 600, S: 1000 }).sp, 54);
eq('SP pts', E.passiveSP({ zone: 'ג', Sh: 500, Sc: 600, S: 1000 }).points, 2, 0);
eq('stars 76', E.starRating(76).stars, 3, 0); eq('stars reno 68', E.starRating(68, 'reno').stars, 4, 0);
eq('Tsurf', E.surfaceTemp({ Tout: 30, I: 800, alpha: 0.5, h0: E.h0FromWind(2) }), 30 + 400 / 7.4, 0.001);
eq('min t', E.minInsulationThickness(0.5, 1.0, 0.04), 2.0, 1e-9);
eq('dark wall ד', E.darkColorRequirement('exteriorWall', 'ד', 0.9), 1.4, 1e-9);
eq('bridge', E.bridgeCheck({ bridgeWidthsCm: [30, 30], bridgeHeightM: 2.8, wallLengthM: 5, wallHeightM: 2.8 }).pass, true);
eq('C concrete', E.volumetricHeatCapacity(2400, 0.85), 2040, 0.001);
eq('emb', E.embodiedPerM2([{ key: 'concrete', t: 20 }]).mj, 480 * 1.11, 0.001);

// מחוללים לא קורסים ומחזירים מספרים סופיים
for (const [k, g] of Object.entries(E.GENERATORS)) for (let i = 0; i < 200; i++) {
  const ex = g(); for (const [a, v] of Object.entries(ex.answers)) if (typeof v === 'number' && !isFinite(v)) { fail++; console.log('XX', k, a, v); }
}
console.log('מחוללים: 200 הרצות לכל סוג – תקין');
console.log('\nדוגמת תרגיל:\n', E.genWallExercise({ zone: 'ב', position: 'internal', tConc: 20, tIns: 3, ins: 'eps' }).steps.join('\n'));
console.log(fail ? `\n${fail} כשלונות` : '\nכל הבדיקות עברו');
process.exit(fail ? 1 : 0);
