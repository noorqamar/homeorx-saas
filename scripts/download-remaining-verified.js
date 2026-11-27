const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const crypto = require('crypto');

function getWikimediaUrl(filename) {
  const clean = filename.replace(/^File:/, '').replace(/ /g, '_');
  const hash = crypto.createHash('md5').update(clean).digest('hex');
  return 'https://upload.wikimedia.org/wikipedia/commons/' + hash[0] + '/' + hash.slice(0, 2) + '/' + encodeURIComponent(clean);
}

const DOWNLOAD_QUEUE = [
  {
    name: 'Doctor examines pediatric patient.jpg',
    target: 'public/images/categories/child-health.webp',
    desc: 'Pediatric doctor examining young child patient'
  },
  {
    name: 'Doctor explains x-ray to patient.jpg',
    target: 'public/images/categories/joint-and-pain-care.webp',
    desc: 'Doctor explaining skeletal imaging to patient'
  },
  {
    name: 'MMSA Checking Blood Pressure.JPG',
    target: 'public/images/categories/general-wellness.webp',
    desc: 'Blood pressure cuff measurement during clinical examination'
  },
  {
    name: 'Gastric ulcer 2.jpg',
    target: 'public/images/treatments/acidity-gerd-primary.webp',
    desc: 'Upper gastrointestinal mucosal view for gastric acidity and ulceration'
  }
];

async function downloadWithRetry(item, retries = 3) {
  const url = getWikimediaUrl(item.name);
  console.log(`\nDownloading ${item.name}...`);
  console.log(`URL: ${url}`);
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
        }
      });
      
      if (res.status === 429) {
        console.warn(`[429] Rate limited on attempt ${attempt}. Waiting 4 seconds...`);
        await new Promise(r => setTimeout(r, 4000));
        continue;
      }
      
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      
      const buffer = Buffer.from(await res.arrayBuffer());
      const destPath = path.resolve(item.target);
      
      await sharp(buffer)
        .resize(1200, 800, { fit: 'cover', position: 'center' })
        .webp({ quality: 85 })
        .toFile(destPath);
        
      const stats = fs.statSync(destPath);
      console.log(`[SUCCESS] Saved ${item.target} (${(stats.size / 1024).toFixed(1)} KB) - ${item.desc}`);
      return true;
    } catch (err) {
      console.error(`Attempt ${attempt} failed: ${err.message}`);
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }
  return false;
}

async function run() {
  for (const item of DOWNLOAD_QUEUE) {
    await downloadWithRetry(item);
    // 2.5 second delay between files
    await new Promise(r => setTimeout(r, 2500));
  }
  console.log('\nQueue completed.');
}

run();
