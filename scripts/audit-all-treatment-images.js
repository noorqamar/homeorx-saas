const fs = require('fs');
const content = fs.readFileSync('src/data/treatments.ts', 'utf8');
const trMatches = content.match(/slug:\s*"([^"]+)"/g) || [];
const slugs = trMatches.map(m => m.replace(/slug:\s*"|"/g, ''));
const categories = ['womens-health', 'skin-and-hair', 'digestive-health', 'respiratory-health', 'joint-and-pain-care', 'mens-health', 'general-wellness'];
const realTreatments = slugs.filter(s => !categories.includes(s));

console.log(`Found ${realTreatments.length} treatments`);

const sizeMapPrimary = {};
const sizeMapSecondary = {};

realTreatments.forEach(s => {
  const p = `public/images/treatments/${s}-primary.webp`;
  const sec = `public/images/treatments/${s}-secondary.webp`;
  
  if (fs.existsSync(p)) {
    const sz = fs.statSync(p).size;
    sizeMapPrimary[sz] = sizeMapPrimary[sz] || [];
    sizeMapPrimary[sz].push(s);
  }
  
  if (fs.existsSync(sec)) {
    const sz = fs.statSync(sec).size;
    sizeMapSecondary[sz] = sizeMapSecondary[sz] || [];
    sizeMapSecondary[sz].push(s);
  }
});

console.log('\n--- PRIMARY IMAGE GROUPS BY FILE SIZE ---');
for (const [sz, list] of Object.entries(sizeMapPrimary)) {
  if (list.length > 1) {
    console.log(`Size ${sz} (${list.length} treatments):`, list.join(', '));
  }
}

console.log('\n--- SECONDARY IMAGE GROUPS BY FILE SIZE ---');
for (const [sz, list] of Object.entries(sizeMapSecondary)) {
  if (list.length > 1) {
    console.log(`Size ${sz} (${list.length} treatments):`, list.join(', '));
  }
}
