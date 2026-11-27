const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const crypto = require('crypto');

function getWikimediaUrl(filename) {
  const clean = filename.replace(/^File:/, '').replace(/ /g, '_');
  const hash = crypto.createHash('md5').update(clean).digest('hex');
  return 'https://upload.wikimedia.org/wikipedia/commons/' + hash[0] + '/' + hash.slice(0, 2) + '/' + encodeURIComponent(clean);
}

const DOWNLOAD_ITEMS = [
  {
    name: 'Glucometer01.JPG',
    targets: ['public/images/treatments/diabetes-wellness-support-primary.webp'],
    desc: 'Digital blood glucose monitor and lancing device'
  },
  {
    name: 'Ultrasound of upper right liver lobe showing fatty liver.jpg',
    targets: [
      'public/images/treatments/fatty-liver-primary.webp',
      'public/images/treatments/hepatitis-support-primary.webp'
    ],
    desc: 'Clinical hepatic ultrasound documenting fatty liver echogenicity'
  },
  {
    name: 'Spike-waves.png',
    targets: ['public/images/treatments/epilepsy-support-primary.webp'],
    desc: 'Clinical electroencephalogram (EEG) recording generalized spike-wave discharges'
  },
  {
    name: 'Otitis Media.jpg',
    targets: ['public/images/treatments/ear-infection-support-primary.webp'],
    desc: 'Clinical otoscopic presentation and anatomical illustration of acute otitis media'
  },
  {
    name: 'Dipstick urinalysis.jpg',
    targets: ['public/images/treatments/uti-support-primary.webp'],
    desc: 'Clinical dipstick urinalysis diagnostic test showing leukocyte and nitrite detection'
  },
  {
    name: 'Gallstones.JPG',
    targets: ['public/images/treatments/gallbladder-stone-support-primary.webp'],
    desc: 'Genuine clinical specimen of extracted cholesterol gallstones'
  },
  {
    name: 'Internal and external hemorrhoids.png',
    targets: [
      'public/images/treatments/piles-primary.webp',
      'public/images/treatments/anal-fissure-primary.webp',
      'public/images/treatments/fistula-support-primary.webp'
    ],
    desc: 'Medical anatomical illustration of internal and external anorectal vascular cushions'
  },
  {
    name: 'Migraine.jpg',
    targets: ['public/images/treatments/migraine-primary.webp'],
    desc: 'Person with unilateral temporal throbbing headache and sensory sensitivity'
  },
  {
    name: 'Headache.jpg',
    targets: ['public/images/treatments/tension-headache-primary.webp'],
    desc: 'Clinical representation of bilateral tension headache and cranial discomfort'
  },
  {
    name: 'Physician auscultating.JPG',
    targets: [
      'public/images/treatments/copd-support-primary.webp',
      'public/images/treatments/bronchitis-primary.webp',
      'public/images/treatments/breathlessness-assessment-support-primary.webp',
      'public/images/categories/respiratory-health.webp'
    ],
    desc: 'Physician performing pulmonary chest auscultation using stethoscope'
  }
];

async function downloadItem(item) {
  const url = getWikimediaUrl(item.name);
  console.log(`\nFetching ${item.name}...`);
  console.log(`URL: ${url}`);
  
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 HomeoRx/1.0 (contact@drnoorulqamar.com)'
        }
      });
      
      if (res.status === 429) {
        console.warn(`[429] Rate limited. Waiting 5s...`);
        await new Promise(r => setTimeout(r, 5000));
        continue;
      }
      
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      
      const buffer = Buffer.from(await res.arrayBuffer());
      
      for (const target of item.targets) {
        const dest = path.resolve(target);
        await sharp(buffer)
          .resize(1200, 800, { fit: 'cover', position: 'center' })
          .webp({ quality: 85 })
          .toFile(dest);
        const stats = fs.statSync(dest);
        console.log(`  -> Saved ${target} (${(stats.size / 1024).toFixed(1)} KB)`);
      }
      return true;
    } catch (err) {
      console.error(`Attempt ${attempt} error: ${err.message}`);
      if (attempt < 3) await new Promise(r => setTimeout(r, 3000));
    }
  }
  return false;
}

async function run() {
  for (const item of DOWNLOAD_ITEMS) {
    await downloadItem(item);
    await new Promise(r => setTimeout(r, 2000));
  }
  console.log('\nAll downloads complete!');
}

run();
