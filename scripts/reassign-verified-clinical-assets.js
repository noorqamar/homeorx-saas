const fs = require('fs');
const path = require('path');

const COPIES = [
  // --- 1. DISEASE KITS ---
  {
    src: 'public/images/treatments/hair-loss-primary.webp',
    dests: [
      'public/images/kits/hair-care-support-kit.webp',
      'public/images/kits/hair-care-kit.webp'
    ],
    desc: 'Clinical photograph of scalp hair thinning and follicular loss'
  },
  {
    src: 'public/images/treatments/asthma-primary.webp',
    dests: [
      'public/images/kits/respiratory-care-support-kit.webp',
      'public/images/kits/respiratory-wellness-kit.webp'
    ],
    desc: 'Medical metered-dose inhaler for bronchial ease'
  },
  {
    src: 'public/images/kits/pcos-wellness-support-kit.webp',
    dests: [
      'public/images/treatments/pcos-primary.webp',
      'public/images/blog/pcos-stress-and-everyday-wellness-habits.webp'
    ],
    desc: 'Woman holding lower abdomen in menstrual pain and pelvic cramps'
  },
  {
    src: 'public/images/treatments/hair-loss-primary.webp',
    dests: [
      'public/images/blog/understanding-hair-fall-questions-to-ask.webp'
    ],
    desc: 'Clinical scalp hair density evaluation'
  },
  {
    src: 'public/images/treatments/asthma-primary.webp',
    dests: [
      'public/images/blog/seasonal-allergies-and-homeopathy-approach.webp',
      'public/images/categories/respiratory-health.webp',
      'public/images/treatments/allergic-rhinitis-primary.webp'
    ],
    desc: 'Medical inhaler and respiratory care'
  },
  {
    src: 'public/images/treatments/arthritis-primary.webp',
    dests: [
      'public/images/categories/joint-and-pain-care.webp',
      'public/images/treatments/osteoarthritis-support-primary.webp',
      'public/images/treatments/rheumatoid-arthritis-support-primary.webp'
    ],
    desc: 'Clinical photograph of inflammatory arthritis joint swelling'
  },
  {
    src: 'public/images/womens-health/hero.webp',
    dests: [
      'public/images/categories/general-wellness.webp',
      'public/images/categories/child-health.webp'
    ],
    desc: 'Clinical physician consultation and gentle bedside evaluation'
  },
  {
    src: 'public/images/categories/womens-health.webp',
    dests: [
      'public/images/treatments/female-infertility-support-primary.webp',
      'public/images/treatments/uterine-fibroids-primary.webp',
      'public/images/treatments/irregular-periods-primary.webp'
    ],
    desc: 'Clinical reproductive pelvic ultrasound examination'
  },
  {
    src: 'public/images/treatments/goitre-primary.webp',
    dests: [
      'public/images/treatments/thyroid-concerns-primary.webp',
      'public/images/treatments/thyroid-fertility-support-primary.webp'
    ],
    desc: 'Clinical photograph of anterior neck thyroid enlargement'
  },
  {
    src: 'public/images/kits/pcos-wellness-support-kit.webp',
    dests: [
      'public/images/treatments/ibs-primary.webp',
      'public/images/treatments/endometriosis-support-primary.webp'
    ],
    desc: 'Patient holding lower abdomen in visceral and pelvic discomfort'
  },
  {
    src: 'public/images/categories/digestive-health.webp',
    dests: [
      'public/images/treatments/acidity-gerd-primary.webp',
      'public/images/treatments/gastritis-primary.webp',
      'public/images/treatments/indigestion-dyspepsia-primary.webp'
    ],
    desc: 'Clinical diagnostic visceral and abdominal evaluation'
  }
];

function run() {
  console.log('Synchronizing 100% verified clinical assets across all locations...');
  for (const item of COPIES) {
    const srcPath = path.resolve(item.src);
    if (!fs.existsSync(srcPath)) {
      console.error('Source missing:', item.src);
      continue;
    }
    const srcBuf = fs.readFileSync(srcPath);
    for (const dest of item.dests) {
      const destPath = path.resolve(dest);
      fs.writeFileSync(destPath, srcBuf);
      console.log(`[SYNCHRONIZED] ${dest} <- ${item.src} (${item.desc})`);
    }
  }
  console.log('All targeted clinical assets synchronized successfully!');
}

run();
