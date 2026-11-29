import { CLINIC_INFO, getWhatsAppBookingUrl } from "@/data/clinic-info";
import { TREATMENTS, Treatment } from "@/data/treatments";
import { CONDITION_OVERVIEWS } from "@/data/condition-overviews";
import { DISEASE_KITS } from "@/data/disease-kits";
import { FAQS } from "@/data/faqs";

export interface ChatCard {
  title: string;
  badge: string;
  subtitle?: string;
  bullets?: string[];
  linkHref?: string;
  linkLabel?: string;
  external?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  timestamp: string;
  isEmergency?: boolean;
  card?: ChatCard;
  whatsappUrl?: string;
  whatsappLabel?: string;
  quickReplies?: string[];
  startBookingFlow?: boolean;
}

const EMERGENCY_KEYWORDS = [
  "chest pain",
  "heart attack",
  "cant breathe",
  "can't breathe",
  "difficulty breathing",
  "shortness of breath",
  "choking",
  "unconscious",
  "fainted",
  "stroke",
  "paralysis",
  "seizure",
  "heavy bleeding",
  "flooding",
  "ectopic",
  "priapism",
  "4 hours erection",
  "four hours",
  "testicular pain",
  "testicle pain",
  "cant urinate",
  "can't urinate",
  "unable to pass urine",
  "urinary retention",
  "suicidal",
  "self harm",
  "kill myself",
  "emergency",
  "coughing blood",
  "blood in vomit",
  "سینے میں درد",
  "سانس",
  "ایمرجنسی",
];

// Bilingual & Roman Urdu condition/symptom aliases mapped to treatment slugs
const SLUG_SYNONYMS: Record<string, string[]> = {
  "pcos": ["pcos", "pcod", "polycystic", "ovary", "facial hair", "weight gain periods"],
  "irregular-periods": ["irregular period", "periods", "menses", "menstrual", "mahwari", "haiz", "late period", "cycle"],
  "uterine-fibroids": ["fibroid", "fibroids", "uterus", "rasoli"],
  "endometriosis-support": ["endometriosis", "endo", "severe period pain", "pelvic pain"],
  "female-infertility-support": ["infertility", "conceive", "pregnancy", "pregnent", "fertility", "banjhpan", "aulad", "baby"],
  "recurrent-miscarriage-support": ["miscarriage", "pregnancy loss", "hamal zaya"],
  "thyroid-fertility-support": ["thyroid fertility", "tsh fertility", "hypothyroid pregnancy"],
  "menopause-support": ["menopause", "hot flashes", "night sweats", "perimenopause"],
  "amenorrhea": ["amenorrhea", "missed period", "stopped periods", "no periods"],
  "ovarian-cyst-support": ["ovarian cyst", "cyst in ovary"],
  "fibroadenoma-support": ["fibroadenoma", "breast lump"],
  "bartholin-cyst-support": ["bartholin", "bartholin cyst"],
  "varicocele-support": ["varicocele", "scrotal vein", "testicular ache"],
  "low-sperm-count-support": ["low sperm", "oligospermia", "sperm count", "motility"],
  "azoospermia-male-fertility-support": ["azoospermia", "zero sperm"],
  "warts": ["wart", "warts", "masse", "plantar wart"],
  "fungal-infection-ringworm": ["fungal", "ringworm", "daad", "tinea", "jock itch"],
  "urticaria-hives": ["urticaria", "hives", "patti", "chhapaaki", "wheals"],
  "rosacea": ["rosacea", "facial redness", "flushing cheeks"],
  "keloids": ["keloid", "keloids", "raised scar"],
  "lipoma": ["lipoma", "fatty lump"],
  "molluscum-contagiosum": ["molluscum", "pearly bumps"],
  "seborrheic-dermatitis": ["seborrheic", "greasy scalp", "eyebrow flaking"],
  "herpes-shingles-support": ["herpes", "shingles", "cold sore", "zoster"],
  "foot-corns-calluses": ["foot corn", "corns", "callus", "heel corn"],
  "hair-loss": ["baal girna", "baal jharna", "baal tootna", "hair loss", "hair fall", "baal", "bal girna", "baldness", "hair thinning", "dandruff hair"],
  "alopecia-areata": ["alopecia", "bald patch", "coin bald", "spot bald"],
  "dandruff-scalp-concerns": ["dandruff", "sikri", "khushki", "flaky scalp", "itchy scalp"],
  "acne": ["acne", "pimple", "pimples", "breakout", "muhase", "chehre ke daane", "dane"],
  "eczema": ["eczema", "dermatitis", "khujli", "kharish", "rash", "dry itchy skin"],
  "psoriasis": ["psoriasis", "scaly skin", "plaques"],
  "vitiligo": ["vitiligo", "phulbehri", "white patches", "safed daag"],
  "hyperpigmentation-melasma": ["melasma", "pigmentation", "jhaiyan", "dark spots", "chhaiyan"],
  "skin-allergy": ["skin allergy", "pit"],
  "sun-allergy": ["sun allergy", "dhoop allergy", "photosensitivity"],
  "lichen-planus": ["lichen planus", "purple bumps"],
  "acidity-gerd": ["acidity", "gerd", "heartburn", "acid reflux", "tejabiyat", "seene ki jalan", "khatte dakar", "bloating", "gas", "stomach burning"],
  "ulcerative-colitis-support": ["ulcerative colitis", "colitis", "bloody stool", "ibd"],
  "celiac-disease-support": ["celiac", "coeliac", "gluten allergy"],
  "mouth-ulcers": ["mouth ulcer", "canker sore", "munh ke chale", "tongue sore"],
  "diverticulitis-support": ["diverticulitis", "diverticular"],
  "ibs": ["ibs", "irritable bowel", "loose motion", "diarrhea", "alternating stool", "maror"],
  "constipation": ["constipation", "qabz", "hard stool", "bowel"],
  "piles": ["piles", "hemorrhoid", "haemorrhoid", "bawasir", "bleeding stool"],
  "anal-fissure": ["fissure", "anal tear", "painful stool"],
  "fistula-support": ["fistula", "bhagandar"],
  "peptic-ulcer": ["ulcer", "peptic", "stomach ulcer"],
  "fatty-liver": ["fatty liver", "liver fat", "jigar ki charbi", "sgpt", "alt"],
  "hepatitis-support": ["hepatitis", "jigar", "yarkan", "jaundice"],
  "gallbladder-stone-support": ["gallbladder", "gallstone", "pitte ki pathri", "gall stone"],
  "kidney-stone-support": ["kidney stone", "renal stone", "gurde ki pathri", "stone pain"],
  "asthma": ["asthma", "dama", "wheezing", "inhaler", "saans phoolna"],
  "allergic-rhinitis": ["allergic rhinitis", "sneezing", "nazla", "zukam", "hay fever", "dust allergy"],
  "sinusitis": ["sinus", "sinusitis", "blocked nose", "forehead pressure"],
  "tonsillitis": ["tonsil", "tonsils", "tonsillitis", "gala kharab", "throat"],
  "adenoids-support": ["adenoid", "adenoids", "child snoring", "mouth breathing"],
  "nasal-polyps-support": ["nasal polyp", "polyps nose", "loss of smell"],
  "deviated-nasal-septum-support": ["deviated septum", "dns", "crooked nose"],
  "allergic-pharyngitis-throat-care": ["pharyngitis", "scratchy throat", "dry cough throat"],
  "vertigo-balance-support": ["vertigo", "chakkar", "spinning dizziness", "bppv"],
  "tinnitus-support": ["tinnitus", "ringing ears", "kaan bajna"],
  "chalazion-stye-support": ["chalazion", "stye", "eyelid bump"],
  "conjunctivitis-support": ["conjunctivitis", "pink eye", "itchy red eye"],
  "bronchitis": ["bronchitis", "chronic cough", "khansi", "phlegm", "balgham"],
  "copd-support": ["copd", "emphysema", "smoker cough"],
  "ear-infection-support": ["ear pain", "ear infection", "kaan dard"],
  "arthritis": ["arthritis", "joint pain", "jodon ka dard", "ghutno", "knee pain"],
  "rheumatoid-arthritis-support": ["rheumatoid", "ra factor", "morning stiffness"],
  "osteoarthritis-support": ["osteoarthritis", "wear tear knee", "cartilage"],
  "cervical-spondylosis": ["cervical", "neck pain", "gardan dard", "spondylosis"],
  "frozen-shoulder": ["frozen shoulder", "kandha jam", "shoulder stiffness"],
  "plantar-fasciitis": ["plantar fasciitis", "heel pain", "erhi dard"],
  "carpal-tunnel-syndrome": ["carpal tunnel", "wrist tingling", "numb fingers"],
  "tennis-elbow": ["tennis elbow", "elbow pain"],
  "fibromyalgia-support": ["fibromyalgia", "body ache", "widespread pain"],
  "bells-palsy-support": ["bells palsy", "bell's palsy", "facial droop"],
  "ganglion-cyst-support": ["ganglion", "wrist cyst"],
  "bedwetting-enuresis": ["bedwetting", "enuresis", "bistar geela"],
  "adhd-focus-support": ["adhd", "hyperactive", "child focus"],
  "autism-spectrum-support": ["autism", "asd", "sensory child"],
  "obesity-metabolic-wellness": ["obesity", "weight loss", "motapa", "overweight"],
  "hyperthyroidism-support": ["hyperthyroid", "overactive thyroid", "graves"],
  "gout-high-uric-acid": ["uric acid", "gout", "toe pain", "angootha dard"],
  "sciatica": ["sciatica", "leg nerve pain", "rag dard", "back to leg pain"],
  "low-back-pain": ["back pain", "kamar dard", "lower back", "slip disc", "spine"],
  "ankylosing-spondylitis-support": ["ankylosing", "spondylitis", "hla b27", "stiff spine"],
  "varicose-veins": ["varicose", "leg veins", "swollen veins"],
  "migraine": ["migraine", "aadhe sar", "one sided headache", "nausea headache"],
  "tension-headache": ["headache", "sar dard", "tension headache"],
  "anxiety-sleep-support": ["anxiety", "stress", "insomnia", "sleep", "neend", "depression", "ghabrahat", "tension"],
  "epilepsy-support": ["epilepsy", "mirgi", "fits"],
  "child-health": ["child", "kids", "bachon", "immunity", "appetite", "bhook", "pediatric"],
  "diabetes-wellness-support": ["diabetes", "sugar", "glucose", "hba1c", "insulin"],
  "high-blood-pressure-wellness-support": ["blood pressure", "hypertension", "high bp", "bp"],
  "thyroid-concerns": ["thyroid", "hypothyroid", "hyperthyroid", "tsh", "gland"],
  "goitre": ["goitre", "goiter", "neck swelling", "gillard"],
  "anaemia-support": ["anaemia", "anemia", "low hb", "hemoglobin", "khoon ki kami", "fatigue"],
  "erectile-dysfunction-mens-wellness": ["erectile", "ed", "impotence", "mardana", "stamina", "performance", "men wellness"],
  "premature-ejaculation-support": ["premature ejaculation", "ejaculation", "surat", "early discharge", "pe"],
  "prostate-enlargement-support": ["prostate", "bph", "night urination", "weak stream", "nocturia", "masana"],
};

function nowTime(): string {
  return new Date().toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitialBotMessage(pathname: string): ChatMessage {
  // Context-aware suggestion chip based on current page
  let contextChip: string | null = null;
  const slugMatch = pathname.match(/^\/treatments\/([^/]+)$/);
  if (slugMatch) {
    const t = TREATMENTS.find((item) => item.slug === slugMatch[1]);
    if (t) contextChip = `Tell me about ${t.title.split("(")[0].trim()}`;
  } else if (pathname === "/mens-health") {
    contextChip = "Men's Health (Confidential)";
  } else if (pathname === "/womens-health") {
    contextChip = "Women's Health & PCOS";
  }

  const baseChips = [
    ...(contextChip ? [contextChip] : []),
    "Book Appointment",
    "Clinic Timings & Address",
    "Women's Health & PCOS",
    "Men's Health (Confidential)",
    "Hair & Skin Care",
    "Disease Kits",
  ];

  return {
    id: makeMsgId("welcome"),
    role: "bot",
    text: `Assalam-o-Alaikum! Welcome to ${CLINIC_INFO.brandName}.\n\nI can help you explore 101 clinical conditions, check timings & Lahore/online consultation details, or prepare a private appointment booking with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).`,
    timestamp: nowTime(),
    quickReplies: Array.from(new Set(baseChips)).slice(0, 6),
  };
}

function findMatchingTreatments(lower: string): Treatment[] {
  const scored: { treatment: Treatment; score: number }[] = [];

  for (const t of TREATMENTS) {
    let score = 0;
    const titleLower = t.title.toLowerCase();

    if (lower.includes(titleLower)) score += 100;
    if (lower.includes(t.slug.replace(/-/g, " "))) score += 80;

    const aliases = SLUG_SYNONYMS[t.slug] || [];
    for (const alias of aliases) {
      if (lower.includes(alias)) {
        score += alias.includes(" ") ? 65 : 40;
      }
    }

    // Check title words (>= 4 chars)
    for (const word of titleLower.split(/[^a-z0-9]+/)) {
      if (word.length >= 4 && lower.includes(word)) {
        score += 12;
      }
    }

    if (score > 0) {
      scored.push({ treatment: t, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((s) => s.treatment);
}

export function generateBotReply(rawInput: string, pathname = "/"): ChatMessage {
  const text = rawInput.trim();
  const lower = text.toLowerCase();
  const timestamp = nowTime();

  // 1. Emergency Red-Flag Shield
  if (EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      id: makeMsgId("emerg"),
      role: "bot",
      isEmergency: true,
      text: `⚠️ URGENT MEDICAL WARNING\n\nWhat you described may require immediate hospital evaluation. ${CLINIC_INFO.emergencyNotice}\n\nHomeopathy must never delay emergency medical care or specialist intervention.`,
      timestamp,
      card: {
        title: "Emergency Care Action",
        badge: "Urgent Safety Advice",
        bullets: [
          "Visit your nearest hospital Emergency Room (ER) immediately.",
          "Do not wait for an outpatient or online consultation slot.",
          "Never discontinue prescribed emergency medicines without clinician advice.",
        ],
        linkHref: "/treatments",
        linkLabel: "Browse Safety Red-Flag Guides",
      },
      quickReplies: ["Clinic Timings & Address", "Book Non-Urgent Follow-Up"],
    };
  }

  // 2. Interactive Appointment Booking Intent
  if (
    /\b(book|appointment|slot|schedule|consult|booking|reserve)\b/.test(lower) ||
    lower.includes("appointment chahiye") ||
    lower.includes("book appointment") ||
    lower.includes("book consult")
  ) {
    return {
      id: makeMsgId("book"),
      role: "bot",
      text: "I can help schedule your private consultation right here. Please pick your preferred consultation mode, time slot, and enter your details below—then send directly to Dr. Noor ul Qamar's WhatsApp.",
      timestamp,
      startBookingFlow: true,
      quickReplies: ["Online Consultation Info", "Clinic Timings & Address"],
    };
  }

  // 3. Greetings
  if (/^(hi|hello|hey|salam|assalam|aoa|asalam|good morning|good evening)[!.\s]*$/i.test(text)) {
    return {
      id: makeMsgId("greet"),
      role: "bot",
      text: "Walaikum Assalam! How can I assist you today? You can ask about any symptom (e.g. PCOS, hair fall, acne, acidity, BPH, migraines), ask about clinic timings/fees, or book an appointment.",
      timestamp,
      quickReplies: [
        "Book Appointment",
        "Women's Health & PCOS",
        "Men's Health (Confidential)",
        "Hair & Skin Care",
        "Clinic Timings & Address",
      ],
    };
  }

  // 4. Broad Category / Wing Intents
  if (lower === "women's health & pcos" || lower.includes("women's health") || lower.includes("womens health")) {
    return {
      id: makeMsgId("womens"),
      role: "bot",
      text: "Dr. Noor ul Qamar runs a dedicated, 100% confidential Women’s Health & Fertility Wing supporting PCOS, irregular cycles, thyroid balance, low AMH, fibroids, endometriosis, and IVF/IUI companion care.",
      timestamp,
      card: {
        title: "Women’s Health & Fertility Wing",
        badge: "Confidential Care",
        subtitle: "10 Years Experience • Lahore & Worldwide Online",
        bullets: [
          "PCOS & hormonal cycle synchronization",
          "Low AMH, fertility & IVF/IUI companion guidance",
          "Clear gynaecological red-flag safety guidelines",
        ],
        linkHref: "/womens-health",
        linkLabel: "Open Women’s Health Wing",
      },
      whatsappUrl: `https://wa.me/${CLINIC_INFO.whatsapp}?text=${encodeURIComponent("Hello Dr. Noor ul Qamar, I would like to book a private Women's Health consultation.")}`,
      whatsappLabel: "Private WhatsApp Enquiry",
      quickReplies: ["Tell me about PCOS", "Irregular Periods", "Book Appointment"],
    };
  }

  if (lower === "men's health (confidential)" || lower.includes("men's health") || lower.includes("mens health")) {
    return {
      id: makeMsgId("mens"),
      role: "bot",
      text: "All Men’s Health consultations are 100% private and free from synthetic stimulants or steroids. Dr. Noor ul Qamar addresses performance anxiety, vascular stamina (ED), premature ejaculation (PE), and prostate enlargement (BPH).",
      timestamp,
      card: {
        title: "Men’s Health & Urology Care",
        badge: "100% Private",
        subtitle: "Zero Synthetic Stimulants • Evidence-Informed",
        bullets: [
          "Erectile Dysfunction & Circulatory Stamina",
          "Premature Ejaculation & Nervous Control",
          "Prostate Enlargement (BPH) & Nighttime Urination",
        ],
        linkHref: "/mens-health",
        linkLabel: "Open Men’s Health Wing",
      },
      whatsappUrl: `https://wa.me/${CLINIC_INFO.whatsapp}?text=${encodeURIComponent("Hello Dr. Noor ul Qamar, I would like to book a private Men's Health consultation.")}`,
      whatsappLabel: "Private WhatsApp Enquiry",
      quickReplies: ["Tell me about BPH Prostate", "Erectile Dysfunction", "Book Appointment"],
    };
  }

  if (lower === "hair & skin care" || lower.includes("hair and skin")) {
    return {
      id: makeMsgId("hs"),
      role: "bot",
      text: "For Skin & Hair concerns, Dr. Noor ul Qamar conducts a detailed root-cause review covering thyroid, anaemia/ferritin, stress, digestion, and dermatological triggers—alongside photos reviewed privately on WhatsApp.",
      timestamp,
      card: {
        title: "Skin & Hair Clinical Support",
        badge: "Root-Cause Review",
        bullets: [
          "Hair Loss, Alopecia Areata & Dandruff",
          "Acne, Eczema, Psoriasis, Melasma & Vitiligo",
          "Hair Care & Skin Wellness Supportive Kits",
        ],
        linkHref: "/treatments?category=Skin+%26+Hair",
        linkLabel: "View Skin & Hair Directory",
      },
      quickReplies: ["Hair Loss", "Acne / Pimples", "Disease Kits", "Book Appointment"],
    };
  }

  // 5. Disease Kits
  if (lower.includes("kit") || lower.includes("kits") || lower.includes("package")) {
    const matchedKit = DISEASE_KITS.find((k) =>
      lower.includes(k.title.split(" ")[0].toLowerCase()) || lower.includes(k.slug)
    );
    if (matchedKit) {
      return {
        id: makeMsgId("kit"),
        role: "bot",
        text: `${matchedKit.title}: ${matchedKit.description}\n\n${matchedKit.consultationNote}`,
        timestamp,
        card: {
          title: matchedKit.title,
          badge: matchedKit.badge,
          subtitle: matchedKit.subtitle,
          bullets: matchedKit.designedToSupport.slice(0, 3),
          linkHref: "/disease-kits",
          linkLabel: "View All 6 Disease Kits",
        },
        whatsappUrl: `https://wa.me/${CLINIC_INFO.whatsapp}?text=${encodeURIComponent(`Hello Dr. Noor ul Qamar, I would like to enquire about the ${matchedKit.title}.`)}`,
        whatsappLabel: `Enquire About ${matchedKit.title}`,
        quickReplies: ["Book Appointment", "All Disease Kits", "Shipping & Delivery"],
      };
    }

    return {
      id: makeMsgId("kits"),
      role: "bot",
      text: "We offer 6 specialized supportive disease kits (Hair Care, Skin Wellness, PCOS Wellness, Digestive Wellness, Respiratory Care, and Joint Care). Every kit requires a brief physician review before dispensing.",
      timestamp,
      card: {
        title: "6 Physician-Guided Disease Kits",
        badge: "Consultation Required",
        bullets: DISEASE_KITS.map((k) => `${k.title} — ${k.subtitle}`).slice(0, 4),
        linkHref: "/disease-kits",
        linkLabel: "Explore All 6 Disease Kits",
      },
      quickReplies: ["Hair Care Kit", "PCOS Kit", "Skin Wellness Kit", "Book Appointment"],
    };
  }

  // 6. Specific Condition & Symptom Matching (66 Conditions + Roman Urdu)
  const matchedTreatments = findMatchingTreatments(lower);
  if (matchedTreatments.length > 0) {
    const primary = matchedTreatments[0];
    const overview = CONDITION_OVERVIEWS[primary.slug];
    const whatIs = overview ? overview.whatIs : primary.shortDescription;
    const redFlag =
      overview?.urgentCareRedFlags?.[0] || primary.whenToSeekUrgentCare?.[0];

    return {
      id: makeMsgId("cond"),
      role: "bot",
      text: `${primary.title}\n\n${whatIs}${
        redFlag ? `\n\nWhen to seek urgent care: ${redFlag}` : ""
      }\n\nNote: Individualised homeopathic consultations support your overall wellbeing alongside standard physician care and never replace prescribed medicines or emergency attention.`,
      timestamp,
      card: {
        title: primary.title,
        badge: primary.category,
        subtitle: "Evidence-Based Condition Guide",
        bullets: primary.commonConcerns.slice(0, 3),
        linkHref: `/treatments/${primary.slug}`,
        linkLabel: `Read Full ${primary.title.split("(")[0].trim()} Guide`,
      },
      whatsappUrl: getWhatsAppBookingUrl({
        concern: `Consultation enquiry regarding: ${primary.title}`,
      }),
      whatsappLabel: `Consult About ${primary.title.split("(")[0].trim()}`,
      quickReplies: [
        "Book Appointment",
        ...(matchedTreatments[1] ? [matchedTreatments[1].title.split("(")[0].trim()] : []),
        "Continue Prescribed Meds?",
        "Online Consultation Info",
      ],
    };
  }

  // 7. Clinic Timings / Address / Map
  if (
    lower.includes("time") ||
    lower.includes("timing") ||
    lower.includes("hour") ||
    lower.includes("open") ||
    lower.includes("address") ||
    lower.includes("location") ||
    lower.includes("where") ||
    lower.includes("lahore") ||
    lower.includes("map") ||
    lower.includes("waqt") ||
    lower.includes("kahan") ||
    lower.includes("kidhar")
  ) {
    return {
      id: makeMsgId("clinic"),
      role: "bot",
      text: `Clinic Timings: ${CLINIC_INFO.consultationDays}\nAddress: ${CLINIC_INFO.address}\nPhone / WhatsApp: ${CLINIC_INFO.phoneFormatted}\n\nBoth in-clinic visits in Lahore and worldwide online WhatsApp consultations run by appointment during these hours.`,
      timestamp,
      card: {
        title: CLINIC_INFO.brandName,
        badge: "Timings & Location",
        bullets: [
          `Hours: ${CLINIC_INFO.clinicTimings} (Mon – Sat)`,
          `Clinic: ${CLINIC_INFO.address}`,
          `Call / WhatsApp: ${CLINIC_INFO.phone}`,
        ],
        linkHref: CLINIC_INFO.googleMapsDirectionsUrl,
        linkLabel: "Open Google Maps Directions",
        external: true,
      },
      quickReplies: ["Book Appointment", "Online Consultation Info", "Call / WhatsApp"],
    };
  }

  // 8. Online Consultation / Courier / Reports
  if (
    lower.includes("online") ||
    lower.includes("video") ||
    lower.includes("whatsapp") ||
    lower.includes("abroad") ||
    lower.includes("uk") ||
    lower.includes("usa") ||
    lower.includes("dubai") ||
    lower.includes("delivery") ||
    lower.includes("courier") ||
    lower.includes("ship") ||
    lower.includes("report")
  ) {
    return {
      id: makeMsgId("online"),
      role: "bot",
      text: `${FAQS[1].answer}\n\nBefore your call, it helps to share recent blood tests, ultrasound reports, current medication names, and clear photos (for skin/hair concerns).`,
      timestamp,
      card: {
        title: "Online WhatsApp Consultation Process",
        badge: "Worldwide Service",
        bullets: [
          "25–45 min initial case-taking via WhatsApp audio or video",
          "Share lab reports, scans, or photos confidentially",
          "Doorstep remedy courier dispatch after doctor review",
        ],
        linkHref: "/contact",
        linkLabel: "View Contact & Directions",
      },
      whatsappUrl: CLINIC_INFO.whatsappDefaultUrl,
      whatsappLabel: "Start WhatsApp Chat",
      quickReplies: ["Book Appointment", "Clinic Timings & Address", "Continue Prescribed Meds?"],
    };
  }

  // 9. Medication Safety / Fees / Guarantees / Doctor Profile
  if (
    lower.includes("med") ||
    lower.includes("stop") ||
    lower.includes("side effect") ||
    lower.includes("safe") ||
    lower.includes("allopathic") ||
    lower.includes("continue")
  ) {
    return {
      id: makeMsgId("safety"),
      role: "bot",
      text: `${FAQS[2].answer}\n\n${FAQS[8].answer}`,
      timestamp,
      quickReplies: ["Book Appointment", "First Consultation Duration", "Cure Guarantees?"],
    };
  }

  if (
    lower.includes("fee") ||
    lower.includes("fees") ||
    lower.includes("price") ||
    lower.includes("cost") ||
    lower.includes("charges") ||
    lower.includes("fess") ||
    lower.includes("kitna")
  ) {
    return {
      id: makeMsgId("fee"),
      role: "bot",
      text: `Consultation fee, 30-day remedy kit charges, and city/international courier rates depend on case complexity and location. Initial consultations last 25–45 minutes.\n\nPlease message our clinic WhatsApp desk (${CLINIC_INFO.phone}) for exact current consultation & courier details.`,
      timestamp,
      whatsappUrl: `https://wa.me/${CLINIC_INFO.whatsapp}?text=${encodeURIComponent("Hello Dr. Noor ul Qamar, please share your current consultation fee and slot timings.")}`,
      whatsappLabel: "Ask Fee & Slots on WhatsApp",
      quickReplies: ["Book Appointment", "Online Consultation Info", "Clinic Timings & Address"],
    };
  }

  if (lower.includes("guarantee") || lower.includes("permanent") || lower.includes("how long")) {
    return {
      id: makeMsgId("ethics"),
      role: "bot",
      text: `${FAQS[9].answer}\n\nInitial case-taking takes 25–45 minutes, with follow-ups every 3–5 weeks depending on chronicity.`,
      timestamp,
      quickReplies: ["Book Appointment", "Continue Prescribed Meds?"],
    };
  }

  if (lower.includes("doctor") || lower.includes("noor") || lower.includes("qualification") || lower.includes("about")) {
    return {
      id: makeMsgId("doc"),
      role: "bot",
      text: `${CLINIC_INFO.doctorName} (${CLINIC_INFO.qualifications}) brings 10 years of clinical homeopathic experience in Lahore and online worldwide, specializing in women’s health, men’s wellness, skin, hair, digestive, and joint care.`,
      timestamp,
      card: {
        title: CLINIC_INFO.doctorName,
        badge: CLINIC_INFO.qualifications,
        subtitle: "10 Years Clinical Experience • Lahore & Online",
        linkHref: "/about",
        linkLabel: "Read Full Doctor Profile",
      },
      quickReplies: ["Book Appointment", "Clinic Timings & Address", "Women's Health & PCOS"],
    };
  }

  if (lower.includes("duration") || lower.includes("first consultation")) {
    return {
      id: makeMsgId("dur"),
      role: "bot",
      text: `${FAQS[0].answer}`,
      timestamp,
      quickReplies: ["Book Appointment", "Online Consultation Info"],
    };
  }

  // 10. Context-Aware Smart Fallback
  const pageHint = pathname.includes("/treatments/") ? "this condition or another health concern" : "any health concern";
  return {
    id: makeMsgId("fallback"),
    role: "bot",
    text: `Thank you for your message regarding "${text}".\n\nI can provide accurate guidance on 101 clinical conditions (including PCOS, Hair Loss, Warts, Urticaria, Acne, Acidity, Cervical Spondylosis, Sciatica, Migraine, BPH, ED), clinic timings, or prepare an appointment with Dr. Noor ul Qamar—or connect you directly on WhatsApp.`,
    timestamp,
    card: {
      title: `Explore All 101 Conditions`,
      badge: "Clinical Directory",
      subtitle: `Ask about ${pageHint} or browse conditions`,
      linkHref: "/treatments",
      linkLabel: "Browse 101 Treatments",
    },
    whatsappUrl: getWhatsAppBookingUrl({ concern: text }),
    whatsappLabel: "Ask Dr. Noor on WhatsApp",
    quickReplies: [
      "Book Appointment",
      "Women's Health & PCOS",
      "Men's Health (Confidential)",
      "Clinic Timings & Address",
    ],
  };
}
