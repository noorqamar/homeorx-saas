const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

function walk(dir) {
  let results = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) results = results.concat(walk(p));
    else results.push(p);
  }
  return results;
}

const files = walk('public/images').filter(f => /\.(webp|jpg|jpeg|png)$/i.test(f) && !f.includes('homeo-bottle'));
const hashes = {};
for (const f of files) {
  const h = crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
  hashes[h] = hashes[h] || [];
  hashes[h].push(f.replace(/\\/g, '/'));
}

const dupes = Object.entries(hashes).filter(([, list]) => list.length > 1);
const uniques = Object.entries(hashes).filter(([, list]) => list.length === 1);

console.log('Total non-bottle images:', files.length);
console.log('Unique hashes:', Object.keys(hashes).length);
console.log('Strictly 1x unique files:', uniques.length);
console.log('Duplicate groups:', dupes.length);
console.log('\n--- DUPLICATES ---');
dupes.forEach(([h, list]) => {
  console.log(`[${list.length}x] ${list.join(' | ')}`);
});
console.log('\n--- CURRENTLY 1x FILES ---');
uniques.forEach(([, list]) => {
  console.log(list[0]);
});
