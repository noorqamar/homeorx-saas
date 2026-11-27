const fs = require('fs');
const content = fs.readFileSync('src/data/treatments.ts', 'utf8');
const trMatches = content.match(/slug:\s*"([^"]+)"/g) || [];
const slugs = trMatches.map(m => m.replace(/slug:\s*"|"/g, ''));
const categories = ['womens-health', 'skin-and-hair', 'digestive-health', 'respiratory-health', 'joint-and-pain-care', 'mens-health', 'general-wellness'];
const realTreatments = slugs.filter(s => !categories.includes(s));

const report = [];
realTreatments.forEach(s => {
  const p = `public/images/treatments/${s}-primary.webp`;
  const sec = `public/images/treatments/${s}-secondary.webp`;
  report.push({
    slug: s,
    primarySize: fs.existsSync(p) ? fs.statSync(p).size : 0,
    secSize: fs.existsSync(sec) ? fs.statSync(sec).size : 0
  });
});

console.log(JSON.stringify(report, null, 2));
