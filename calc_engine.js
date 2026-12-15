// calc_engine.js — מנוע חישוב ומחולל תרגילים לבוחן בבנייה ירוקה
// מבוסס על: ת״י 1045 חלק 1 (2019 + גיליון תיקון 1, 2021), שקפי הרצאות 4–7 (ד״ר רותם חייק)
// אפשר להריץ בדפדפן (ES module) ובנוד. אין תלויות חיצוניות.

// ───────────────────────── הגדרות שתלויות בתשובת המרצה ─────────────────────────
export const CONFIG = {
  // איזו גרסה של טבלה 1: '2019' = כמו בשקף 22 בהרצאה 4 ובדוגמאות הפתורות, '2021' = לפי גיליון תיקון 1
  table1Version: '2019',
  // דרישה למסה שבין שורות הטבלה: 'interpolate' = ביון ליניארי לפי הערה (ב) בתקן,
  // 'step' = השורה של המסה הנמוכה יותר (כך יצא בדוגמת הבידוד הפנימי בהרצאה 4: מסה 295 → 0.90)
  requirementMethod: 'interpolate',
  // התנגדות פנית (1/hin + 1/hout): 'lecture' = 0.17 לכל אלמנט מעטפת, כמו בכל הדוגמאות הפתורות;
  // 'tableB2' = לפי טבלה ב-2 כפי שסומנה בשקף 21 (קיר 0.17, רצפה 0.14, תקרה 0.21)
  surfaceMode: 'lecture',
};

export const ZONES = ['א', 'ב', 'ג', 'ד'];

// ───────────────────────── נתונים: טבלה 1 (בנייה רגילה) ─────────────────────────
// כל רשומה: masses (ק״ג למ״ר, בסדר יורד) ו-values לפי אזור.
const COMMON = {
  exteriorWall: { name: 'קיר חוץ', masses: [300, 200, 150, 100],
    values: { 'א': [0.60, 0.80, 1.00, 1.25], 'ב': [0.70, 0.90, 1.10, 1.50], 'ג': [0.80, 1.00, 1.20, 1.50], 'ד': [0.90, 1.00, 1.20, 1.50] } },
  separationWall: { name: 'קיר הפרדה', masses: [200, 100, 50],
    values: { 'א': [0.45, 0.60, 1.25], 'ב': [0.55, 0.80, 1.25], 'ג': [0.75, 1.00, 1.25], 'ד': [0.60, 1.00, 1.50] } },
  topCeiling: { name: 'תקרה עליונה', masses: null, values: { 'א': 1.50, 'ב': 1.50, 'ג': 1.50, 'ד': 1.50 } },
  ceilingUnderRoof: { name: 'תקרה מתחת לחללי גג', masses: null, values: { 'א': 1.25, 'ב': 1.35, 'ג': 1.35, 'ד': 1.65 } },
};

export const TABLE1 = {
  '2019': {
    ...COMMON,
    floorOverOpen: { name: 'רצפה מעל חללים פתוחים', masses: [200, 100],
      values: { 'א': [0.60, 1.25], 'ב': [0.75, 1.25], 'ג': [1.05, 1.25], 'ד': [1.00, 1.50] } },
    floorOverClosed: { name: 'רצפה מעל חללים סגורים שאינם מחוממים או מקוררים', masses: [200, 100],
      values: { 'א': [0.45, 1.00], 'ב': [0.50, 1.00], 'ג': [0.80, 1.00], 'ד': [0.50, 1.00] } },
  },
  '2021': {
    ...COMMON,
    separationCeiling: { name: 'תקרת הפרדה', masses: [200, 100],
      values: { 'א': [0.50, 0.65], 'ב': [0.60, 0.85], 'ג': [0.80, 1.05], 'ד': [0.80, 1.30] } },
    floorOverOpen: { name: 'רצפה מעל חללים פתוחים', masses: [200, 100],
      values: { 'א': [0.60, 1.25], 'ב': [0.75, 1.25], 'ג': [1.05, 1.40], 'ד': [1.00, 1.50] } },
    separationFloor: { name: 'רצפת הפרדה', masses: [200, 100],
      values: { 'א': [0.60, 0.80], 'ב': [0.75, 1.05], 'ג': [1.00, 1.30], 'ד': [0.70, 1.10] } },
  },
};
// כדי שתרגיל "רצפה מעל חלל סגור לא מחומם" יעבוד גם בגרסת 2021 (שם זה נקרא רצפת הפרדה)
TABLE1['2021'].floorOverClosed = { ...TABLE1['2021'].separationFloor, name: 'רצפת הפרדה (מעל חלל סגור לא מחומם)' };

// טבלה 3 – בנייה קלה (גיליון תיקון 2021). המפתח 'אג' משמש לאזורים א ו-ג.
export const TABLE3_LIGHT = {
  exteriorWall: { name: 'קיר חוץ', 'אג': 1.75, 'ב': 2.00, 'ד': 2.00 },
  separationWall: { name: 'קיר הפרדה לחללים סגורים לא מחוממים', 'אג': 1.25, 'ב': 1.50, 'ד': 1.75 },
  topCeiling: { name: 'תקרה עליונה ותקרה מתחת לחללי גג', 'אג': 2.00, 'ב': 2.50, 'ד': 3.00 },
  separationCeiling: { name: 'תקרת הפרדה', 'אג': 1.30, 'ב': 1.55, 'ד': 1.70 },
  separationFloor: { name: 'רצפת הפרדה', 'אג': 1.20, 'ב': 1.45, 'ד': 1.80 },
  floorOverOpen: { name: 'רצפה מעל חללים פתוחים', 'אג': 1.25, 'ב': 1.50, 'ד': 2.00 },
  groundFloor: { name: 'רצפה צמודה לקרקע', 'אג': 0.50, 'ב': 0.50, 'ד': 0.50 },
};
export function lightRequirement(element, zone) {
  const row = TABLE3_LIGHT[element];
  return row[zone === 'א' || zone === 'ג' ? 'אג' : zone];
}

// טבלה ב-2 בת״י 1045 חלק 0 (כפי שמופיעה בשקף 21 בהרצאה 4)
export const SURFACE_B2 = {
  wall: { rsi: 0.13, rse: 0.04, envelope: 0.17, separation: 0.26 },
  floor: { rsi: 0.10, rse: 0.04, envelope: 0.14, separation: 0.20 },
  ceiling: { rsi: 0.17, rse: 0.04, envelope: 0.21, separation: 0.34 },
};

// טבלה 5 (גישה חישובית) וטבלה 6 (גישה תפקודית)
export const TABLE5 = { 'א': { te: 11.6, tcr: 18.6 }, 'ב': { te: 7.8, tcr: 17.9 }, 'ג': { te: 5.8, tcr: 17.6 }, 'ד': { te: 8.2, tcr: 18.0 } };
export const TABLE6 = { 'א': { te: 11.6, phi: 0.72 }, 'ב': { te: 7.8, phi: 0.81 }, 'ג': { te: 5.8, phi: 0.75 }, 'ד': { te: 8.2, phi: 0.84 } };

// טבלה 2 – רוחב מרבי של גשר תרמי (ס״מ). a ו-e כמו בציור 2 בתקן. null = אסורים גשרים תרמיים
export const TABLE2_BRIDGE = {
  10: { 2: { A_D1: 8, B_C_D2: null }, 3: { A_D1: 9, B_C_D2: null }, 4: { A_D1: 11, B_C_D2: null }, 5: { A_D1: 15, B_C_D2: 5 } },
  13: { 2: { A_D1: 10, B_C_D2: null }, 3: { A_D1: 11, B_C_D2: null }, 4: { A_D1: 13, B_C_D2: 5 }, 5: { A_D1: 17, B_C_D2: 7 } },
};

// חומרים כפי שהופיעו בדוגמאות הפתורות בהרצאה 4 (λ ב-W/mK, ρ ב-kg/m³)
export const MATERIALS = {
  plaster: { name: 'טיח', lambda: 0.87, rho: 1800 },
  concrete: { name: 'בטון', lambda: 2.1, rho: 2400 },
  eps: { name: 'פוליסטירן מוקצף', lambda: 0.0305, rho: 30, insulation: true },
  xps: { name: 'רנדופאן XPS', lambda: 0.03, rho: 30, insulation: true },
  f30: { name: 'קלקר F30', lambda: 0.0336, rho: 30, insulation: true },
  bitumen: { name: 'יריעת איטום ביטומנית', lambda: 0.7, rho: 2100 },
  tekel: { name: 'בטקל', lambda: 1.0, rho: 1600 },
  ceramic: { name: 'קרמיקה', lambda: 1.0, rho: 2000 },
  tit: { name: 'טיט', lambda: 1.4, rho: 2400 },
  sand: { name: 'חול', lambda: 1.4, rho: 2400 },
  aac: { name: 'בלוק איטונג (בטון תאי)', lambda: 0.16, rho: 500 },
};

// אנרגיה ופחמן אגורים (הרצאה 5, שקף 20, מקור: ICE)
export const EMBODIED = {
  concrete: { name: 'בטון (1:1.5:3)', mj: 1.11, co2: 0.159, rho: 2400 },
  concreteBlock: { name: 'בלוק בטון (צפיפות בינונית)', mj: 0.67, co2: 0.074, rho: 1450 },
  aac: { name: 'בלוק בטון תאי (איטונג)', mj: 3.5, co2: 0.3, rho: 750 },
  mortar: { name: 'טיח צמנטי (1:3)', mj: 1.4, co2: 0.213, rho: 1800 },
  steelNew: { name: 'פלדה חדשה', mj: 35.3, co2: 2.75, rho: 7800 },
  steelRecycled: { name: 'פלדה ממוחזרת', mj: 9.5, co2: 0.43, rho: 7800 },
  eps: { name: 'פוליסטירן', mj: 45, co2: 1.86, rho: 30 },
  glassWool: { name: 'צמר זכוכית', mj: 28, co2: 1.35, rho: 25 },
};

// ───────────────────────── פונקציות חישוב ─────────────────────────
export const round = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n;

// r של שכבה: עובי במטרים / λ
export const layerR = (thicknessCm, lambda) => (thicknessCm / 100) / lambda;
// מסה ליחידת שטח של שכבה: ρ × עובי (ק״ג/מ״ר)
export const layerMass = (thicknessCm, rho) => rho * (thicknessCm / 100);

/**
 * חישוב אלמנט רב-שכבתי.
 * layers: מסודרות מהצד החיצוני (או הצד הלא-מחומם) לצד הפנימי.
 * כל שכבה: { name, t (ס״מ), lambda, rho, insulation? }
 * כלל המסה (ת״י 1045 סעיף 8.2 בחלק 0, שקף 23): שכבות שמחוץ לשכבת הבידוד נספרות ב-50%.
 */
export function computeElement(layers, { elementKind = 'wall' } = {}) {
  const insIdx = layers.findIndex(l => l.insulation);
  const rows = layers.map((l, i) => {
    const r = layerR(l.t, l.lambda);
    const fullMass = layerMass(l.t, l.rho);
    const outside = insIdx >= 0 && i < insIdx;
    const mass = outside ? fullMass * 0.5 : fullMass;
    return { ...l, r, fullMass, mass, halved: outside };
  });
  const r = rows.reduce((s, x) => s + x.r, 0);
  const mass = rows.reduce((s, x) => s + x.mass, 0);
  const rs = surfaceResistance(elementKind);
  const R = r + rs;
  return { rows, r, mass, rs, R, U: 1 / R };
}

export function surfaceResistance(elementKind = 'wall', separation = false) {
  if (CONFIG.surfaceMode === 'lecture' && !separation) return 0.17;
  const row = SURFACE_B2[elementKind] || SURFACE_B2.wall;
  return separation ? row.separation : row.envelope;
}

/** הדרישה המזערית מטבלה 1 לפי אלמנט, אזור ומסה */
export function requiredR(element, zone, mass, { method = CONFIG.requirementMethod, version = CONFIG.table1Version } = {}) {
  const row = TABLE1[version][element];
  if (!row) throw new Error('אלמנט לא קיים בטבלה: ' + element);
  if (!row.masses) return { value: row.values[zone], note: 'הדרישה לא תלויה במסה' };
  const ms = row.masses, vs = row.values[zone];
  if (mass >= ms[0]) return { value: vs[0], note: `מסה ≥ ${ms[0]} → ${vs[0]}` };
  const last = ms.length - 1;
  if (mass <= ms[last]) return { value: vs[last], note: `מסה ≤ ${ms[last]} → ${vs[last]}` };
  for (let i = 0; i < last; i++) {
    const hi = ms[i], lo = ms[i + 1];
    if (mass <= hi && mass >= lo) {
      if (mass === hi) return { value: vs[i], note: `מסה = ${hi} → ${vs[i]}` };
      if (mass === lo) return { value: vs[i + 1], note: `מסה = ${lo} → ${vs[i + 1]}` };
      if (method === 'step') return { value: vs[i + 1], note: `מסה בין ${lo} ל-${hi}: לוקחים את השורה של ${lo} → ${vs[i + 1]}` };
      const v = vs[i + 1] + (mass - lo) * (vs[i] - vs[i + 1]) / (hi - lo);
      return { value: v, note: `ביון ליניארי: ${vs[i + 1]} + (${round(mass, 1)} − ${lo}) × (${vs[i]} − ${vs[i + 1]}) / (${hi} − ${lo}) = ${round(v, 3)}` };
    }
  }
}

/** תוספת לגוון כהה (α ≥ 0.6), סעיף 7.2.9 */
export function darkColorRequirement(element, zone, baseReq) {
  if (element === 'topCeiling') return 2.0;
  if (element === 'exteriorWall') return baseReq + (zone === 'ד' ? 0.5 : 0.3);
  return baseReq;
}

/** בדיקת עמידה ואחוז חריגה מעל הדרישה (כמו בשקפים: +60.7%) */
export function compliance(r, req) {
  const pct = (r / req - 1) * 100;
  return { pass: r >= req, pct };
}

/** עובי בידוד מזערי (ס״מ) כדי לעמוד בדרישה, כשכל שאר השכבות ידועות */
export function minInsulationThickness(rOtherLayers, req, lambdaIns) {
  const need = Math.max(0, req - rOtherLayers);
  return need * lambdaIns * 100;
}

/** גשרים תרמיים בקיר חוץ – סעיף 7.2.2 (חדרים שאינם חדרי שינה וממ״ד) */
export function bridgeCheck({ bridgeWidthsCm, bridgeHeightM, wallLengthM, wallHeightM, isBedroom = false }) {
  if (isBedroom) return { pass: false, reason: 'בחדר שינה ובממ״ד חובה לטפל בכל גשר תרמי (סעיף 10)' };
  const maxW = Math.max(...bridgeWidthsCm);
  const area = bridgeWidthsCm.reduce((s, w) => s + (w / 100) * bridgeHeightM, 0);
  const wallArea = wallLengthM * wallHeightM;
  const share = area / wallArea * 100;
  const pass = maxW <= 35 && share <= 15;
  return { pass, maxW, area, wallArea, share };
}

/** מספר האנשים בחדר Np – טבלה 7 בגיליון התיקון */
export function designPersons(areaM2) {
  if (areaM2 < 8) return 1;
  if (areaM2 < 12) return 2;
  if (areaM2 < 16) return 3;
  return 4;
}

/** לחץ אדים חלקי בחדר ונקודת טל – גישה תפקודית (סעיף 10.3) */
export function dewPoint({ zone, areaM2, heightM, thetaI = 20 }) {
  const { te, phi } = TABLE6[zone];
  const V = areaM2 * heightM;
  const Np = designPersons(areaM2);
  const pSatOut = 610.5 * Math.exp(17.269 * te / (te + 237.3));
  const pi = phi * pSatOut + (Np * 23.1 * (thetaI + 273)) / (0.5 * V);
  const L = Math.log(pi / 610.5);
  const td = pi >= 610.5 ? 237.3 * L / (17.269 - L) : 265.5 * L / (21.875 - L);
  return { te, phi, V, Np, pSatOut, pi, td };
}

/** 5281 מאפיין 1.1.1 – אחוז השטחים המושפעים ממערכות פסיביות */
export function passiveSP({ zone, Sh, Sc, S, noPassiveHeating = false }) {
  let sp, formula;
  if (zone === 'ד' || noPassiveHeating) { sp = Sc / S * 100; formula = 'SP = Sc/S × 100'; }
  else if (zone === 'ג') { sp = (Sh * 0.6 + Sc * 0.4) / S * 100; formula = 'SP = (0.6·Sh + 0.4·Sc)/S × 100'; }
  else { sp = (Sh * 0.5 + Sc * 0.5) / S * 100; formula = 'SP = (0.5·Sh + 0.5·Sc)/S × 100'; }
  const points = sp >= 80 ? 4 : sp >= 60 ? 3 : sp >= 40 ? 2 : sp >= 20 ? 1 : 0;
  return { sp, formula, points };
}

/** טמפרטורת פני שטח (הרצאה 4 שקף 12): Tsurf = Tout + I·α/h0, ו-h0 = 3.8 + 1.8V (הרצאה 6 שקף 13) */
export const h0FromWind = V => 3.8 + 1.8 * V;
export const surfaceTemp = ({ Tout, I, alpha, h0 }) => Tout + I * alpha / h0;

/** קיבול חום נפחי C = ρ·cp */
export const volumetricHeatCapacity = (rho, cp) => rho * cp;

/** אנרגיה ופחמן אגורים למ״ר קיר */
export function embodiedPerM2(layers) { // layers: [{key, t (ס״מ)}]
  return layers.reduce((acc, { key, t }) => {
    const m = EMBODIED[key];
    const kg = m.rho * t / 100;
    acc.kg += kg; acc.mj += kg * m.mj; acc.co2 += kg * m.co2;
    acc.rows.push({ name: m.name, kg, mj: kg * m.mj, co2: kg * m.co2 });
    return acc;
  }, { kg: 0, mj: 0, co2: 0, rows: [] });
}

/** דירוג כוכבים לפי ת״י 5281 */
export function starRating(score, type = 'new') {
  const th = type === 'new' ? [55, 65, 75, 83, 90] : [40, 50, 60, 68, 75];
  let stars = 0; th.forEach((t, i) => { if (score >= t) stars = i + 1; });
  return { stars, thresholds: th };
}

// ───────────────────────── מחולל תרגילים ─────────────────────────
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/** בונה תרגיל קיר חוץ מבטון עם בידוד חיצוני או פנימי (כמו הדוגמאות בהרצאה 4) */
export function genWallExercise(seedOpts = {}) {
  const zone = seedOpts.zone || rnd(ZONES);
  const ext = seedOpts.position ? seedOpts.position === 'external' : Math.random() < 0.5;
  const tConc = seedOpts.tConc || rnd([15, 18, 20, 25]);
  const tIns = seedOpts.tIns || rnd([2, 3, 4, 5, 6]);
  const ins = seedOpts.ins || rnd(['eps', 'xps']);
  const P = MATERIALS.plaster, C = MATERIALS.concrete, I = MATERIALS[ins];
  const layers = ext
    ? [{ ...P, t: 2 }, { ...I, t: tIns }, { ...C, t: tConc }, { ...P, t: 2 }]
    : [{ ...P, t: 2 }, { ...C, t: tConc }, { ...I, t: tIns }, { ...P, t: 2 }];
  const res = computeElement(layers, { elementKind: 'wall' });
  const req = requiredR('exteriorWall', zone, res.mass);
  const comp = compliance(res.r, req.value);
  const steps = [
    'לכל שכבה: r = d/λ (העובי במטרים), ומסה = ρ × d',
    ...res.rows.map(x => `${x.name}: r = ${x.t / 100}/${x.lambda} = ${round(x.r)} | מסה = ${x.rho}×${x.t / 100} = ${round(x.fullMass, 1)}${x.halved ? ` × 0.5 = ${round(x.mass, 1)} (מחוץ לבידוד)` : ''}`),
    `Σr = ${round(res.r, 2)}  |  מסה ליחידת שטח = ${round(res.mass, 0)} ק״ג/מ״ר`,
    `דרישה מטבלה 1 (קיר חוץ, אזור ${zone}): ${req.note}`,
    `${comp.pass ? 'עומד' : 'לא עומד'} בדרישה: ${round(res.r, 2)} ${comp.pass ? '≥' : '<'} ${round(req.value, 2)} (${comp.pct >= 0 ? '+' : ''}${round(comp.pct, 1)}%)`,
    `R = r + ${res.rs} = ${round(res.R, 2)}  |  U = 1/R = ${round(res.U, 2)}`,
  ];
  return {
    type: 'wall', zone, position: ext ? 'external' : 'internal', layers: res.rows,
    prompt: `קיר חוץ מבטון באזור אקלים ${zone}, בידוד ${ext ? 'חיצוני' : 'פנימי'}. השכבות מבחוץ פנימה: ${layers.map(l => `${l.name} ${l.t} ס״מ`).join(', ')}. חשבו את המסה ליחידת שטח, את r, R ו-U, ובדקו עמידה בת״י 1045 חלק 1.`,
    answers: { mass: res.mass, r: res.r, R: res.R, U: res.U, req: req.value, pass: comp.pass, pct: comp.pct },
    tolerance: { mass: 0.03, r: 0.02, R: 0.02, U: 0.02, req: 0.02, pct: 0.05 },
    steps,
  };
}

/** עובי בידוד מזערי */
export function genMinThicknessExercise() {
  const zone = rnd(ZONES); const tConc = rnd([15, 20, 25]);
  const I = MATERIALS.eps, P = MATERIALS.plaster, C = MATERIALS.concrete;
  const rOther = layerR(2, P.lambda) * 2 + layerR(tConc, C.lambda);
  const mass = layerMass(2, P.rho) * 0.5 + layerMass(tConc, C.rho) + layerMass(2, P.rho); // בידוד חיצוני
  const req = requiredR('exteriorWall', zone, mass);
  const t = minInsulationThickness(rOther, req.value, I.lambda);
  return {
    type: 'minThickness', zone,
    prompt: `קיר חוץ: טיח 2 ס״מ, בידוד פוליסטירן (λ=${I.lambda}), בטון ${tConc} ס״מ, טיח 2 ס״מ, בידוד חיצוני, אזור ${zone}. מהו עובי הבידוד המזערי שנדרש? (מסת הבידוד זניחה)`,
    answers: { tMinCm: t, req: req.value, mass },
    tolerance: { tMinCm: 0.05 },
    steps: [
      `מסה ≈ ${round(mass, 0)} ק״ג/מ״ר (הטיח החיצוני ב-50%) → דרישה: ${req.note}`,
      `r של שאר השכבות = ${round(rOther)}`,
      `r נדרש מהבידוד = ${round(req.value, 3)} − ${round(rOther)} = ${round(req.value - rOther)}`,
      `d = r × λ = ${round(req.value - rOther)} × ${I.lambda} = ${round(t / 100, 4)} מ׳ = ${round(t, 2)} ס״מ → מעגלים כלפי מעלה לעובי מסחרי`,
    ],
  };
}

export function genDewPointExercise() {
  const zone = rnd(ZONES); const area = rnd([7, 9, 10, 12, 14, 16]); const h = rnd([2.5, 2.6, 2.7]);
  const d = dewPoint({ zone, areaM2: area, heightM: h });
  return {
    type: 'dewPoint', zone,
    prompt: `חדר שינה באזור ${zone}, שטח רצפה נטו ${area} מ״ר, גובה נטו ${h} מ׳, טמפרטורת פנים 20°C. חשבו את לחץ האדים החלקי ואת טמפרטורת הטל (גישה תפקודית).`,
    answers: { V: d.V, Np: d.Np, pi: d.pi, td: d.td },
    tolerance: { pi: 0.02, td: 0.02 },
    steps: [
      `טבלה 6: θe = ${d.te}°C, φe = ${d.phi}`,
      `V = ${area} × ${h} = ${round(d.V, 2)} מ״ק; טבלה 7: Np = ${d.Np}`,
      `610.5·e^(17.269·${d.te}/(${d.te}+237.3)) = ${round(d.pSatOut, 1)} Pa`,
      `pi = ${d.phi}×${round(d.pSatOut, 1)} + ${d.Np}×23.1×293/(0.5×${round(d.V, 2)}) = ${round(d.pi, 0)} Pa`,
      `θd = 237.3·ln(pi/610.5) / (17.269 − ln(pi/610.5)) = ${round(d.td, 2)}°C`,
      'הגשר עומד בדרישה אם θsi,min ≥ θd',
    ],
  };
}

export function genSPExercise() {
  const zone = rnd(ZONES); const S = rnd([800, 1000, 1200, 1500]);
  const Sh = Math.round(S * (0.2 + Math.random() * 0.5)); const Sc = Math.round(S * (0.2 + Math.random() * 0.6));
  const r = passiveSP({ zone, Sh, Sc, S });
  return {
    type: 'sp5281', zone,
    prompt: `בניין באזור ${zone}: שטח עיקרי ${S} מ״ר, שטחים מחוממים פסיבית ${Sh} מ״ר, שטחים מקוררים פסיבית ${Sc} מ״ר. חשבו SP ואת הניקוד במאפיין 1.1.1.`,
    answers: { sp: r.sp, points: r.points }, tolerance: { sp: 0.01 },
    steps: [r.formula, `SP = ${round(r.sp, 1)}%`, 'מדרג: 20%→1, 40%→2, 60%→3, 80%→4', `ניקוד: ${r.points}`],
  };
}

export function genSurfaceTempExercise() {
  const Tout = rint(25, 38), I = rnd([600, 700, 800, 900]), alpha = rnd([0.2, 0.3, 0.5, 0.7, 0.9]), V = rnd([1, 2, 3, 4]);
  const h0 = h0FromWind(V); const Ts = surfaceTemp({ Tout, I, alpha, h0 });
  return {
    type: 'surfaceTemp',
    prompt: `טמפרטורת אוויר ${Tout}°C, קרינה ${I} W/m², מקדם בליעה α=${alpha}, מהירות רוח ${V} m/s. חשבו את טמפרטורת פני השטח.`,
    answers: { h0, Ts }, tolerance: { Ts: 0.01 },
    steps: [`h0 = 3.8 + 1.8×${V} = ${round(h0, 2)}`, `Tsurf = ${Tout} + ${I}×${alpha}/${round(h0, 2)} = ${round(Ts, 1)}°C`],
  };
}

export function genEmbodiedExercise() {
  const tC = rnd([15, 20, 25]), tI = rnd([3, 5, 8]);
  const res = embodiedPerM2([{ key: 'concrete', t: tC }, { key: 'eps', t: tI }]);
  return {
    type: 'embodied',
    prompt: `חשבו את האנרגיה והפחמן האגורים למ״ר של קיר: בטון ${tC} ס״מ + פוליסטירן ${tI} ס״מ (נתוני ICE מהרצאה 5).`,
    answers: { mj: res.mj, co2: res.co2 }, tolerance: { mj: 0.02, co2: 0.02 },
    steps: res.rows.map(r => `${r.name}: ${round(r.kg, 1)} ק״ג → ${round(r.mj, 1)} MJ, ${round(r.co2, 2)} kgCO₂`).concat(`סה״כ: ${round(res.mj, 0)} MJ/m², ${round(res.co2, 1)} kgCO₂/m²`),
  };
}

export function genBridgeExercise() {
  const n = rint(2, 4); const widths = Array.from({ length: n }, () => rnd([20, 25, 30, 35, 40]));
  const L = rnd([4, 5, 6]), H = 2.8;
  const r = bridgeCheck({ bridgeWidthsCm: widths, bridgeHeightM: H, wallLengthM: L, wallHeightM: H });
  return {
    type: 'bridge',
    prompt: `קיר חוץ בסלון (לא חדר שינה), ${L}×${H} מ׳, עם עמודי בטון לא מבודדים ברוחב ${widths.join(', ')} ס״מ לכל גובה הקיר. האם מותר להשאיר את הגשרים ללא טיפול?`,
    answers: { pass: r.pass, share: r.share }, tolerance: { share: 0.02 },
    steps: [`רוחב מרבי ${r.maxW} ס״מ (מותר עד 35)`, `שטח גשרים = ${round(r.area, 2)} מ״ר; שטח קיר = ${round(r.wallArea, 2)} מ״ר → ${round(r.share, 1)}% (מותר עד 15%)`, r.pass ? 'מותר' : 'אסור – צריך לטפל בגשרים'],
  };
}

export const GENERATORS = {
  wall: genWallExercise, minThickness: genMinThicknessExercise, dewPoint: genDewPointExercise,
  sp5281: genSPExercise, surfaceTemp: genSurfaceTempExercise, embodied: genEmbodiedExercise, bridge: genBridgeExercise,
};

/** בדיקת תשובה מספרית עם סובלנות יחסית */
export function checkAnswer(user, correct, relTol = 0.02) {
  if (typeof correct === 'boolean') return user === correct;
  const u = Number(String(user).replace(',', '.'));
  if (!isFinite(u)) return false;
  if (correct === 0) return Math.abs(u) < 1e-3;
  return Math.abs(u - correct) / Math.abs(correct) <= relTol;
}
