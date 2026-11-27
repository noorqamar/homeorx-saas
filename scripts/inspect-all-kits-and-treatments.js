const fs = require('fs');

const kitsContent = fs.readFileSync('src/data/disease-kits.ts', 'utf8');
const kitMatches = kitsContent.match(/slug:\s*"([^"]+)"/g) || [];
const kitSlugs = kitMatches.map(m => m.replace(/slug:\s*"|"/g, ''));
console.log('--- DISEASE KITS ---');
kitSlugs.forEach(s => {
  const file = `public/images/kits/${s}.webp`;
  const exists = fs.existsSync(file);
  console.log(`${s}: ${exists ? fs.statSync(file).size + ' bytes' : 'MISSING'}`);
});

const treatmentsContent = fs.readFileSync('src/data/treatments.ts', 'utf8');
const trMatches = treatmentsContent.match(/slug:\s*"([^"]+)"/g) || [];
const trSlugs = trMatches.map(m => m.replace(/slug:\s*"|"/g, ''));
console.log('\n--- TREATMENTS (Total ' + trSlugs.length + ') ---');
let missingPrimary = 0;
let missingSecondary = 0;
trSlugs.forEach(s => {
  const p = `public/images/treatments/${s}-primary.webp`;
  const sec = `public/images/treatments/${s}-secondary.webp`;
  if (!fs.existsSync(p)) {
    console.log(`Missing primary: ${s}`);
    missingPrimary++;
  }
  if (!fs.existsSync(sec)) {
    console.log(`Missing secondary: ${s}`);
    missingSecondary++;
  }
});
console.log(`Summary: Missing primary: ${missingPrimary}, Missing secondary: ${missingSecondary}`);
