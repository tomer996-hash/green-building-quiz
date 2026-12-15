// מטמיע את calc_engine.js ואת questions.json בתוך index.html, כדי שהאתר יעבוד גם כשפותחים אותו מקומית (file://),
// שם הדפדפן חוסם fetch ו-import של קבצים.
// הרצה אחרי כל שינוי במנוע או בשאלות:   node embed.mjs
// בדיקה בלבד (לא כותב, נכשל אם יש הבדל): node embed.mjs --check
import { readFileSync, writeFileSync } from 'node:fs';

const check = process.argv.includes('--check');
const html = readFileSync('index.html', 'utf8');
const engine = readFileSync('calc_engine.js', 'utf8').replace(/\r\n/g, '\n').trimEnd();
const data = JSON.parse(readFileSync('questions.json', 'utf8'));

const bad = data.questions.filter(q => !(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length));
if (bad.length) { console.error('שאלות עם answer מחוץ לטווח:', bad.map(q => q.id).join(', ')); process.exit(1); }
if (/<\/script/i.test(engine)) { console.error('calc_engine.js מכיל </script> ולא ניתן להטמיע אותו'); process.exit(1); }

const json = JSON.stringify(data).replace(/</g, '\\u003c');
const out = html
  .replace(/(<script type="application\/json" id="questions-data">)[\s\S]*?(<\/script>)/, (_, a, b) => a + json + b)
  .replace(/(\/\/ ==ENGINE START==\n)[\s\S]*?(\/\/ ==ENGINE END==)/, (_, a, b) => a + engine + '\n' + b);

if (check) {
  if (out !== html) { console.error('index.html לא מעודכן. הריצו: node embed.mjs'); process.exit(1); }
  console.log(`index.html מעודכן (${data.questions.length} שאלות, המנוע זהה ל-calc_engine.js)`);
} else {
  writeFileSync('index.html', out);
  console.log(`הוטמעו ${data.questions.length} שאלות והמנוע ב-index.html`);
}
