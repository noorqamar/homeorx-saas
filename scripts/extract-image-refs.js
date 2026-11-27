const fs = require('fs');
const path = require('path');

function extractImages(file) {
  if (!fs.existsSync(file)) return [];
  const content = fs.readFileSync(file, 'utf8');
  const matches = content.match(/['"]\/?(images\/[^'"]+)['"]/g) || [];
  return [...new Set(matches.map(m => '/' + m.replace(/['"]/g, '').replace(/^\//, '')))];
}

const files = [
  'src/data/disease-kits.ts',
  'src/app/disease-kits/page.tsx',
  'src/app/page.tsx',
  'src/data/treatments.ts',
  'src/app/blog/page.tsx',
  'src/app/blog/[slug]/page.tsx',
  'src/app/womens-health/page.tsx',
  'src/app/about/page.tsx'
];

const allRefs = {};
files.forEach(f => {
  allRefs[f] = extractImages(f);
});

console.log(JSON.stringify(allRefs, null, 2));
