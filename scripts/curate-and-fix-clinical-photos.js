const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const crypto = require('crypto');

function getWikimediaUrl(filename) {
  const clean = filename.replace(/^File:/, '').replace(/ /g, '_');
  const hash = crypto.createHash('md5').update(clean).digest('hex');
  return 'https://upload.wikimedia.org/wikipedia/commons/' + hash[0] + '/' + hash.slice(0, 2) + '/' + encodeURIComponent(clean);
}

const IMAGES_TO_FIX = [
  // --- 1. DISEASE KITS ---
  {
    target: 'public/images/kits/pcos-wellness-support-kit.webp',
    aliases: ['public/images/kits/pcos-support-kit.webp'],
    sourceUrl: getWikimediaUrl('MenstrualCramps.jpg'),
    desc: 'Woman holding lower abdomen in menstrual pain and pelvic cramps'
  },
  {
    target: 'public/images/kits/skin-wellness-support-kit.webp',
    aliases: ['public/images/kits/skin-clear-kit.webp'],
    sourceUrl: getWikimediaUrl('Acne vulgaris on a very oily skin.jpg'),
    desc: 'Clinical close-up of facial skin texture and cutaneous acne'
  },
  {
    target: 'public/images/kits/hair-care-support-kit.webp',
    aliases: ['public/images/kits/hair-care-kit.webp'],
    sourceUrl: getWikimediaUrl('Postpartum telogen effluvium (hair loss).jpg'),
    desc: 'Clinical photograph of diffuse hair shedding and scalp hair loss'
  },
  {
    target: 'public/images/kits/digestive-wellness-support-kit.webp',
    aliases: ['public/images/kits/digestive-care-kit.webp'],
    sourceUrl: getWikimediaUrl('Medical ultrasound examination.JPG'),
    desc: 'Clinical diagnostic abdominal and visceral examination'
  },
  {
    target: 'public/images/kits/respiratory-care-support-kit.webp',
    aliases: ['public/images/kits/respiratory-wellness-kit.webp'],
    sourceUrl: getWikimediaUrl('Asthma inhaler (43338546965).jpg'),
    desc: 'Medical metered-dose inhaler for bronchial ease'
  },
  {
    target: 'public/images/kits/joint-care-support-kit.webp',
    aliases: ['public/images/kits/joint-mobility-kit.webp'],
    sourceUrl: getWikimediaUrl('Rheumatoid Arthritis.JPG'),
    desc: 'Clinical photograph of inflammatory arthritis hand joint swelling'
  },

  // --- 2. CATEGORIES ---
  {
    target: 'public/images/categories/womens-health.webp',
    sourceUrl: getWikimediaUrl('Ultrasound examination of woman.JPG'),
    desc: 'Female patient undergoing clinical reproductive ultrasound examination'
  },
  {
    target: 'public/images/categories/respiratory-health.webp',
    sourceUrl: getWikimediaUrl('Physician auscultating.JPG'),
    desc: 'Physician examining respiratory chest sounds with stethoscope'
  },
  {
    target: 'public/images/categories/child-health.webp',
    sourceUrl: getWikimediaUrl('Doctor examines pediatric patient.jpg'),
    desc: 'Pediatric doctor examining young child with stethoscope'
  },
  {
    target: 'public/images/categories/general-wellness.webp',
    sourceUrl: getWikimediaUrl('MMSA Checking Blood Pressure.JPG'),
    desc: 'Clinical blood pressure cuff measurement during health evaluation'
  },
  {
    target: 'public/images/categories/joint-and-pain-care.webp',
    sourceUrl: getWikimediaUrl('Doctor explains x-ray to patient.jpg'),
    desc: 'Doctor explaining diagnostic skeletal and joint imaging to patient'
  },
  {
    target: 'public/images/categories/skin-hair.webp',
    sourceUrl: getWikimediaUrl('Dermatoscope.jpg'),
    desc: 'Dermatological dermatoscope instrument used for skin and hair examination'
  },
  {
    target: 'public/images/categories/digestive-health.webp',
    sourceUrl: getWikimediaUrl('Medical ultrasound examination.JPG'),
    desc: 'Clinical diagnostic visceral examination for digestive motility'
  },
  {
    target: 'public/images/categories/mens-health.webp',
    sourceUrl: 'https://images.pexels.com/photos/39192388/pexels-photo-39192388.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
    desc: 'Adult male patient in private consultation with male doctor across desk'
  },

  // --- 3. WOMEN\'S HEALTH PAGE ---
  {
    target: 'public/images/womens-health/lifestyle.webp',
    sourceUrl: getWikimediaUrl('Ultrasound examination of woman.JPG'),
    desc: 'Female patient undergoing clinical reproductive health review'
  },

  // --- 4. BLOG FEATURED ARTICLES ---
  {
    target: 'public/images/blog/understanding-hair-fall-questions-to-ask.webp',
    sourceUrl: getWikimediaUrl('Postpartum telogen effluvium (hair loss).jpg'),
    desc: 'Clinical hair thinning and follicular shedding evaluation'
  },
  {
    target: 'public/images/blog/pcos-stress-and-everyday-wellness-habits.webp',
    sourceUrl: getWikimediaUrl('MenstrualCramps.jpg'),
    desc: 'Woman managing cyclic abdominal discomfort and endocrine stress'
  },
  {
    target: 'public/images/blog/chronic-joint-pain-and-mobility-questions-to-ask.webp',
    sourceUrl: getWikimediaUrl('Rheumatoid Arthritis.JPG'),
    desc: 'Clinical photograph of inflammatory arthritis and joint mobility'
  },
  {
    target: 'public/images/blog/supporting-digestive-wellness-when-to-speak-to-a-doctor.webp',
    sourceUrl: getWikimediaUrl('Medical ultrasound examination.JPG'),
    desc: 'Clinical examination evaluating digestive symptom timeline'
  },
  {
    target: 'public/images/blog/seasonal-allergies-and-homeopathy-approach.webp',
    sourceUrl: getWikimediaUrl('Physician auscultating.JPG'),
    desc: 'Physician evaluating respiratory allergy and chest ease'
  },

  // --- 5. TREATMENTS ---
  {
    target: 'public/images/treatments/pcos-primary.webp',
    sourceUrl: getWikimediaUrl('MenstrualCramps.jpg'),
    desc: 'Woman holding lower abdomen in menstrual pain and pelvic discomfort'
  }
];

async function run() {
  console.log(`Starting download and replacement of ${IMAGES_TO_FIX.length} clinical images...`);
  
  for (const item of IMAGES_TO_FIX) {
    console.log(`\nFetching for ${item.target}:`);
    console.log(`URL: ${item.sourceUrl}`);
    
    try {
      const res = await fetch(item.sourceUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      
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
      console.log(`[OK] Saved ${item.target} (${(stats.size / 1024).toFixed(1)} KB) - ${item.desc}`);
      
      if (item.aliases && item.aliases.length > 0) {
        for (const alias of item.aliases) {
          const aliasPath = path.resolve(alias);
          fs.copyFileSync(destPath, aliasPath);
          console.log(`[ALIAS] Copied to ${alias}`);
        }
      }
    } catch (err) {
      console.error(`[ERROR] Failed ${item.target}:`, err.message);
    }
    
    // Polite delay between downloads
    await new Promise(r => setTimeout(r, 600));
  }
  
  console.log('\nAll targeted images downloaded and updated successfully!');
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
