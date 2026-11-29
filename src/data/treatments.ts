export type TreatmentCategory =
  | "Women's Health"
  | "Skin & Hair"
  | "Digestive Health"
  | "Respiratory Health"
  | "Joint & Pain Care"
  | "Men's Health"
  | "Child Health"
  | "General Wellness";

export interface TreatmentFAQ {
  question: string;
  answer: string;
}

export interface Treatment {
  slug: string;
  title: string;
  category: TreatmentCategory;
  shortDescription: string;
  commonConcerns: string[];
  howConsultationWorks: {
    step: string;
    description: string;
  }[];
  whenToSeekUrgentCare: string[];
  faqs: TreatmentFAQ[];
  metaDescription: string;
  featured?: boolean;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  supportingImage?: string;
  supportingImageAlt?: string;
  supportingImageCaption?: string;
}

export function getTreatmentPrimaryImage(slug: string): string {
  return `/images/treatments/${slug}-primary.webp`;
}

export function getTreatmentSecondaryImage(slug: string): string {
  return `/images/treatments/${slug}-secondary.webp`;
}

export function getCategoryImageUrl(slug: string): string {
  return `/images/categories/${slug}.webp`;
}

export const TREATMENT_CATEGORIES: {
  name: TreatmentCategory;
  slug: string;
  description: string;
  iconName: string;
}[] = [
  {
    name: "Women's Health",
    slug: "womens-health",
    description: "Supportive homeopathic care for PCOS, menstrual irregularities, fertility wellbeing, and hormonal balance.",
    iconName: "HeartHandshake",
  },
  {
    name: "Skin & Hair",
    slug: "skin-and-hair",
    description: "Holistic constitutional management for acne, eczema, psoriasis, alopecia, and chronic dermatological concerns.",
    iconName: "Sparkles",
  },
  {
    name: "Digestive Health",
    slug: "digestive-health",
    description: "Individualized support for acidity, IBS, chronic constipation, ulcerative colitis, and digestive system harmony.",
    iconName: "Activity",
  },
  {
    name: "Respiratory Health",
    slug: "respiratory-health",
    description: "Gentle therapies for allergic rhinitis, asthma support, chronic sinusitis, bronchitis, and seasonal sensitivities.",
    iconName: "Wind",
  },
  {
    name: "Joint & Pain Care",
    slug: "joint-and-pain-care",
    description: "Care plans for osteoarthritis, sciatica, back ache, gout, and systemic musculoskeletal stiffness.",
    iconName: "Bone",
  },
  {
    name: "Men's Health",
    slug: "mens-health",
    description: "Confidential and empathetic consultations for vitality, prostate wellness, and stress-induced concerns.",
    iconName: "Shield",
  },
  {
    name: "Child Health",
    slug: "child-health",
    description: "Gentle, non-invasive homeopathic care for pediatric recurrent colds, teething, digestion, and immunity support.",
    iconName: "Smile",
  },
  {
    name: "General Wellness",
    slug: "general-wellness",
    description: "Whole-person lifestyle and homeopathic constitutional support for sleep, anxiety, metabolic vitality, and fatigue.",
    iconName: "Sun",
  },
];

export const TREATMENTS: Treatment[] = [
  // --- SKIN & HAIR ---
  {
    slug: "hair-loss",
    title: "Hair Loss",
    category: "Skin & Hair",
    featured: true,
    shortDescription: "Personalized constitutional evaluation to address excessive shedding, hormonal triggers, and scalp vitality.",
    commonConcerns: [
      "Diffuse thinning across the crown and parting",
      "Post-illness or post-partum sudden hair shedding (telogen effluvium)",
      "Receding hairline or genetic thinning tendencies",
      "Nutritional, stress, or thyroid-related hair fall",
    ],
    howConsultationWorks: [
      { step: "Detailed Hair & Scalp History", description: "Reviewing onset timeline, family history, blood work (iron, ferritin, thyroid, vitamins), and previous treatments." },
      { step: "Constitutional Profiling", description: "Evaluating stress levels, dietary patterns, sleep quality, and systemic vitality factors." },
      { step: "Individualized Remedy Prescription", description: "Selecting precise homeopathic remedies matching your overall constitution rather than generic hair oils." },
      { step: "Progressive Monitoring", description: "Scheduled follow-ups every 4-6 weeks to observe hair root strength, density improvements, and systemic wellness." },
    ],
    whenToSeekUrgentCare: [
      "Rapid total body hair shedding accompanied by systemic rash or severe fatigue",
      "Infected, crusting, or painful scalp lesions with active purulent discharge",
      "Suspected acute autoimmune flares requiring urgent dermatological biopsy",
    ],
    faqs: [
      { question: "How long does it take to see positive changes in hair fall?", answer: "Hair growth cycles take time. Patients typically observe a reduction in active shedding within 6 to 8 weeks, followed by gradual texture and density improvement over 3 to 6 months." },
      { question: "Do I need to stop minoxidil or prescribed topical treatments?", answer: "No. You should never stop prescribed medical treatments abruptly without discussing it with your dermatologist. Homeopathic care can be integrated safely alongside your current regimen." },
      { question: "Are homeopathic remedies safe for hair fall?", answer: "Yes, constitutional homeopathic remedies are ultra-diluted, non-toxic, and free from synthetic hormone disruptors when prescribed by a qualified homeopath." },
    ],
    metaDescription: "Consult Dr. Noor ul Qamar in Lahore for thoughtful homeopathic hair loss care. Natural, constitutional support for shedding and scalp wellness.",
  },
  {
    slug: "alopecia-areata",
    title: "Alopecia Areata",
    category: "Skin & Hair",
    shortDescription: "Gentle autoimmune and constitutional support addressing circular bald patches and immune balance.",
    commonConcerns: [
      "Sudden onset of round, smooth bald patches on the scalp or beard",
      "Enlarging patches with exclamation mark hairs at the periphery",
      "Emotional stress triggering cyclical patch formation",
    ],
    howConsultationWorks: [
      { step: "Immune & Emotional Assessment", description: "Assessing acute emotional triggers, grief, shock, or metabolic shifts preceding hair patch appearance." },
      { step: "Scalp Surface Mapping", description: "Documenting patch size, active follicular margins, and presence of peach fuzz or regrowth." },
      { step: "Deep Constitutional Selection", description: "Targeting internal immune equilibrium through personalized constitutional homeopathy." },
      { step: "Regular Photographic Follow-up", description: "Tracking follicular repigmentation and fine hair progression across months." },
    ],
    whenToSeekUrgentCare: [
      "Rapid progression to Alopecia Totalis (entire scalp) or Universalis (entire body)",
      "Associated nail pitting or severe autoimmune symptoms (joint inflammation, extreme weakness)",
    ],
    faqs: [
      { question: "Can homeopathy help autoimmune patch hair loss?", answer: "Homeopathy works holistically to support your body's self-regulatory immune mechanisms and manage underlying nervous stress that often correlates with autoimmune flare-ups." },
      { question: "Can I receive online consultations for alopecia?", answer: "Yes. High-resolution photographs along with a thorough video or audio case intake allow Dr. Noor ul Qamar to assess your condition effectively." },
    ],
    metaDescription: "Homeopathic support for alopecia areata with Dr. Noor ul Qamar, Lahore. Gentle immune-supportive care for circular bald patches.",
  },
  {
    slug: "dandruff-scalp-concerns",
    title: "Dandruff & Scalp Concerns",
    category: "Skin & Hair",
    shortDescription: "Individualized remedies addressing seborrhoeic scales, stubborn flaking, redness, and scalp irritation.",
    commonConcerns: [
      "Persistent greasy or dry white flakes that return after medicated shampoos",
      "Scalp itching, redness, burning sensations, and soreness",
      "Aggravation during seasonal transitions or high-stress periods",
    ],
    howConsultationWorks: [
      { step: "Scalp Sebaceous Evaluation", description: "Distinguishing between dry pityriasis and oily seborrhoeic dermatitis with microbial overgrowth tendencies." },
      { step: "Modality Mapping", description: "Noting aggravating factors (humidity, cold air, dietary sugars, specific hair oils)." },
      { step: "Targeted Constitutional Remedy", description: "Prescribing deep-acting natural remedies to restore the scalp's microbiome balance." },
      { step: "Gentle Hair Care Guidance", description: "Advising on mild, sulfate-free washing habits that protect the scalp barrier." },
    ],
    whenToSeekUrgentCare: [
      "Spreading facial or eyelid swelling, intense pain, or oozing yellow crusts",
      "High fever accompanied by tender cervical lymph node swelling",
    ],
    faqs: [
      { question: "Why does my dandruff keep returning?", answer: "Dandruff is frequently tied to constitutional sebaceous balance and internal immunity rather than external hygiene alone. Homeopathy addresses internal susceptibility." },
      { question: "Can I continue anti-fungal shampoos during treatment?", answer: "Yes, you may use gentle maintenance washes as recommended by your primary doctor while constitutional remedies work internally." },
    ],
    metaDescription: "Long-term relief from chronic dandruff and seborrhoeic scalp concerns through constitutional homeopathy with Dr. Noor ul Qamar.",
  },
  {
    slug: "acne",
    title: "Acne",
    category: "Skin & Hair",
    featured: true,
    shortDescription: "Holistic care for adolescent, hormonal, cystic, and adult acne focusing on systemic purification and balance.",
    commonConcerns: [
      "Painful, deep cystic nodules on jawline, cheeks, and back",
      "Premenstrual breakouts and hormonal flare-ups",
      "Persistent post-inflammatory erythema and scarring",
      "Excessive sebum production with blackheads and whiteheads",
    ],
    howConsultationWorks: [
      { step: "Hormonal & Digestive Review", description: "Connecting skin breakouts to gut motility, liver processing, menstrual regularity, and dietary sensitivities." },
      { step: "Lesion Characterization", description: "Careful differentiation of papular, pustular, comedonal, and nodulocystic presentations." },
      { step: "Constitutional Remedy Matching", description: "Selecting remedies that stimulate natural drainage and calm cutaneous inflammation." },
      { step: "Long-Term Skin Barrier Support", description: "Minimizing harsh topicals that strip the skin barrier while supporting clear complexion." },
    ],
    whenToSeekUrgentCare: [
      "Severe cellulitis of the face with rapidly spreading redness, warmth, and high fever",
      "Sudden painful facial swelling near the eyes or cavernous sinus area",
    ],
    faqs: [
      { question: "Does homeopathy offer an alternative to strong medications like isotretinoin?", answer: "Homeopathy offers a gentle, non-toxic option especially suited for mild to moderate and hormonal acne. For extremely severe scarring cystic acne, we collaborate respectfully with dermatological advice." },
      { question: "How does diet relate to acne in homeopathy?", answer: "Diet is an integral part of case taking. We guide patients on identifying personal food triggers while treating internal metabolic vitality." },
    ],
    metaDescription: "Gentle, non-toxic homeopathic acne treatment in Lahore by Dr. Noor ul Qamar. Hormonal and cystic acne care with 10 years experience.",
  },
  {
    slug: "eczema",
    title: "Eczema",
    category: "Skin & Hair",
    shortDescription: "Gentle constitutional treatment for atopic dermatitis, dry itchy patches, and skin barrier sensitivity.",
    commonConcerns: [
      "Intense nocturnal itching leading to lichenification and sleep disruption",
      "Dry, cracked, erythematous patches on flexural folds (elbows, knees, neck)",
      "Frequent flare-ups triggered by sweat, wool, soaps, or seasonal dryness",
    ],
    howConsultationWorks: [
      { step: "Atopic Diathesis Exploration", description: "Reviewing personal and familial history of asthma, allergic rhinitis, and cutaneous sensitivity." },
      { step: "Itch & Moisture Modalities", description: "Determining whether complaints worsen with cold, warmth, water exposure, or nighttime." },
      { step: "Non-Suppressant Remedy Selection", description: "Providing gentle homeopathic remedies that soothe the skin from within without suppression." },
      { step: "Barrier Preservation Strategy", description: "Guiding non-irritating emollient application and environmental allergen reduction." },
    ],
    whenToSeekUrgentCare: [
      "Signs of secondary bacterial infection (honey-colored crusts, oozing pus, cellulitis)",
      "Eczema herpeticum (painful blister clusters with fever), which is a medical emergency",
    ],
    faqs: [
      { question: "Can I use moisturizers while taking homeopathic remedies?", answer: "Absolutely. Maintaining a healthy external skin barrier with plain, fragrance-free emollients is vital for eczema patients." },
      { question: "Will homeopathy cause an initial aggravation?", answer: "In experienced hands with proper dosage adjustment, severe aggravations are rare. We start conservatively to ensure gentle relief." },
    ],
    metaDescription: "Constitutional homeopathic care for chronic eczema and atopic dermatitis with Dr. Noor ul Qamar, Lahore. Calm itchy, dry skin naturally.",
  },
  {
    slug: "psoriasis",
    title: "Psoriasis",
    category: "Skin & Hair",
    shortDescription: "Long-term constitutional management for plaque psoriasis, guttate flares, and scaling skin conditions.",
    commonConcerns: [
      "Thick, silvery-scaled erythematous plaques on elbows, knees, scalp, or lumbosacral region",
      "Painful cracking, bleeding, and localized pruritus",
      "Joint stiffness or aches accompanying skin flares (psoriatic arthritis risk)",
      "Emotional stress triggering sudden flare-ups",
    ],
    howConsultationWorks: [
      { step: "Systemic Immune Mapping", description: "Evaluating metabolic health, stress load, previous corticosteroid usage, and family history." },
      { step: "Plaque Quality & Distribution", description: "Assessing plaque thickness, Auspitz sign history, and seasonal variations." },
      { step: "Deep Constitutional Selection", description: "Administering individualized remedies that moderate cellular hyperproliferation." },
      { step: "Joint & Skin Co-Monitoring", description: "Regular screening for peripheral joint stiffness alongside dermatological tracking." },
    ],
    whenToSeekUrgentCare: [
      "Erythrodermic psoriasis covering more than 90% of the body surface with chills and fluid loss",
      "Generalized pustular psoriasis with widespread sterile pustules and high fever",
    ],
    faqs: [
      { question: "Can psoriasis be managed long-term with homeopathy?", answer: "Psoriasis is a chronic systemic condition. Homeopathy aims to reduce the severity and frequency of flare-ups, soothe itching, and prolong remission periods." },
      { question: "Should I stop my immunosuppressant medications?", answer: "No. Never stop biologics, methotrexate, or topical steroids without the explicit guidance of your prescribing rheumatologist or dermatologist." },
    ],
    metaDescription: "Psoriasis constitutional care with Dr. Noor ul Qamar Homeopathy Care, Lahore. Long-term management of silvery plaques and skin comfort.",
  },
  {
    slug: "skin-allergy",
    title: "Skin Allergy",
    category: "Skin & Hair",
    shortDescription: "Constitutional remedies for acute and chronic urticaria, contact dermatitis, and histamine reactivity.",
    commonConcerns: [
      "Sudden raised, red, warm wheals (hives) that shift locations rapidly",
      "Intense prickling, burning, and itching sensations",
      "Reactions triggered by temperature changes, pressure, foods, or emotional stress",
    ],
    howConsultationWorks: [
      { step: "Trigger Identification", description: "Reviewing food journals, medications, soaps, thermal triggers (cold/heat), and stress patterns." },
      { step: "Symptom Modality Profile", description: "Noting whether bathing, cool air, warmth, or pressure alleviates or worsens the wheals." },
      { step: "Individualized Prescription", description: "Selecting remedies aimed at desensitizing hyper-reactive cutaneous histamine response." },
      { step: "Reactivity Tapering Follow-up", description: "Monitoring reduction in flare frequency and antihistamine dependence over time." },
    ],
    whenToSeekUrgentCare: [
      "Swelling of the lips, tongue, throat, or difficulty breathing (Anaphylaxis is an immediate 911/ER emergency)",
      "Dizziness, lightheadedness, or sudden drop in blood pressure during a flare",
    ],
    faqs: [
      { question: "Can homeopathy help chronic hives that last for months?", answer: "Yes, chronic spontaneous urticaria is one of the conditions where constitutional homeopathy often provides substantial long-term stabilization." },
    ],
    metaDescription: "Holistic skin allergy and urticaria treatment in Lahore by Dr. Noor ul Qamar. Natural desensitization for chronic hives and itching.",
  },
  {
    slug: "lichen-planus",
    title: "Lichen Planus",
    category: "Skin & Hair",
    shortDescription: "Careful constitutional support for pruritic, polygonal, violaceous papules on skin and oral mucosa.",
    commonConcerns: [
      "Intensely itchy, flat-topped purple papules on wrists, ankles, and lumbar area",
      "Lacy white Wickham striae in the mouth or painful erosive oral lesions",
      "Post-inflammatory hyperpigmentation persisting after lesions resolve",
    ],
    howConsultationWorks: [
      { step: "Cutaneous & Mucosal Inspection", description: "Differentiating between cutaneous, oral, hypertrophic, and follicular presentations." },
      { step: "Constitutional Case Taking", description: "Exploring liver vitality, past pharmaceutical exposures, and chronic psychological stress." },
      { step: "Soothing Remedy Selection", description: "Prescribing gentle remedies to arrest active papule formation and relieve pruritus." },
      { step: "Periodic Oral Surveillance", description: "Advising regular dental checks for oral lichen planus alongside homeopathic care." },
    ],
    whenToSeekUrgentCare: [
      "Severe oral ulcerations preventing adequate oral fluid and nutrition intake",
      "Rapidly ulcerating or non-healing oral lesions requiring specialist biopsy",
    ],
    faqs: [
      { question: "Is Lichen Planus contagious?", answer: "No, Lichen Planus is an inflammatory condition and is completely non-contagious. Homeopathy focuses on restoring internal harmony." },
    ],
    metaDescription: "Lichen Planus care with Dr. Noor ul Qamar, Lahore. Soothing constitutional care for itchy violaceous papules and oral lesions.",
  },
  {
    slug: "vitiligo",
    title: "Vitiligo",
    category: "Skin & Hair",
    shortDescription: "Supportive constitutional approach addressing depigmented macules and melanocyte vitality.",
    commonConcerns: [
      "Milky-white macules appearing symmetrically on hands, face, or periorificial areas",
      "Spreading patches following physical trauma or severe emotional stress (Koebner phenomenon)",
      "Psychological distress and social self-consciousness",
    ],
    howConsultationWorks: [
      { step: "Patch Activity Assessment", description: "Determining whether patches are active, spreading, or stable, and reviewing family history of thyroid or vitiligo." },
      { step: "Deep Constitutional Formulation", description: "Targeting internal immune stability and metabolic balance to halt active depigmentation." },
      { step: "Repigmentation Tracking", description: "Monitoring perifollicular repigmentation islands over a structured 6-to-12-month period." },
      { step: "Sun Protection & Mental Wellness Support", description: "Guiding safe sun habits and providing compassionate emotional support." },
    ],
    whenToSeekUrgentCare: [
      "Rapidly spreading lesions accompanied by severe sunburn or blistering on depigmented skin",
    ],
    faqs: [
      { question: "Does homeopathy promise 100% cure for vitiligo?", answer: "Responsible practitioners do not promise guaranteed repigmentation. Homeopathy aims to stabilize active spread and encourage natural repigmentation where viable melanocytes remain." },
    ],
    metaDescription: "Thoughtful vitiligo care in Lahore with Dr. Noor ul Qamar. Constitutional support to stabilize patches and encourage healthy pigmentation.",
  },
  {
    slug: "hyperpigmentation-melasma",
    title: "Hyperpigmentation / Melasma",
    category: "Skin & Hair",
    shortDescription: "Gentle internal therapies for hormonal pigmentation, dark patches, and sun-induced melasma.",
    commonConcerns: [
      "Symmetrical brown or grayish patches on cheeks, bridge of nose, forehead, and upper lip",
      "Flare-ups triggered by sun exposure, pregnancy (chloasma), or oral contraceptives",
      "Rebound pigmentation after harsh chemical peels or hydroquinone creams",
    ],
    howConsultationWorks: [
      { step: "Hormonal & Lifestyle Assessment", description: "Evaluating reproductive history, thyroid health, sun habits, and previous topical usage." },
      { step: "Metabolic Harmony Remedy", description: "Selecting constitutional remedies that gently support liver detoxification and endocrine equilibrium." },
      { step: "Safe Topical Guidance", description: "Recommending broad-spectrum mineral sunscreens and gentle barrier-repair routines." },
      { step: "Gradual Tone Review", description: "Assessing fading of hyperpigmented borders over consecutive follow-up consultations." },
    ],
    whenToSeekUrgentCare: [
      "Any pigmented mole showing asymmetry, irregular borders, varied color, or diameter > 6mm (ABCDE rule for melanoma check)",
    ],
    faqs: [
      { question: "Can homeopathy lighten stubborn melasma without harsh peeling?", answer: "Yes, homeopathy approaches melasma internally by balancing hormonal pathways and cellular vitality, avoiding rebound hyperpigmentation." },
    ],
    metaDescription: "Natural melasma and hyperpigmentation care with Dr. Noor ul Qamar, Lahore. Gentle internal balancing for clear, radiant skin.",
  },

  // --- WOMEN'S HEALTH ---
  {
    slug: "pcos",
    title: "PCOS (Polycystic Ovary Syndrome)",
    category: "Women's Health",
    featured: true,
    shortDescription: "Comprehensive constitutional care addressing irregular cycles, hirsutism, insulin resistance, and ovarian vitality.",
    commonConcerns: [
      "Oligomenorrhoea or absent cycles lasting months",
      "Unwanted facial hair growth, cystic acne, and scalp hair thinning",
      "Weight gain, cravings, and difficulty managing body mass index",
      "Multiple small peripheral follicles on pelvic ultrasound scan",
    ],
    howConsultationWorks: [
      { step: "Endocrine Profile Review", description: "Reviewing ultrasound imaging, LH:FSH ratios, androgens, prolactin, fasting insulin, and thyroid panels." },
      { step: "Ovulatory Cycle Mapping", description: "Analyzing menstrual flow characteristics, PMS symptoms, and ovulation markers." },
      { step: "Constitutional Remedy Selection", description: "Prescribing deep-acting remedies that help restore natural hypothalamic-pituitary-ovarian axis rhythm." },
      { step: "Lifestyle & Metabolic Coaching", description: "Aligning gentle remedies with low-glycemic nutrition, resistance exercise, and sleep hygiene." },
    ],
    whenToSeekUrgentCare: [
      "Sudden severe unilateral pelvic pain (risk of ovarian torsion or ruptured cyst)",
      "Extremely heavy vaginal bleeding soaking through more than two maxi pads per hour for consecutive hours",
    ],
    faqs: [
      { question: "Can homeopathy regularize periods without birth control pills?", answer: "Yes. Rather than supplying synthetic hormones that induce withdrawal bleeds, constitutional homeopathy works to stimulate natural ovarian ovulatory cycles." },
      { question: "Is homeopathy helpful for PCOS-related fertility concerns?", answer: "Many patients experience improved cycle regularity and ovulation through individualized care, which is foundational for natural conception." },
    ],
    metaDescription: "Leading PCOS homeopathic doctor in Lahore, Dr. Noor ul Qamar. Natural treatment for irregular cycles, hormonal acne, and fertility support.",
  },
  {
    slug: "irregular-periods",
    title: "Irregular Periods",
    category: "Women's Health",
    shortDescription: "Individualized support for delayed, frequent, painful, or scanty menstrual cycles.",
    commonConcerns: [
      "Cycles arriving every 45 to 90 days or fluctuating unpredictably",
      "Extremely light spotting or excessively prolonged bleeding",
      "Severe premenstrual mood changes, bloating, and breast tenderness",
    ],
    howConsultationWorks: [
      { step: "Cycle Timeline Logging", description: "Documenting cycle length variability, flow volume, clot formation, and accompanying pains." },
      { step: "Stress & Endocrine Evaluation", description: "Reviewing emotional stress, travel, nutritional status, and thyroid function." },
      { step: "Regulating Homeopathic Prescription", description: "Selecting gentle remedies matching your specific hormonal rhythm and physical constitution." },
      { step: "Monthly Cycle Assessment", description: "Tracking cycle stabilization over 3 to 4 consecutive menstrual cycles." },
    ],
    whenToSeekUrgentCare: [
      "Post-menopausal vaginal bleeding or unexpected spotting after a full year without periods",
      "Severe dizziness, fainting, or pale lips accompanying unusually heavy menstrual flooding",
    ],
    faqs: [
      { question: "How many months of treatment are typically recommended?", answer: "Hormonal cycles generally require 3 to 6 months of consistent observation and tailored homeopathic care for sustainable regularity." },
    ],
    metaDescription: "Care for irregular periods with Dr. Noor ul Qamar in Lahore. Restore natural menstrual rhythm with gentle homeopathic solutions.",
  },
  {
    slug: "uterine-fibroids",
    title: "Uterine Fibroids",
    category: "Women's Health",
    shortDescription: "Supportive homeopathic care to manage heavy bleeding, pelvic pressure, and fibroid-related discomfort.",
    commonConcerns: [
      "Menorrhagia (excessive menstrual bleeding with large clots)",
      "Pelvic fullness, dull aching, and frequent urination due to bladder pressure",
      "Secondary iron-deficiency anaemia and severe exhaustion",
    ],
    howConsultationWorks: [
      { step: "Ultrasound & Pelvic Audit", description: "Reviewing fibroid dimensions (intramural, subserosal, submucosal) and endometrial thickness." },
      { step: "Haemostatic & Tonal Prescription", description: "Selecting remedies aimed at moderating blood loss and relieving pelvic congestion." },
      { step: "Iron & Vitality Strategy", description: "Supporting haematopoiesis in collaboration with dietary iron and supplementation." },
      { step: "Follow-up Pelvic Imaging", description: "Re-evaluating symptoms and periodic repeat scans to track stabilization." },
    ],
    whenToSeekUrgentCare: [
      "Acute severe pelvic pain due to fibroid torsion or red degeneration",
      "Bleeding causing acute haemodynamic compromise, palpitations, and near-syncope",
    ],
    faqs: [
      { question: "Can homeopathy melt large fibroids?", answer: "Homeopathy primarily focuses on controlling excessive bleeding, relieving pain, and halting progressive growth. Surgical assessment remains essential for very large or obstructing fibroids." },
    ],
    metaDescription: "Homeopathic management for uterine fibroid symptoms, heavy periods, and pelvic pressure with Dr. Noor ul Qamar, Lahore.",
  },
  {
    slug: "endometriosis-support",
    title: "Endometriosis Support",
    category: "Women's Health",
    shortDescription: "Comprehensive supportive care for pelvic pain, dysmenorrhoea, and inflammatory comfort.",
    commonConcerns: [
      "Debilitating menstrual cramps (dysmenorrhoea) starting days before the cycle",
      "Deep pelvic pain during intercourse (dyspareunia) or bowel movements (dyschezia)",
      "Chronic pelvic inflammation and associated fertility challenges",
    ],
    howConsultationWorks: [
      { step: "Pain Profile & Cycle Charting", description: "Documenting the exact character of pelvic pain, radiation to thighs, and analgesic usage." },
      { step: "Anti-Inflammatory Constitutional Selection", description: "Prescribing deep remedies to ease tissue congestion and lessen inflammatory spasms." },
      { step: "Holistic Gut-Pelvis Optimization", description: "Addressing coexisting bowel irritability and reducing inflammatory dietary triggers." },
      { step: "Long-Term Quality of Life Review", description: "Focusing on reducing pain scale ratings and improving daily functional capacity." },
    ],
    whenToSeekUrgentCare: [
      "Sudden unbearable pelvic pain indicating possible endometrioma rupture or appendicitis",
      "Acute intestinal obstruction with vomiting and inability to pass gas",
    ],
    faqs: [
      { question: "Can I take homeopathy alongside my prescribed pain medications?", answer: "Yes, you can safely combine supportive homeopathic remedies with prescribed analgesics or hormonal therapies." },
    ],
    metaDescription: "Compassionate homeopathic endometriosis pain support with Dr. Noor ul Qamar, Lahore. Relieve severe menstrual cramps and pelvic discomfort.",
  },
  {
    slug: "female-infertility-support",
    title: "Female Infertility Support",
    category: "Women's Health",
    featured: true,
    shortDescription: "Gentle, non-invasive constitutional support optimizing reproductive vitality and emotional wellbeing.",
    commonConcerns: [
      "Difficulty conceiving after 12+ months of regular unprotected intercourse",
      "Ovulatory dysfunction, luteal phase defect, or thin endometrial lining",
      "High emotional anxiety, stress, and societal pressure",
    ],
    howConsultationWorks: [
      { step: "Comprehensive Couple Case History", description: "Reviewing semen analysis, HSG tubal patency, AMH, prolactin, and ovulation tracking." },
      { step: "Endometrial & Ovulatory Tone", description: "Selecting constitutional homeopathic remedies to encourage healthy follicle maturation and receptive lining." },
      { step: "Stress & Mind-Body Regulation", description: "Relieving autonomic nervous tension which can impede microcirculation to reproductive organs." },
      { step: "Coordinated Timed Intercourse Guidance", description: "Providing calm, scientific guidance on fertile windows and healthy living." },
    ],
    whenToSeekUrgentCare: [
      "Positive pregnancy test with unilateral sharp pelvic pain or spotting (suspected ectopic pregnancy requires emergency ER care)",
    ],
    faqs: [
      { question: "Is homeopathic fertility support safe?", answer: "Yes, remedies are prepared from ultra-diluted natural sources and do not introduce synthetic steroids or ovarian hyperstimulation risks." },
      { question: "Does Dr. Noor ul Qamar treat both partners?", answer: "Yes. Infertility is a journey of both partners, and optimizing male semen parameters is addressed simultaneously." },
    ],
    metaDescription: "Female infertility homeopathic support in Lahore by Dr. Noor ul Qamar. Natural, holistic care for ovulation and reproductive wellbeing.",
  },
  {
    slug: "thyroid-fertility-support",
    title: "Thyroid & Fertility Support",
    category: "Women's Health",
    shortDescription: "Harmonizing subclinical thyroid imbalances that influence ovulatory cycles and implantation.",
    commonConcerns: [
      "Elevated TSH levels (above optimal fertility range of 2.5 mIU/L)",
      "High anti-TPO antibodies indicating Hashimoto's thyroiditis",
      "Persistent fatigue, cold intolerance, constipation, and sluggish metabolism",
    ],
    howConsultationWorks: [
      { step: "Full Thyroid & Antibody Panel Review", description: "Evaluating Free T3, Free T4, TSH, and thyroid autoantibodies alongside reproductive hormones." },
      { step: "Constitutional Energy Prescribing", description: "Supporting cellular metabolic activity and glandular vitality with individualized remedies." },
      { step: "L-Thyroxine Integration", description: "Collaborating with ongoing thyroid hormone replacement prescribed by endocrinologists." },
      { step: "Quarterly Biochemical Tracking", description: "Monitoring TSH stabilization and ovulatory improvements." },
    ],
    whenToSeekUrgentCare: [
      "Severe thyrotoxic crisis (racing heart > 140 bpm, high fever, agitation)",
      "Rapidly enlarging hard neck lump causing swallowing or breathing difficulty",
    ],
    faqs: [
      { question: "Should I stop taking Thyroxine?", answer: "Never stop your prescribed thyroid hormone medicine. Homeopathy is provided alongside to support overall vitality and antibody regulation." },
    ],
    metaDescription: "Thyroid and fertility homeopathic care in Lahore with Dr. Noor ul Qamar. Optimize thyroid balance for healthy conception.",
  },
  {
    slug: "unexplained-infertility-support",
    title: "Unexplained Infertility Support",
    category: "Women's Health",
    shortDescription: "Comprehensive whole-person analysis for couples with normal diagnostic tests who have not yet conceived.",
    commonConcerns: [
      "Normal semen analysis, patent fallopian tubes, and regular cycles with no conception",
      "Accumulated grief and stress from month after month of negative pregnancy tests",
      "Subtle immunological or emotional resistance patterns",
    ],
    howConsultationWorks: [
      { step: "Whole-Person Diagnostic Review", description: "Re-examining subtle metabolic markers, subclinical inflammation, and daily stress loads." },
      { step: "Constitutional Harmony Remedy", description: "Prescribing deep-acting remedies to restore holistic psychosomatic equilibrium." },
      { step: "Couples Alignment Consultation", description: "Providing emotional decompression and synchronized vitality care for both partners." },
      { step: "Natural Conception Windows", description: "Supporting timed conception in a relaxed, non-clinical psychological space." },
    ],
    whenToSeekUrgentCare: [
      "Suspected ectopic pregnancy signs (sharp one-sided pain, dizziness, brown spotting)",
    ],
    faqs: [
      { question: "What is unexplained infertility in homeopathy?", answer: "Where conventional tests find no gross structural defect, homeopathy investigates fine functional, constitutional, and autonomic imbalances that may hinder conception." },
    ],
    metaDescription: "Unexplained infertility homeopathic care in Lahore with Dr. Noor ul Qamar. Holistic psychosomatic support for couples.",
  },
  {
    slug: "recurrent-miscarriage-support",
    title: "Recurrent Miscarriage Support",
    category: "Women's Health",
    shortDescription: "Compassionate supportive care addressing uterine tone, immune balance, and emotional healing.",
    commonConcerns: [
      "History of two or more early pregnancy losses",
      "Emotional trauma, anxiety, and fear regarding future pregnancies",
      "Suspected luteal phase insufficiency or uterine receptivity issues",
    ],
    howConsultationWorks: [
      { step: "Thorough Loss Audit", description: "Reviewing karyotyping, thrombophilia panels, TORCH screen, antiphospholipid antibodies, and uterine anatomy." },
      { step: "Constitutional Pre-Conception Toning", description: "Strengthening uterine vascular tone and general maternal vitality before attempting pregnancy." },
      { step: "Early Gestational Supportive Remedies", description: "Offering gentle, non-toxic homeopathic support during the sensitive first trimester under medical supervision." },
      { step: "Empathetic Emotional Grounding", description: "Holding a safe space for psychological recovery and reassurance." },
    ],
    whenToSeekUrgentCare: [
      "Active vaginal bleeding with cramping during pregnancy (immediate hospital emergency)",
      "High fever, shivering, or foul-smelling lochia after an incomplete loss",
    ],
    faqs: [
      { question: "When should I begin homeopathic support after a miscarriage?", answer: "Beginning 3 to 6 months prior to attempting conception allows your body to rebuild systemic vitality, hormonal rhythm, and emotional resilience." },
    ],
    metaDescription: "Gentle homeopathic support for recurrent miscarriage with Dr. Noor ul Qamar, Lahore. Pre-conception toning and compassionate care.",
  },

  // --- GENERAL WELLNESS & ENDOCRINE ---
  {
    slug: "thyroid-concerns",
    title: "Thyroid Concerns",
    category: "General Wellness",
    featured: true,
    shortDescription: "Constitutional management for hypothyroidism, sluggish metabolism, chronic fatigue, and thyroid swelling.",
    commonConcerns: [
      "Unexplained weight gain, puffy face, dry skin, and hair thinning",
      "Chronic low energy, mental brain fog, and sensitivity to cold",
      "Subclinical hypothyroidism with mildly elevated TSH",
    ],
    howConsultationWorks: [
      { step: "Full Biochemical Profile Evaluation", description: "Reviewing TSH, FT3, FT4, anti-TPO antibodies, and ultrasound of the thyroid gland." },
      { step: "Constitutional Matching", description: "Prescribing deep-acting natural remedies tailored to your individual metabolic and thermal traits." },
      { step: "Safe Adjunctive Support", description: "Working smoothly alongside prescribed thyroid hormone medications." },
      { step: "Serial Laboratory Follow-up", description: "Retesting every 8-12 weeks to monitor thyroid hormone stabilization." },
    ],
    whenToSeekUrgentCare: [
      "Thyroid storm signs: sudden high fever, rapid heartbeat, extreme agitation, delirium",
      "Myxedema coma signs: severe hypothermia, slow heart rate, progressive unresponsiveness",
    ],
    faqs: [
      { question: "Can homeopathy cure hypothyroidism completely?", answer: "Homeopathy aims to optimize gland function, manage antibody-mediated inflammation in early Hashimoto's, and relieve fatigue. Replacement hormones may still be needed if thyroid tissue is fibrotic." },
    ],
    metaDescription: "Homeopathic thyroid treatment in Lahore with Dr. Noor ul Qamar. Natural constitutional care for hypothyroidism and fatigue.",
  },
  {
    slug: "goitre",
    title: "Goitre",
    category: "General Wellness",
    shortDescription: "Supportive care addressing thyroid gland enlargement, neck fullness, and hormonal equilibrium.",
    commonConcerns: [
      "Visible swelling or fullness at the base of the neck",
      "Feeling of tightness in the throat or difficulty with tight collars",
      "Associated emotional sensitivity and swallowing discomfort",
    ],
    howConsultationWorks: [
      { step: "Thyroid Ultrasound & Scan Review", description: "Distinguishing between diffuse colloid goitre, multinodular goitre, and solitary nodules." },
      { step: "Endocrine & Iodine History", description: "Checking dietary iodine intake, goitrogen exposure, and family history." },
      { step: "Glandular Tonic Prescription", description: "Prescribing homeopathic remedies suited to glandular hyper-trophy and soft tissue enlargement." },
      { step: "Size Monitoring", description: "Serial neck circumference measurements and follow-up sonography." },
    ],
    whenToSeekUrgentCare: [
      "Rapidly enlarging solitary hard nodule or hoarseness of voice (requires immediate specialist biopsy)",
      "Acute compression of trachea causing stridor or difficulty breathing",
    ],
    faqs: [
      { question: "Is surgery always needed for goitre?", answer: "Benign, diffuse non-toxic goitres that do not compromise the airway can often be managed conservatively and monitored closely with homeopathy." },
    ],
    metaDescription: "Gentle homeopathic care for thyroid goitre and neck swelling with Dr. Noor ul Qamar, Lahore.",
  },
  {
    slug: "diabetes-wellness-support",
    title: "Diabetes Wellness Support",
    category: "General Wellness",
    shortDescription: "Complementary constitutional therapies addressing fatigue, neuropathy discomfort, and metabolic vitality.",
    commonConcerns: [
      "Fluctuating blood sugar levels despite standard oral hypoglycaemic agents",
      "Numbness, tingling, or burning sensations in feet (early diabetic neuropathy)",
      "Sluggish wound healing, chronic lethargy, and post-meal drowsiness",
    ],
    howConsultationWorks: [
      { step: "Glycaemic History & HbA1c Review", description: "Assessing 3-month average glucose control, fasting insulin, and renal function markers." },
      { step: "Microvascular & Nerve Vitality", description: "Prescribing specific homeopathic remedies known to support microvascular circulation." },
      { step: "Dietary & Lifestyle Harmonization", description: "Providing practical guidance on low-glycaemic nutrition, walks, and hydration." },
      { step: "Safe Collaborative Care", description: "Ensuring you continue all medications prescribed by your endocrinologist." },
    ],
    whenToSeekUrgentCare: [
      "Diabetic Ketoacidosis (DKA) symptoms: fruity breath, vomiting, confusion, rapid deep breathing",
      "Severe hypoglycemia (blood sugar < 70 mg/dL with tremors, sweating, confusion) — take fast sugars immediately",
      "Non-healing foot ulcers showing blackening or signs of deep infection",
    ],
    faqs: [
      { question: "Can I stop my insulin or metformin?", answer: "No. Never stop conventional diabetes medications. Homeopathy acts as a supportive metabolic therapy to improve quality of life." },
    ],
    metaDescription: "Complementary homeopathic diabetes wellness in Lahore by Dr. Noor ul Qamar. Support energy, neuropathy comfort, and metabolic vitality.",
  },
  {
    slug: "high-blood-pressure-wellness-support",
    title: "High Blood Pressure Wellness Support",
    category: "General Wellness",
    shortDescription: "Constitutional lifestyle and homeopathic support for stress-related hypertension and arterial calmness.",
    commonConcerns: [
      "Elevated systolic and diastolic readings during periods of high work or family stress",
      "Occipital morning headaches, throbbing in temples, and facial flushing",
      "Restlessness, palpitations, and sleep disruption",
    ],
    howConsultationWorks: [
      { step: "Home BP Diary Analysis", description: "Reviewing morning and evening blood pressure logs, pulse rates, and lifestyle stressors." },
      { step: "Autonomic Nervous Regulation", description: "Selecting homeopathic constitutional remedies aimed at calming sympathetic nervous hyperarousal." },
      { step: "Dietary Sodium & Potassium Review", description: "Advising heart-healthy food patterns, stress-reduction techniques, and walking." },
      { step: "Stable Cardiovascular Tracking", description: "Ensuring steady blood pressure control alongside any ongoing anti-hypertensive drugs." },
    ],
    whenToSeekUrgentCare: [
      "Hypertensive crisis: Blood pressure > 180/120 mmHg with severe headache, blurred vision, or chest pain (emergency ER care required)",
    ],
    faqs: [
      { question: "Does homeopathy replace blood pressure medication?", answer: "No, patients should never stop prescribed blood pressure tablets. Homeopathy serves as an adjunctive, stress-reducing therapy." },
    ],
    metaDescription: "Supportive homeopathic care for stress hypertension with Dr. Noor ul Qamar, Lahore. Calm arterial pressure naturally.",
  },
  {
    slug: "fatty-liver",
    title: "Fatty Liver",
    category: "Digestive Health",
    shortDescription: "Individualized remedies to support hepatic lipid processing, digestive sluggishness, and right hypochondriac heaviness.",
    commonConcerns: [
      "Grade 1 or Grade 2 fatty liver (hepatic steatosis) detected on ultrasound",
      "Dull ache or fullness under the right rib cage after meals",
      "Persistent sluggish digestion, bloating, and elevated ALT/AST liver enzymes",
    ],
    howConsultationWorks: [
      { step: "Ultrasound & Liver Panel Assessment", description: "Reviewing liver ultrasound findings, SGPT/ALT, SGOT/AST, bilirubin, and lipid profiles." },
      { step: "Constitutional Hepatic Remedies", description: "Prescribing deep-acting remedies that support bile flow and hepatic lipid metabolism." },
      { step: "Nutritional Cleansing Guidance", description: "Recommending anti-inflammatory foods, minimizing refined seed oils and sugars." },
      { step: "Enzyme Retesting Follow-up", description: "Checking liver enzyme normalization every 12 to 16 weeks." },
    ],
    whenToSeekUrgentCare: [
      "Yellowing of skin or eyes (jaundice), dark tea-colored urine, and clay-colored stools",
      "Abdominal fluid accumulation (ascites) or confusion (hepatic encephalopathy)",
    ],
    faqs: [
      { question: "Can fatty liver be reversed with homeopathy and lifestyle?", answer: "Early-stage non-alcoholic fatty liver (NAFLD) is highly responsive to lifestyle adjustments combined with targeted homeopathic liver tonics." },
    ],
    metaDescription: "Homeopathic fatty liver care in Lahore with Dr. Noor ul Qamar. Natural remedies to support hepatic vitality and digestion.",
  },
  {
    slug: "hepatitis-support",
    title: "Hepatitis Support",
    category: "Digestive Health",
    shortDescription: "Supportive constitutional therapies to aid hepatic recovery, reduce fatigue, and support liver cell vitality.",
    commonConcerns: [
      "Post-viral hepatitis convalescence with persistent weakness and loss of appetite",
      "Mildly elevated transaminases following chronic viral exposure",
      "Right upper quadrant discomfort, nausea, and digestive intolerance to fatty foods",
    ],
    howConsultationWorks: [
      { step: "Viral Markers & Liver Panel Review", description: "Checking PCR viral load reports, LFTs, and ultrasound findings." },
      { step: "Convalescent Vitality Prescription", description: "Selecting gentle homeopathic remedies that invigorate appetite and liver regeneration." },
      { step: "Immune System Strengthening", description: "Building systemic resistance to minimize chronic liver fatigue." },
      { step: "Ongoing Medical Surveillance", description: "Ensuring close coordination with treating hepatologists." },
    ],
    whenToSeekUrgentCare: [
      "Acute hepatic failure signs: confusion, vomiting blood, extreme jaundice, bleeding gums",
    ],
    faqs: [
      { question: "Does homeopathy treat viral hepatitis?", answer: "Homeopathy provides supportive and symptomatic relief for liver health and convalescence. Patients must continue prescribed antivirals under hepatologist supervision." },
    ],
    metaDescription: "Compassionate homeopathic hepatitis supportive care in Lahore with Dr. Noor ul Qamar. Support liver recovery and vitality.",
  },

  // --- DIGESTIVE HEALTH ---
  {
    slug: "acidity-gerd",
    title: "Acidity & GERD",
    category: "Digestive Health",
    featured: true,
    shortDescription: "Constitutional remedies for acid reflux, heartburn, regurgitation, and hiatus hernia discomfort.",
    commonConcerns: [
      "Burning pain behind the breastbone (pyrosis) worsening after meals or lying down",
      "Sour, acidic fluid regurgitating into the throat and mouth",
      "Chronic throat clearing, sour cough, or globus sensation",
    ],
    howConsultationWorks: [
      { step: "Meal & Reflux Trigger Log", description: "Evaluating timing, trigger foods (spices, tea, coffee, late dinners), and sleep position." },
      { step: "Gastric Motility Assessment", description: "Differentiating between hyperacidity, hypochlorhydria, and delayed gastric emptying." },
      { step: "Constitutional Remedy Matching", description: "Prescribing gentle remedies to soothe mucosal irritation and strengthen lower esophageal tone." },
      { step: "Lifestyle & Posture Guidance", description: "Advising on meal spacing, head elevation, and stress relief." },
    ],
    whenToSeekUrgentCare: [
      "Difficulty swallowing (dysphagia) or painful swallowing (odynophagia)",
      "Vomiting coffee-ground material or passing black tarry stools",
      "Crushing retrosternal chest pain radiating to left arm or jaw (always rule out cardiac ischemia in ER first)",
    ],
    faqs: [
      { question: "Can I stop my daily PPI acid-blockers immediately?", answer: "No, never stop PPIs abruptly as acid rebound can occur. We work to gradually improve stomach health so your doctor can taper medications safely." },
    ],
    metaDescription: "Natural relief from acidity, GERD, and heartburn in Lahore with Dr. Noor ul Qamar. Gentle constitutional homeopathic care.",
  },
  {
    slug: "peptic-ulcer",
    title: "Peptic Ulcer",
    category: "Digestive Health",
    shortDescription: "Supportive care for gastric and duodenal ulcers, epigastric pain, and mucosal comfort.",
    commonConcerns: [
      "Burning epigastric ache waking the patient between 1 AM and 3 AM",
      "Pain relieved by eating or antacids (duodenal) or aggravated right after eating (gastric)",
      "Loss of appetite and unintended weight loss",
    ],
    howConsultationWorks: [
      { step: "Endoscopy & Infection Audit", description: "Reviewing gastroenterology endoscopy findings and confirming H. pylori treatment status." },
      { step: "Constitutional Healing Prescription", description: "Selecting natural remedies suited to ulcer diathesis and nervous tension." },
      { step: "Bland Diet & Meal Scheduling", description: "Structuring small, frequent meals to buffer stomach acidity naturally." },
      { step: "Pain Scale Monitoring", description: "Observing progressive decrease in nocturnal pain episodes." },
    ],
    whenToSeekUrgentCare: [
      "Sudden, sharp, severe peritonitis pain across the whole abdomen (indicates acute ulcer perforation)",
      "Vomiting red blood or sudden severe dizziness",
    ],
    faqs: [
      { question: "Is homeopathy safe for diagnosed ulcers?", answer: "Yes, when integrated responsibly with diagnostic oversight. Homeopathic remedies do not erode the stomach lining." },
    ],
    metaDescription: "Supportive homeopathic care for peptic and duodenal ulcers with Dr. Noor ul Qamar, Lahore. Relieve nocturnal stomach pain.",
  },
  {
    slug: "ibs",
    title: "IBS (Irritable Bowel Syndrome)",
    category: "Digestive Health",
    featured: true,
    shortDescription: "Constitutional psychosomatic care for IBS-D, IBS-C, or alternating bowel habits and spastic colon.",
    commonConcerns: [
      "Urgent morning diarrhoea or alternating bouts of constipation and loose stools",
      "Lower abdominal cramping relieved immediately after bowel evacuation",
      "Aggravation during travel, exams, social functions, or emotional stress",
      "Mucus in stool, loud borborygmi (rumbling), and incomplete evacuation sensation",
    ],
    howConsultationWorks: [
      { step: "Brain-Gut Axis Deep Intake", description: "Exploring the intricate connection between anxiety, emotional holding, and enteric nervous hyper-reactivity." },
      { step: "Bowel Pattern Classification", description: "Distinguishing IBS-Diarrhoea, IBS-Constipation, and mixed forms." },
      { step: "Constitutional Homeopathic Remedy", description: "Prescribing deep-acting remedies that calm enteric smooth muscle spasticity." },
      { step: "Gentle Food Integration", description: "Gradually expanding your diet safely without lifelong restrictive eating." },
    ],
    whenToSeekUrgentCare: [
      "Visible blood in the stool or unexplained fever and weight loss (rule out IBD/Crohn's/Colitis with colonoscopy)",
      "Nocturnal diarrhoea that wakes you up from sound sleep",
    ],
    faqs: [
      { question: "Can homeopathy help manage IBS symptoms?", answer: "Homeopathy offers a supportive, individualised approach that considers both digestive patterns and stress sensitivity alongside dietary guidance and medical review." },
      { question: "How does stress affect my IBS?", answer: "The gut has its own nervous system (enteric plexus) directly wired to your emotions. Homeopathic constitutional remedies soothe this hyper-responsiveness." },
    ],
    metaDescription: "Expert IBS homeopathic treatment in Lahore with Dr. Noor ul Qamar. Holistic care for spastic colon, gas, and irregular bowel habits.",
  },
  {
    slug: "constipation",
    title: "Constipation",
    category: "Digestive Health",
    shortDescription: "Gentle, non-habit forming homeopathic remedies to restore natural colonic peristalsis and soft stools.",
    commonConcerns: [
      "Passing hard, dry, knotty stools fewer than three times a week",
      "Severe straining, incomplete evacuation sensation, and rectal fullness",
      "Chronic dependence on stimulant laxatives, senna teas, or enemas",
    ],
    howConsultationWorks: [
      { step: "Peristaltic & Habit Analysis", description: "Reviewing fluid intake, dietary fiber, physical mobility, and laxative history." },
      { step: "Rectal Sensation Modalities", description: "Assessing whether urge is absent (atonic bowel) or ineffectual and painful (spastic bowel)." },
      { step: "Non-Habit Forming Constitutional Remedy", description: "Prescribing natural remedies that gently re-educate the colon without causing dependency." },
      { step: "Laxative Weaning Protocol", description: "Safely tapering off harsh laxatives as natural bowel motions resume." },
    ],
    whenToSeekUrgentCare: [
      "Complete inability to pass both stool and flatus accompanied by severe abdominal distension and vomiting (acute bowel obstruction)",
    ],
    faqs: [
      { question: "Are homeopathic constipation remedies habit-forming?", answer: "No. Unlike chemical laxatives that irritate the colon wall, homeopathic remedies stimulate natural physiological peristalsis without causing dependency." },
    ],
    metaDescription: "Relief from chronic constipation in Lahore with Dr. Noor ul Qamar. Gentle, non-habit forming constitutional homeopathic care.",
  },
  {
    slug: "piles",
    title: "Piles (Haemorrhoids)",
    category: "Digestive Health",
    shortDescription: "Constitutional care to reduce venous congestion, relieve rectal pain, and stop bleeding from internal or external piles.",
    commonConcerns: [
      "Bright red blood dripping into the toilet bowl after passing stool",
      "Painful, tender external swollen lumps or prolapsing internal haemorrhoids",
      "Intense burning, itching, and throbbing in the anal canal",
    ],
    howConsultationWorks: [
      { step: "Venous & Stool History", description: "Reviewing grading of piles (Grade 1 to 4), portal congestion, and straining patterns." },
      { step: "Venous Tonic Homeopathic Prescription", description: "Administering specific remedies that strengthen hemorrhoidal vein walls and reduce inflammation." },
      { step: "Stool Softening Guidance", description: "Ensuring smooth, effortless stool transit to prevent mechanical friction on venous clusters." },
      { step: "Follow-up Swelling Check", description: "Tracking reduction in prolapse, cessation of bleeding, and tissue shrinkage." },
    ],
    whenToSeekUrgentCare: [
      "Thrombosed external hemorrhoid with sudden, excruciating, purple, stone-hard swelling",
      "Profuse, continuous rectal bleeding leading to pallor and dizziness",
    ],
    faqs: [
      { question: "Can piles be treated without surgery?", answer: "Grade 1, Grade 2, and many Grade 3 haemorrhoids respond remarkably well to constitutional homeopathy, often avoiding the need for surgery." },
    ],
    metaDescription: "Piles and hemorrhoid homeopathic treatment in Lahore with Dr. Noor ul Qamar. Relieve pain, bleeding, and swelling naturally.",
  },
  {
    slug: "anal-fissure",
    title: "Anal Fissure",
    category: "Digestive Health",
    shortDescription: "Quick soothing and healing care for sharp, knife-like anal tears, spasms, and post-defaecation burning.",
    commonConcerns: [
      "Severe knife-like or glass-cutting pain during and for hours after passing stool",
      "Bright red blood streaks on toilet paper or stool surface",
      "Severe internal anal sphincter spasm causing extreme fear of passing stool",
    ],
    howConsultationWorks: [
      { step: "Aetiology & Spasm Evaluation", description: "Determining whether fissure was triggered by hard stool, diarrhoea, or chronic hypertonicity." },
      { step: "Targeted Wound Healing Remedies", description: "Selecting homeopathic medicines renowned for healing mucosal fissures and relaxing sphincter spasm." },
      { step: "Sitz Bath & Local Comfort Protocol", description: "Recommending warm water sitz baths to relieve painful muscle cramps." },
      { step: "Epithelial Repair Tracking", description: "Observing cessation of bleeding and progressive pain relief within days to weeks." },
    ],
    whenToSeekUrgentCare: [
      "Development of an ischiorectal abscess: throbbing perianal lump with high fever and chills",
    ],
    faqs: [
      { question: "How quickly does homeopathy relieve fissure pain?", answer: "Many patients experience a noticeable reduction in sphincter spasm and burning within 3 to 7 days, with complete mucosal healing over several weeks." },
    ],
    metaDescription: "Anal fissure homeopathic relief in Lahore with Dr. Noor ul Qamar. Fast healing for painful tears and sphincter spasms.",
  },
  {
    slug: "fistula-support",
    title: "Fistula Support",
    category: "Digestive Health",
    shortDescription: "Supportive homeopathic care for chronic anal fistula discharge, perianal induration, and tissue healing.",
    commonConcerns: [
      "Recurrent foul-smelling, purulent, or serosanguinous discharge from a perianal opening",
      "Periodic swelling, throbbing pain, and bursting of pus with temporary relief",
      "History of previous perianal abscess or multiple failed surgeries",
    ],
    howConsultationWorks: [
      { step: "MRI Fistulogram Review", description: "Reviewing tract anatomy (intersphincteric, transsphincteric, horseshoe, or high vs. low fistula)." },
      { step: "Suppuration & Drainage Remedy", description: "Prescribing deep constitutional homeopathic remedies known to promote natural tract cleansing and granulating tissue repair." },
      { step: "Local Hygiene & Comfort Management", description: "Guiding sterile dressing and sitz bath hygiene." },
      { step: "Tract Closure Monitoring", description: "Observing reduction in discharge volume, induration shrinkage, and internal healing." },
    ],
    whenToSeekUrgentCare: [
      "Spreading redness, extreme heat, and systemic fever indicating new abscess formation requiring emergency surgical drainage",
    ],
    faqs: [
      { question: "Can homeopathy help recurrent fistula after surgery?", answer: "Yes, many patients seek homeopathy precisely after recurrence to support internal tissue healing and minimize chronic discharge." },
    ],
    metaDescription: "Anal fistula supportive homeopathic care in Lahore with Dr. Noor ul Qamar. Natural healing for perianal discharge and tract comfort.",
  },
  {
    slug: "gallbladder-stone-support",
    title: "Gallbladder Stone Support",
    category: "Digestive Health",
    shortDescription: "Conservative care for biliary sludge, small gallstones, indigestion, and right upper quadrant colic prevention.",
    commonConcerns: [
      "Biliary sludge or asymptomatic small gallstones found incidentally on ultrasound",
      "Discomfort and bloating after fatty meals (biliary dyspepsia)",
      "Fear of emergency cholecystectomy",
    ],
    howConsultationWorks: [
      { step: "Ultrasound Stone Measurement", description: "Reviewing stone size, acoustic shadowing, gallbladder wall thickness, and common bile duct diameter." },
      { step: "Biliary Flow Harmonization", description: "Prescribing homeopathic remedies to improve cholesterol-bile salt solubility and ease biliary spasm." },
      { step: "Low-Fat Diet Alignment", description: "Guiding balanced nutritional habits that prevent sudden gallbladder contraction spikes." },
      { step: "Serial Sonography Follow-up", description: "Tracking sludge clearance and absence of colic attacks." },
    ],
    whenToSeekUrgentCare: [
      "Acute cholecystitis: severe right upper abdominal pain radiating to right shoulder lasting > 4 hours with fever, vomiting, and jaundice (requires immediate hospital ER care)",
    ],
    faqs: [
      { question: "Can homeopathy dissolve all gallstones?", answer: "Sludge and small cholesterol stones often respond favorably. Large calcified stones may not dissolve, but homeopathy helps prevent painful spasms and inflammation." },
    ],
    metaDescription: "Gallbladder stone and biliary sludge care in Lahore with Dr. Noor ul Qamar. Conservative homeopathic support for digestive comfort.",
  },
  {
    slug: "kidney-stone-support",
    title: "Kidney Stone Support",
    category: "Digestive Health",
    shortDescription: "Individualized remedies to assist stone passage, relieve flank spasm, and prevent recurrent lithiasis.",
    commonConcerns: [
      "Flank pain radiating downward toward the groin or testicle/labium",
      "Microscopic or visible blood in the urine (haematuria) with burning micturition",
      "History of recurring calcium oxalate, uric acid, or phosphate renal calculi",
    ],
    howConsultationWorks: [
      { step: "Stone Location & Size Audit", description: "Reviewing ultrasound or KUB CT scans for exact millimetric size (e.g. 3mm - 8mm) and location." },
      { step: "Spasmolytic & Diuretic Homeopathic Prescription", description: "Administering remedies that relax ureteric smooth muscle and facilitate smooth passage." },
      { step: "Hydration & Metabolic Strategy", description: "Guiding specific fluid intake and dietary adjustments based on stone composition." },
      { step: "Constitutional Anti-Lithic Therapy", description: "Treating the underlying metabolic diathesis to stop future stone formation." },
    ],
    whenToSeekUrgentCare: [
      "Total inability to pass urine (acute urinary retention)",
      "High fever with severe flank pain (infected hydronephrosis is a medical emergency)",
      "Uncontrollable intractable vomiting and agony",
    ],
    faqs: [
      { question: "What size kidney stones can pass with homeopathic help?", answer: "Stones under 7mm to 8mm located in the renal pelvis or ureter frequently pass smoothly with homeopathic spasmolytic remedies and adequate hydration." },
    ],
    metaDescription: "Kidney stone homeopathic treatment in Lahore with Dr. Noor ul Qamar. Assist natural stone passage and prevent recurrence.",
  },

  // --- RESPIRATORY HEALTH ---
  {
    slug: "asthma",
    title: "Asthma",
    category: "Respiratory Health",
    featured: true,
    shortDescription: "Constitutional care to reduce airway hypersensitivity, nocturnal wheezing, and seasonal bronchospasms.",
    commonConcerns: [
      "Recurrent episodes of wheezing, chest tightness, and shortness of breath",
      "Nocturnal coughing spells waking the patient between 2 AM and 4 AM",
      "Attacks triggered by cold air, dust mites, exercise, pollen, or viral infections",
    ],
    howConsultationWorks: [
      { step: "Pulmonary History & Peak Flow Review", description: "Reviewing spirometry, inhaler usage (reliever vs. preventer), and trigger profiles." },
      { step: "Constitutional Bronchial Desensitization", description: "Prescribing deep remedies to modulate the allergic hyper-reactive immune response." },
      { step: "Environmental Trigger Control", description: "Advising on bedding hygiene, indoor air quality, and avoidance of sudden temperature shocks." },
      { step: "Safety Inhaler Retention", description: "Ensuring patient always keeps their emergency bronchodilator inhaler on hand." },
    ],
    whenToSeekUrgentCare: [
      "Severe acute asthma exacerbation: inability to speak full sentences, blue lips or nails, retractions of neck/rib muscles (immediate 911/ER care)",
      "Peak flow meter reading in the red zone (< 50% of personal best) not responding to rescue inhaler",
    ],
    faqs: [
      { question: "Should I throw away my inhaler when starting homeopathy?", answer: "Never throw away your rescue inhaler. Homeopathy works as a deep preventive therapy to reduce flare frequency over time while keeping safety paramount." },
    ],
    metaDescription: "Constitutional asthma homeopathic treatment in Lahore by Dr. Noor ul Qamar. Reduce wheezing, night coughing, and allergy flares.",
  },
  {
    slug: "bronchitis",
    title: "Bronchitis",
    category: "Respiratory Health",
    shortDescription: "Gentle remedies for acute and chronic bronchial cough, mucus clearance, and chest soreness.",
    commonConcerns: [
      "Persistent productive cough with yellow, green, or thick white phlegm",
      "Raw, sore sensation behind the sternum with every coughing paroxysm",
      "Low-grade fever, fatigue, and rattling of mucus in the chest",
    ],
    howConsultationWorks: [
      { step: "Cough Modality & Sound Profile", description: "Differentiating between loose rattling coughs, dry croupy barks, and suffocative spasms." },
      { step: "Expectorant Homeopathic Prescription", description: "Selecting natural remedies to liquefy viscous bronchial secretions and calm airways." },
      { step: "Immune Support & Steam Therapy", description: "Guiding warm hydration, natural chest warmth, and rest." },
      { step: "Recovery Follow-up", description: "Ensuring complete resolution to prevent chronic bronchiectatic tendencies." },
    ],
    whenToSeekUrgentCare: [
      "Coughing up significant quantities of fresh blood (hemoptysis)",
      "High spiking fever with severe shortness of breath or suspected bacterial pneumonia",
    ],
    faqs: [
      { question: "How does homeopathy help chronic smoker's bronchitis?", answer: "Homeopathy helps soothe chronically inflamed bronchial mucosa, eases phlegm expectoration, and improves respiratory comfort." },
    ],
    metaDescription: "Relief from chronic bronchitis and stubborn chest cough with Dr. Noor ul Qamar, Lahore. Gentle homeopathic care.",
  },
  {
    slug: "copd-support",
    title: "COPD Support",
    category: "Respiratory Health",
    shortDescription: "Supportive homeopathic care to ease breathlessness, improve mucus drainage, and support respiratory vitality.",
    commonConcerns: [
      "Progressive breathlessness on mild exertion (walking up stairs)",
      "Chronic morning cough with copious sputum expectoration",
      "Chest heaviness and reduced exercise tolerance",
    ],
    howConsultationWorks: [
      { step: "Pulmonary Function & Oximetry Review", description: "Reviewing FEV1/FVC ratios, baseline oxygen saturations, and pulmonology care plans." },
      { step: "Complementary Bronchial Ease Remedies", description: "Prescribing gentle remedies to reduce air-trapping sensation and assist expectoration." },
      { step: "Diaphragmatic Breathing Guidance", description: "Encouraging pursed-lip breathing and posture techniques for efficient ventilation." },
      { step: "Collaborative Wellness Monitoring", description: "Working alongside your regular pulmonologist and prescribed medications." },
    ],
    whenToSeekUrgentCare: [
      "Acute drop in oxygen saturation (SpO2 < 88%) or cyanosis",
      "Acute confusion, extreme drowsiness, or severe respiratory exhaustion",
    ],
    faqs: [
      { question: "Can homeopathy cure damaged lung alveoli in emphysema?", answer: "Homeopathy cannot reverse permanent architectural destruction of lung tissue, but it significantly helps improve functional stamina, clears mucus, and reduces exacerbations." },
    ],
    metaDescription: "Supportive homeopathic care for COPD and chronic breathlessness with Dr. Noor ul Qamar, Lahore.",
  },
  {
    slug: "allergic-rhinitis",
    title: "Allergic Rhinitis",
    category: "Respiratory Health",
    featured: true,
    shortDescription: "Deep constitutional desensitization for morning sneezing fits, watery rhinorrhoea, and itchy eyes/nose.",
    commonConcerns: [
      "Waking up to 10 to 30 continuous violent sneezing spells",
      "Profuse, excoriating or bland watery nasal discharge",
      "Intense itching of the palate, inner ears, nose, and red watery eyes",
      "Nasal blockage alternating between nostrils upon lying down",
    ],
    howConsultationWorks: [
      { step: "Allergen & Seasonality Mapping", description: "Identifying triggers: pollens, house dust, animal dander, AC drafts, or humidity." },
      { step: "Nasal Modality Analysis", description: "Determining whether symptoms improve in open air, warm rooms, or with warm drinks." },
      { step: "Constitutional Anti-Allergy Remedy", description: "Selecting deep remedies to recalibrate mucosal IgE response over successive seasons." },
      { step: "Seasonal Prevention Follow-up", description: "Starting preventive remedies 4 weeks prior to known seasonal allergy onset." },
    ],
    whenToSeekUrgentCare: [
      "Facial cellulitis or orbital swelling around the eyes with high fever",
    ],
    faqs: [
      { question: "Can homeopathy provide freedom from daily anti-histamines?", answer: "Yes, constitutional homeopathic treatment aims to desensitize the hyper-reactive nasal mucosa, allowing many patients to gradually reduce antihistamine dependence." },
    ],
    metaDescription: "Allergic rhinitis and chronic sneezing homeopathic doctor in Lahore, Dr. Noor ul Qamar. Natural desensitization.",
  },
  {
    slug: "sinusitis",
    title: "Sinusitis",
    category: "Respiratory Health",
    shortDescription: "Effective remedies for frontal/maxillary sinus pressure, post-nasal drip, headache, and nasal congestion.",
    commonConcerns: [
      "Throbbing frontal or cheekbone facial pain worsening when bending forward",
      "Thick yellow-green nasal discharge or persistent post-nasal drip triggering throat clearing",
      "Impaired sense of smell (anosmia) and heavy congested head",
    ],
    howConsultationWorks: [
      { step: "Sinus Cavity Identification", description: "Differentiating frontal, maxillary, ethmoid, or sphenoid sinus involvement." },
      { step: "Drainage-Promoting Prescription", description: "Prescribing natural remedies that promote natural sinus ostia drainage without rebound congestion." },
      { step: "Inhalation & Saline Guidance", description: "Advising isotonic saline rinses and humidification." },
      { step: "Recurrence Prevention Strategy", description: "Strengthening immune defense to prevent future cold-weather relapses." },
    ],
    whenToSeekUrgentCare: [
      "Swelling, redness, or protrusion of the eyeball, double vision, or high fever with stiff neck (rule out orbital cellulitis/meningitis in hospital ER)",
    ],
    faqs: [
      { question: "Does homeopathy treat chronic sinus infection without antibiotics?", answer: "For chronic non-emergency sinus congestion, homeopathy promotes natural drainage and addresses underlying mucosal inflammation effectively." },
    ],
    metaDescription: "Homeopathic sinusitis treatment in Lahore with Dr. Noor ul Qamar. Relieve facial pressure, sinus headaches, and nasal blockage.",
  },
  {
    slug: "tonsillitis",
    title: "Tonsillitis",
    category: "Respiratory Health",
    shortDescription: "Gentle constitutional treatment for recurring throat infections, swollen tonsils, and painful swallowing.",
    commonConcerns: [
      "Enlarged, inflamed tonsils with painful swallowing radiating to the ears",
      "Recurrent attacks with every cold drink, seasonal change, or ice cream",
      "Tonsillar crypts with foul white debris (tonsilloliths)",
    ],
    howConsultationWorks: [
      { step: "Oropharyngeal Inspection", description: "Assessing tonsillar size (Grade 1 to 4), erythema, follicular exudates, and anterior cervical nodes." },
      { step: "Throat Modality Profile", description: "Noting whether warm liquids or cold liquids soothe the throat." },
      { step: "Immune-Modulating Prescription", description: "Selecting constitutional remedies to reduce chronic lymphoid tissue hyper-trophy." },
      { step: "Tonsillectomy Avoidance Tracking", description: "Monitoring reduction in infection frequency to help preserve healthy tonsillar lymphoid tissue." },
    ],
    whenToSeekUrgentCare: [
      "Peritonsillar abscess (Quinsy): severe unilateral throat pain, inability to open mouth (trismus), 'hot potato' voice",
      "Stridor or breathing difficulty from massive kissing tonsils",
    ],
    faqs: [
      { question: "Can homeopathy help children with recurrent tonsillitis?", answer: "For recurring non-obstructive episodes, supportive constitutional care alongside GP or ENT monitoring may help support general throat comfort, though surgical advice from an ENT specialist remains essential when indicated." },
    ],
    metaDescription: "Recurrent tonsillitis care in Lahore with Dr. Noor ul Qamar. Gentle remedies for swollen tonsils and painful throat.",
  },
  {
    slug: "sun-allergy",
    title: "Sun Allergy (Polymorphous Light Eruption)",
    category: "Skin & Hair",
    shortDescription: "Constitutional remedies for solar urticaria, itchy photo-dermatitis, and heat bumps.",
    commonConcerns: [
      "Itchy, red, bumpy rash appearing on sun-exposed arms, chest, and neck within hours of outdoor light",
      "Burning sensations, tiny blisters, or solar urticaria hives",
      "Recurrent flares every spring and summer",
    ],
    howConsultationWorks: [
      { step: "Photo-Sensitivity History", description: "Reviewing medication photo-sensitizers and onset times following UV exposure." },
      { step: "Skin Heat Reaction Modalities", description: "Evaluating tolerance to radiant heat, sweat, and direct sunlight." },
      { step: "Constitutional Desensitization Prescription", description: "Administering remedies that increase cutaneous tolerance to photo-stimuli." },
      { step: "Physical UV Protection Advice", description: "Guiding zinc oxide sunblocks and protective clothing during outdoor hours." },
    ],
    whenToSeekUrgentCare: [
      "Extensive blistering with fever and chills resembling second-degree burns",
    ],
    faqs: [
      { question: "Can homeopathy help me tolerate outdoor sunlight better?", answer: "Yes, constitutional care works to balance immune reactivity to UV rays, reducing rash severity over successive seasons." },
    ],
    metaDescription: "Homeopathic care for sun allergy and polymorphic light eruption with Dr. Noor ul Qamar, Lahore.",
  },

  // --- JOINT & PAIN CARE ---
  {
    slug: "arthritis",
    title: "Arthritis",
    category: "Joint & Pain Care",
    featured: true,
    shortDescription: "Comprehensive constitutional care to manage joint stiffness, inflammation, and mobility comfort.",
    commonConcerns: [
      "Aching, swelling, and warmth in multiple joints (knees, hands, shoulders, hips)",
      "Morning joint stiffness lasting more than 30 minutes",
      "Crepitus, grinding sounds, and progressive reduction in flexibility",
    ],
    howConsultationWorks: [
      { step: "Rheumatological Profiling", description: "Reviewing X-rays, ESR, CRP, rheumatoid factor, and uric acid levels." },
      { step: "Weather & Movement Modalities", description: "Noting whether pain improves with gentle motion, warm wraps, rest, or worsens with damp cold." },
      { step: "Constitutional Anti-Inflammatory Remedy", description: "Selecting natural remedies to soothe synovial inflammation and protect joint cartilage." },
      { step: "Joint Preservation Guidance", description: "Recommending low-impact mobility exercises, hydration, and anti-inflammatory nutrition." },
    ],
    whenToSeekUrgentCare: [
      "Hot, red, exquisitely swollen single joint with high fever (rule out septic arthritis in emergency room)",
      "Sudden inability to bear any weight on a joint following a trauma or fall",
    ],
    faqs: [
      { question: "Can I take homeopathy alongside my prescribed pain relievers?", answer: "Yes, homeopathic remedies can be safely used alongside prescribed analgesics. As comfort improves, your physician can guide pain medication reduction." },
    ],
    metaDescription: "Arthritis homeopathic treatment in Lahore with Dr. Noor ul Qamar. Gentle relief from joint pain, morning stiffness, and inflammation.",
  },
  {
    slug: "rheumatoid-arthritis-support",
    title: "Rheumatoid Arthritis Support",
    category: "Joint & Pain Care",
    shortDescription: "Complementary autoimmune support to soothe symmetrical small joint pain, swelling, and morning stiffness.",
    commonConcerns: [
      "Symmetrical pain, swelling, and boggy warmth in MCP and PIP finger joints and wrists",
      "Protracted morning stiffness lasting hours",
      "Systemic malaise, low-grade fatigue, and rheumatoid nodules",
    ],
    howConsultationWorks: [
      { step: "Serological & Rheumatology Review", description: "Evaluating Anti-CCP antibodies, RF, ESR, and coordinating with your rheumatologist's DMARD protocol." },
      { step: "Constitutional Immune Regulation", description: "Prescribing deep-acting remedies aimed at dampening autoimmune hyper-reactivity." },
      { step: "Gentle Joint Mobilization Support", description: "Encouraging gentle range-of-motion routines to preserve fine motor function." },
      { step: "Inflammatory Index Tracking", description: "Observing functional ease and monitoring routine blood parameters." },
    ],
    whenToSeekUrgentCare: [
      "Severe cervical spine pain with neurological numbness or weakness in hands",
      "Sudden severe eye redness and pain (scleritis / uveitis complication)",
    ],
    faqs: [
      { question: "Should I discontinue my DMARDs or biologics?", answer: "No. Never stop your DMARDs or biological medications without your rheumatologist's explicit supervision. Homeopathy works complementarily." },
    ],
    metaDescription: "Rheumatoid arthritis supportive homeopathic care in Lahore with Dr. Noor ul Qamar. Soothe joint swelling and autoimmune stiffness.",
  },
  {
    slug: "osteoarthritis-support",
    title: "Osteoarthritis Support",
    category: "Joint & Pain Care",
    shortDescription: "Gentle constitutional therapies to relieve knee, hip, and spine cartilage wear-and-tear and pain.",
    commonConcerns: [
      "Knee pain worsening when climbing stairs, squatting, or standing up from a chair",
      "Audible clicking or grinding sensations (crepitus) on movement",
      "Joint stiffness after sitting that loosens up after a few steps",
    ],
    howConsultationWorks: [
      { step: "Radiological Joint Space Review", description: "Assessing weight-bearing X-rays for joint space narrowing, subchondral sclerosis, and osteophytes." },
      { step: "Modalities & Biomechanical Analysis", description: "Determining aggravating weather conditions, walking surfaces, and gait posture." },
      { step: "Cartilage Comfort Homeopathic Remedy", description: "Administering natural remedies that soothe periarticular soft tissue strain and synovial discomfort." },
      { step: "Quadriceps & Weight Support Coaching", description: "Recommending gentle strengthening and low-impact walking routines." },
    ],
    whenToSeekUrgentCare: [
      "Sudden knee locking where the joint cannot be straightened at all (possible displaced meniscal tear)",
    ],
    faqs: [
      { question: "Can homeopathy regrow completely worn-out cartilage in Stage 4 OA?", answer: "Homeopathy cannot reverse advanced Stage 4 bone-on-bone changes, but it can provide meaningful pain relief, reduce reliance on painkillers, and preserve functional mobility in Stages 1 to 3." },
    ],
    metaDescription: "Osteoarthritis and knee pain homeopathic care in Lahore with Dr. Noor ul Qamar. Relieve stiffness and support joint mobility.",
  },
  {
    slug: "ankylosing-spondylitis-support",
    title: "Ankylosing Spondylitis Support",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic care for sacroiliac joint inflammation, morning back stiffness, and spine mobility.",
    commonConcerns: [
      "Deep dull buttocks pain and lower back stiffness that awakens you in the second half of the night",
      "Stiffness that improves with warm showers and movement but worsens with rest",
      "Positive HLA-B27 marker with radiographic sacroiliitis",
    ],
    howConsultationWorks: [
      { step: "Pelvic MRI & HLA-B27 Review", description: "Evaluating sacroiliac joint edema, syndesmophytes, and spinal flexibility tests." },
      { step: "Constitutional Axial Spondylitis Prescription", description: "Selecting deep homeopathic remedies to ease inflammatory pain and night restlessness." },
      { step: "Postural & Thoracic Expansion Exercises", description: "Emphasizing chest expansion and posture maintenance routines." },
      { step: "Long-Term Quality of Life Review", description: "Monitoring daily stiffness duration and functional movement." },
    ],
    whenToSeekUrgentCare: [
      "Sudden painful red eye with photophobia and blurred vision (acute anterior uveitis requires emergency ophthalmologist care)",
    ],
    faqs: [
      { question: "Can homeopathy be used alongside biologics for Ankylosing Spondylitis?", answer: "Yes, supportive constitutional homeopathy integrates safely alongside conventional biologics or NSAIDs to support overall vitality." },
    ],
    metaDescription: "Ankylosing spondylitis supportive care in Lahore with Dr. Noor ul Qamar. Gentle relief for sacroiliac pain and spine stiffness.",
  },
  {
    slug: "sciatica",
    title: "Sciatica",
    category: "Joint & Pain Care",
    shortDescription: "Fast, gentle relief for shooting nerve pain, tingling, and numbness radiating down the leg.",
    commonConcerns: [
      "Sharp, electric, or burning pain shooting from lower back through buttocks down to calf or foot",
      "Pain aggravated by coughing, sneezing, bending forward, or prolonged sitting",
      "Numbness, pins-and-needles, or heavy sensations along the sciatic nerve pathway",
    ],
    howConsultationWorks: [
      { step: "Lumbar Spine MRI Review", description: "Reviewing disc bulge/herniation levels (L4-L5, L5-S1) and nerve root compression." },
      { step: "Neuralgic Pain Modality Mapping", description: "Noting whether pain is right-sided or left-sided, relieved by lying down, heat, or gentle walking." },
      { step: "Nerve Soothing Homeopathic Remedy", description: "Prescribing targeted remedies renowned for calming acute nerve sheath irritation." },
      { step: "Ergonomic & Core Care Guidance", description: "Advising lumbar support, proper lifting mechanics, and avoiding nerve stretch strain." },
    ],
    whenToSeekUrgentCare: [
      "Cauda Equina Syndrome: sudden loss of bladder or bowel control, or progressive numbness in groin/saddle area (immediate emergency spinal surgery required)",
      "Sudden progressive 'foot drop' where you cannot lift your foot when walking",
    ],
    faqs: [
      { question: "How quickly does sciatica respond to homeopathy?", answer: "Many patients experience significant relief from sharp neuralgic shooting pains within 7 to 14 days of starting the indicated remedy." },
    ],
    metaDescription: "Sciatica nerve pain relief in Lahore with Dr. Noor ul Qamar. Natural, fast homeopathic relief for leg and lower back nerve pain.",
  },
  {
    slug: "low-back-pain",
    title: "Low Back Pain",
    category: "Joint & Pain Care",
    shortDescription: "Individualized care for chronic lumbago, muscular spasms, postural backache, and disc strain.",
    commonConcerns: [
      "Dull, persistent ache in the lumbar region after standing or sitting at a desk all day",
      "Acute lumbar muscle catch or spasm triggered by bending or lifting",
      "Morning stiffness in the lower spine needing time to warm up",
    ],
    howConsultationWorks: [
      { step: "Musculoskeletal & Postural Audit", description: "Assessing pelvic tilt, core weakness, desk ergonomics, and spinal mobility." },
      { step: "Pain Modality Assessment", description: "Checking if backache is relieved by firm pressure, warm application, or continuous gentle movement." },
      { step: "Muscular & Ligamentous Tonic", description: "Prescribing remedies that ease ligamentous sprain and chronic myofascial trigger points." },
      { step: "Spinal Rehabilitation Advice", description: "Guiding gentle core stabilization and ergonomic chair adjustments." },
    ],
    whenToSeekUrgentCare: [
      "Back pain accompanied by unexplained high fever, night sweats, or a history of cancer",
      "Severe pain following major trauma (motor vehicle accident or fall from height)",
    ],
    faqs: [
      { question: "Is bed rest the best approach for lower back pain?", answer: "Prolonged bed rest often worsens stiffness. Gentle movement supported by the right homeopathic remedies promotes faster muscular recovery." },
    ],
    metaDescription: "Low back pain and lumbago homeopathic treatment in Lahore with Dr. Noor ul Qamar. Relieve muscular spasm and lumbar stiffness.",
  },
  {
    slug: "gout-high-uric-acid",
    title: "Gout & High Uric Acid",
    category: "Joint & Pain Care",
    shortDescription: "Constitutional care to reduce serum uric acid, prevent painful gouty flares, and ease tophi inflammation.",
    commonConcerns: [
      "Sudden, excruciating, throbbing pain, redness, and swelling in the big toe (podagra)",
      "High serum uric acid levels (> 7.0 mg/dL in men, > 6.0 mg/dL in women) on blood tests",
      "Repeated flares triggered by meat, seafood, lentils, or dehydration",
    ],
    howConsultationWorks: [
      { step: "Metabolic & Renal Uric Audit", description: "Evaluating blood uric acid, creatinine, GFR, and dietary purine patterns." },
      { step: "Acute Flare vs. Chronic Diathesis Care", description: "Managing acute throbbing joint pain followed by deep constitutional remedies to prevent crystal precipitation." },
      { step: "Dietary Purine & Hydration Plan", description: "Guiding generous alkaline hydration and realistic dietary adjustments." },
      { step: "Serum Uric Acid Monitoring", description: "Retesting blood levels every 8 weeks to track steady normalization." },
    ],
    whenToSeekUrgentCare: [
      "Joint swelling accompanied by high spiking fever and chills (must rule out septic joint infection)",
    ],
    faqs: [
      { question: "Can homeopathy support long-term uric acid management?", answer: "Homeopathy can be used as part of a broader wellbeing plan alongside hydration, dietary moderation, and any doctor-prescribed urate-lowering medication." },
    ],
    metaDescription: "Gout and high uric acid homeopathic treatment in Lahore by Dr. Noor ul Qamar. Fast relief from big toe pain and crystal deposits.",
  },
  {
    slug: "varicose-veins",
    title: "Varicose Veins",
    category: "Joint & Pain Care",
    shortDescription: "Constitutional vascular support for tortuous leg veins, heavy tired legs, and venous stasis discomfort.",
    commonConcerns: [
      "Enlarged, twisted, blue or dark purple veins bulging on calves and thighs",
      "Aching, heavy, or throbbing pain in the legs worsening after prolonged standing",
      "Restless legs, ankle swelling by evening, and itchy skin over veins",
    ],
    howConsultationWorks: [
      { step: "Venous Doppler Ultrasound Review", description: "Reviewing saphenofemoral junction competence and deep vs. superficial venous reflux." },
      { step: "Venous Wall Tonic Homeopathy", description: "Prescribing proven vascular remedies that tone venous valves and reduce capillary fragility." },
      { step: "Circulatory Routine & Leg Elevation", description: "Advising calf-muscle pumping exercises, periodic leg elevation, and supportive stockings if indicated." },
      { step: "Skin Integrity Tracking", description: "Guiding moisturization to prevent stasis dermatitis and venous ulcerations." },
    ],
    whenToSeekUrgentCare: [
      "Sudden, hot, red, firm, tender cord-like vein swelling (superficial thrombophlebitis or DVT risk)",
      "Sudden unilateral leg swelling with calf pain and chest shortness of breath (emergency ER evaluation for DVT/PE)",
      "Profuse bleeding from a burst varicose vein (apply direct firm pressure and seek medical care)",
    ],
    faqs: [
      { question: "Can homeopathy cure bulging varicose veins completely?", answer: "Homeopathy greatly relieves the aching pain, heaviness, cramps, and prevents complications and progression. Very large, tortuous veins with failed valves may still require vascular evaluation." },
    ],
    metaDescription: "Varicose veins and heavy legs homeopathic care in Lahore with Dr. Noor ul Qamar. Strengthen venous tone and relieve leg aching.",
  },

  // --- NEUROLOGY, HEADACHE & MENTAL WELLNESS ---
  {
    slug: "migraine",
    title: "Migraine",
    category: "General Wellness",
    featured: true,
    shortDescription: "Constitutional care to reduce frequency and intensity of throbbing one-sided headaches, auras, and nausea.",
    commonConcerns: [
      "Intense throbbing or pulsating pain usually on one side of the head",
      "Extreme sensitivity to light (photophobia), sound (phonophobia), and odors",
      "Visual auras (zigzag lines, blind spots) preceding the attack",
      "Associated nausea, vomiting, and necessity to lie down in a dark, quiet room",
    ],
    howConsultationWorks: [
      { step: "Migraine Diary & Trigger Analysis", description: "Identifying personal triggers: lack of sleep, hormonal fluctuations, skipped meals, bright sunlight, or stress letdown." },
      { step: "Vascular & Neural Modality Profile", description: "Noting whether pain is relieved by firm head pressure, cold compresses, or dark isolation." },
      { step: "Constitutional Desensitization Prescription", description: "Selecting deep-acting constitutional remedies to stabilize neuro-vascular excitability." },
      { step: "Monthly Frequency Tracking", description: "Monitoring reduction in monthly attack days and decreased need for emergency triptans or pain relievers." },
    ],
    whenToSeekUrgentCare: [
      "Sudden, catastrophic 'thunderclap' headache reaching maximum intensity in seconds (immediate ER evaluation for subarachnoid haemorrhage)",
      "Headache with fever, stiff neck, confusion, seizure, or focal neurological deficit (weakness/speech slurring)",
    ],
    faqs: [
      { question: "Can homeopathy stop recurrent migraines?", answer: "Constitutional homeopathy is exceptionally effective for recurrent migraines because it addresses underlying neurovascular sensitivity and hormonal triggers." },
    ],
    metaDescription: "Migraine homeopathic treatment in Lahore by Dr. Noor ul Qamar. Natural, gentle relief from one-sided headaches, aura, and nausea.",
  },
  {
    slug: "tension-headache",
    title: "Tension Headache",
    category: "General Wellness",
    shortDescription: "Gentle therapies for tight band-like head pressure, neck tension, and stress-induced headaches.",
    commonConcerns: [
      "Dull, aching pain feeling like a tight vice or band squeezing around the forehead or back of head",
      "Tenderness in scalp, neck, and shoulder muscles",
      "Worsening toward late afternoon following prolonged computer work or driving",
    ],
    howConsultationWorks: [
      { step: "Cervical & Postural Assessment", description: "Reviewing forward-head posture, screen time, eye strain, and daily stress accumulation." },
      { step: "Myofascial Tension Remedies", description: "Selecting homeopathic remedies that relax cervical muscles and calm tension." },
      { step: "Ergonomic & Hydration Strategy", description: "Advising frequent micro-breaks, eye-relaxation exercises, and hydration." },
      { step: "Headache Free Days Follow-up", description: "Observing steady reduction in weekly tension episodes." },
    ],
    whenToSeekUrgentCare: [
      "New, progressive headache starting after age 50 or headache waking you up every night with vomiting",
    ],
    faqs: [
      { question: "How does homeopathy differ from taking daily paracetamol?", answer: "Paracetamol masks the pain temporarily. Homeopathy addresses chronic muscular spasm, emotional tension, and nervous fatigue that generate the headache." },
    ],
    metaDescription: "Tension headache care in Lahore with Dr. Noor ul Qamar. Relieve tight band-like head pain and neck muscle stiffness naturally.",
  },
  {
    slug: "anxiety-sleep-support",
    title: "Anxiety & Sleep Support",
    category: "General Wellness",
    featured: true,
    shortDescription: "Compassionate, non-addictive constitutional support for nervous restlessness, panic tendencies, and insomnia.",
    commonConcerns: [
      "Persistent racing thoughts, anticipatory anxiety, and feeling on edge",
      "Difficulty falling asleep, tossing and turning for hours, or waking at 3 AM with dread",
      "Physical anxiety symptoms: heart fluttering, shallow breathing, stomach churning, trembling hands",
    ],
    howConsultationWorks: [
      { step: "Psychosomatic Mind-Body Intake", description: "Taking a deep, respectful, non-judgmental case history of life stressors, grief, perfectionism, and fears." },
      { step: "Sleep Architecture Analysis", description: "Differentiating between sleep onset latency, frequent nocturnal awakenings, and non-restorative sleep." },
      { step: "Constitutional Calming Remedy", description: "Administering individualized remedies that gently balance nervous system tone without sedation." },
      { step: "Sleep Hygiene Coaching", description: "Guiding circadian rhythm alignment, evening screen cut-offs, and relaxation rituals." },
    ],
    whenToSeekUrgentCare: [
      "Active thoughts of self-harm or suicide (reach out immediately to emergency mental health crisis services or hospital ER)",
      "Severe acute panic with crushing chest pain (always rule out cardiac causes first)",
    ],
    faqs: [
      { question: "Are homeopathic sleep remedies habit-forming or sedating?", answer: "No. Homeopathic remedies are completely non-addictive and do not cause morning grogginess or physical dependency." },
      { question: "Can I take homeopathy if I am already taking anti-depressants or anxiolytics?", answer: "Yes, you can take supportive homeopathic care safely alongside prescribed psychiatric medications. Never alter psychiatric dosages on your own." },
    ],
    metaDescription: "Anxiety and insomnia homeopathic support in Lahore with Dr. Noor ul Qamar. Non-addictive, natural calm for restless minds and sound sleep.",
  },
  {
    slug: "epilepsy-support",
    title: "Epilepsy Support",
    category: "General Wellness",
    shortDescription: "Supportive, adjunctive care to promote nervous system stability and emotional calm alongside neurologist treatment.",
    commonConcerns: [
      "Persistent exhaustion, brain fog, and anxiety between seizure episodes",
      "Emotional triggers or sleep deprivation lowering seizure thresholds",
      "Desire for complementary nervous system support",
    ],
    howConsultationWorks: [
      { step: "Neurology Care Alignment", description: "Strictly reviewing neurologist diagnosis, EEG reports, MRI brain scans, and anti-epileptic medications." },
      { step: "Supportive Constitutional Selection", description: "Prescribing gentle, ultra-diluted remedies aimed at supporting nervous resilience and overall vitality." },
      { step: "Strict Non-Discontinuation Contract", description: "Explicit agreement that anti-epileptic drugs (AEDs) will NEVER be stopped or altered without your neurologist." },
      { step: "Quality of Life & Fatigue Review", description: "Supporting mental clarity, restful sleep, and emotional calm." },
    ],
    whenToSeekUrgentCare: [
      "Seizure lasting longer than 5 minutes or multiple seizures without regaining consciousness (Status Epilepticus is an immediate 911/ER medical emergency)",
      "First-ever seizure, or seizure following a head injury",
    ],
    faqs: [
      { question: "Does homeopathy replace anti-seizure medication?", answer: "No. Never stop or reduce your anti-epileptic medication. Homeopathy is offered strictly as an adjunctive therapy to support general health and stress resilience." },
    ],
    metaDescription: "Supportive homeopathic care for individuals with epilepsy with Dr. Noor ul Qamar, Lahore. Gentle nervous system vitality alongside neurologist care.",
  },
  {
    slug: "ear-infection-support",
    title: "Ear Infection Support (Otitis Media)",
    category: "General Wellness",
    shortDescription: "Gentle remedies for earache, recurrent middle ear fluid, Eustachian tube catarrh, and pain.",
    commonConcerns: [
      "Sharp, throbbing ear pain following a common cold or flu",
      "Feeling of fullness, clogged ears, or crackling sounds on swallowing",
      "Recurrent otitis media with effusion in children or adults",
    ],
    howConsultationWorks: [
      { step: "Otoscopic History Review", description: "Reviewing tympanic membrane appearance (bulging, redness, fluid levels, or perforation)." },
      { step: "Pain Modality Profile", description: "Noting whether warmth or cold application relieves earache, and reviewing nasal congestion links." },
      { step: "Eustachian Drainage Remedies", description: "Administering remedies to relieve catarrhal congestion and soothe middle ear inflammation." },
      { step: "Recurrence Prevention", description: "Building mucosal immune resistance to stop recurrent seasonal earaches." },
    ],
    whenToSeekUrgentCare: [
      "Mastoiditis signs: painful red swelling or tenderness behind the ear with high fever",
      "Purulent or bloody ear discharge following acute severe pain (indicates eardrum perforation requiring medical check)",
      "Sudden hearing loss or facial nerve weakness",
    ],
    faqs: [
      { question: "Can homeopathy help recurrent glue ear without grommet surgery?", answer: "Yes, many children and adults with Eustachian tube dysfunction and recurrent fluid accumulation benefit significantly from constitutional homeopathic catarrhal remedies." },
    ],
    metaDescription: "Ear infection and earache homeopathic relief in Lahore with Dr. Noor ul Qamar. Soothe ear pain and support Eustachian drainage.",
  },
  {
    slug: "anaemia-support",
    title: "Anaemia Support",
    category: "General Wellness",
    shortDescription: "Supportive constitutional care to enhance iron absorption, improve vitality, and overcome chronic fatigue.",
    commonConcerns: [
      "Low haemoglobin, low ferritin, pale conjunctiva, and brittle ridged nails",
      "Persistent exhaustion, dizziness when standing quickly, and shortness of breath on stairs",
      "Intolerance to oral iron tablets (severe constipation or stomach cramps)",
    ],
    howConsultationWorks: [
      { step: "Complete Iron Profile Analysis", description: "Reviewing CBC, serum iron, ferritin, TIBC, and ruling out hidden sources of blood loss." },
      { step: "Digestive Absorption Homeopathic Remedy", description: "Prescribing natural remedies that enhance intestinal iron uptake and assimilation." },
      { step: "Dietary Iron Synergy Guidance", description: "Recommending food combinations that boost non-heme and heme iron absorption with Vitamin C." },
      { step: "Haemoglobin Tracking", description: "Retesting CBC and ferritin after 8 to 12 weeks of treatment." },
    ],
    whenToSeekUrgentCare: [
      "Severe acute anaemia: severe chest pain, shortness of breath at rest, extreme pallor, or fainting (requires urgent transfusion/ER evaluation)",
    ],
    faqs: [
      { question: "Does homeopathy replace iron supplements?", answer: "Homeopathy does not directly provide elemental iron molecules, but it optimizes your body's ability to absorb iron from diet and supplements without gastrointestinal distress." },
    ],
    metaDescription: "Anaemia homeopathic support in Lahore with Dr. Noor ul Qamar. Enhance iron absorption, boost energy, and relieve chronic fatigue naturally.",
  },

  // --- CHILD HEALTH ---
  {
    slug: "child-health",
    title: "Child Health & Pediatric Wellness",
    category: "Child Health",
    featured: true,
    shortDescription: "Gentle, sweet-tasting, non-toxic homeopathic care for pediatric recurrent colds, teething, poor appetite, and immunity.",
    commonConcerns: [
      "Frequent catching of colds, coughs, and throat infections with every weather shift or school term",
      "Teething distress: irritability, gum swelling, loose motions, and sleep disturbance",
      "Poor appetite, selective eating, sluggish weight gain, and digestive sluggishness",
      "Pediatric eczema, diaper rash, or recurrent nocturnal bedwetting",
    ],
    howConsultationWorks: [
      { step: "Gentle Child Observation", description: "Observing child's temperament, physical milestones, thermal preferences, sleep habits, and emotional nature." },
      { step: "Sweet-Tasting Dilution Dispensing", description: "Providing gentle, sugar-globule remedies that children love to take without struggle or distress." },
      { step: "Immune Building Foundation", description: "Focusing on constitutional resilience to break the cycle of repeated antibiotic and fever syrup use." },
      { step: "Parental Guidance & Growth Tracking", description: "Guiding parents on balanced pediatric nutrition, hydration, and natural fever management." },
    ],
    whenToSeekUrgentCare: [
      "High persistent fever with lethargy, stiff neck, bulging fontanelle in infants, or purple rash",
      "Signs of pediatric dehydration: no wet diapers for 8 hours, sunken eyes, dry crying without tears",
      "Stridor, barking cough with retractions, or severe breathing distress",
    ],
    faqs: [
      { question: "Is homeopathy safe for infants and toddlers?", answer: "Yes, homeopathic remedies are ultra-diluted, non-toxic, free of synthetic chemical additives, and exceptionally gentle for young developing bodies." },
      { question: "How do children take homeopathic medicines?", answer: "Remedies are dispensed as tiny sweet globules that dissolve instantly on the tongue, making medicine time completely tear-free." },
    ],
    metaDescription: "Pediatric homeopathy in Lahore with Dr. Noor ul Qamar. Gentle, sweet, non-toxic care for children's immunity, colds, and appetite.",
  },

  // --- MEN'S HEALTH ---
  {
    slug: "erectile-dysfunction-mens-wellness",
    title: "Erectile Dysfunction & Men’s Wellness",
    category: "Men's Health",
    featured: true,
    shortDescription: "Confidential, respectful constitutional care for performance anxiety, circulatory vitality, and vitality restoration.",
    commonConcerns: [
      "Difficulty achieving or maintaining firm erections during intimacy",
      "Performance anxiety, work stress, mental exhaustion, and loss of confidence",
      "Underlying vascular sluggishness, smoking history, or diabetes-related nerve fatigue",
    ],
    howConsultationWorks: [
      { step: "Strictly Confidential Intake", description: "Conducting a sensitive, private consultation assessing cardiovascular health, stress, and lifestyle." },
      { step: "Psychosomatic & Vascular Profiling", description: "Differentiating between performance-related autonomic nervousness and organic vascular causes." },
      { step: "Constitutional Vitality Prescription", description: "Administering individualized remedies that invigorate microvascular blood flow and calm nervous apprehension." },
      { step: "Sleep, Exercise & Nitric Oxide Habits", description: "Advising lifestyle measures that support healthy cardiovascular endothelium." },
    ],
    whenToSeekUrgentCare: [
      "Priapism: prolonged, painful erection lasting longer than 4 hours (immediate urological emergency)",
      "Sudden testicular pain or swelling (must rule out testicular torsion in hospital ER)",
    ],
    faqs: [
      { question: "Is the consultation completely private and confidential?", answer: "Yes. All consultations at Dr. Noor ul Qamar Homeopathy Care are strictly confidential, whether conducted in-clinic or through private WhatsApp video/audio." },
      { question: "Do homeopathic remedies contain synthetic stimulants?", answer: "Never. Homeopathic remedies are 100% natural and do not contain sildenafil, synthetic stimulants, or dangerous chemicals." },
    ],
    metaDescription: "Confidential Men's Health & ED homeopathic care in Lahore with Dr. Noor ul Qamar. Natural constitutional vitality and stress relief.",
  },
  {
    slug: "premature-ejaculation-support",
    title: "Premature Ejaculation Support",
    category: "Men's Health",
    shortDescription: "Empathetic, holistic care addressing nervous excitability, pelvic floor tension, and ejaculatory control.",
    commonConcerns: [
      "Inability to delay ejaculation, occurring within one minute of penetration",
      "High autonomic nervous excitability, rapid heart rate, and performance anxiety",
      "Relationship tension, frustration, and diminished sexual confidence",
    ],
    howConsultationWorks: [
      { step: "Ejaculatory Rhythm & History Assessment", description: "Evaluating whether condition is lifelong (primary) or acquired (secondary to stress or prostatitis)." },
      { step: "Autonomic Nervous Regulation", description: "Prescribing deep-acting homeopathic remedies to calm sympathetic nervous hyper-reflexes." },
      { step: "Pelvic Muscle Awareness Guidance", description: "Guiding relaxation of hypertonic pelvic floor musculature." },
      { step: "Progressive Confidence Follow-up", description: "Observing improved sensory control and reduced anxiety over regular follow-ups." },
    ],
    whenToSeekUrgentCare: [
      "Painful ejaculation accompanied by blood in semen, high fever, or severe pelvic pain (requires urologist evaluation for acute prostatitis)",
    ],
    faqs: [
      { question: "How does homeopathy address premature ejaculation?", answer: "Rather than using topical numbing creams that deaden sensation, homeopathy calms central nervous system over-excitability and balances autonomic reflexes." },
    ],
    metaDescription: "Premature ejaculation homeopathic care in Lahore with Dr. Noor ul Qamar. Confidential, natural support for nervous control and confidence.",
  },
  {
    slug: "prostate-enlargement-support",
    title: "Prostate Enlargement Support (BPH)",
    category: "Men's Health",
    shortDescription: "Gentle therapies for Benign Prostatic Hyperplasia, weak urinary stream, nighttime frequency, and urgency.",
    commonConcerns: [
      "Waking up 3 to 6 times every night to urinate (nocturia), disrupting rest",
      "Hesitancy: waiting at the toilet for the urinary stream to start",
      "Weak, interrupted, or dribbling urinary stream with feeling of incomplete bladder emptying",
    ],
    howConsultationWorks: [
      { step: "Prostate Ultrasound & PSA Review", description: "Reviewing post-void residual urine volume (PVR), prostate gland volume in grams, and serum PSA levels." },
      { step: "Prostatic Decongestant Homeopathic Prescription", description: "Selecting specific remedies known to reduce pelvic venous congestion and relax bladder neck tension." },
      { step: "Fluid Timing & Bladder Habits", description: "Advising evening fluid management, avoiding caffeine/alcohol after sunset, and double voiding." },
      { step: "Serial Residual Volume Checks", description: "Tracking reduction in nocturia episodes and improved stream vigor." },
    ],
    whenToSeekUrgentCare: [
      "Acute urinary retention: sudden total inability to pass urine with painful bladder distension (requires immediate catheterization in emergency room)",
      "High fever with severe difficulty urinating (acute bacterial prostatitis)",
    ],
    faqs: [
      { question: "Can homeopathy help me avoid prostate surgery for BPH?", answer: "Many men with mild-to-moderate BPH experience marked improvement in urinary flow and a reduction in nighttime waking, helping maintain bladder health comfortably." },
      { question: "Is a PSA blood test required before starting treatment?", answer: "Yes, Dr. Noor ul Qamar always recommends a recent PSA test and ultrasound to ensure responsible medical monitoring." },
    ],
    metaDescription: "Prostate enlargement (BPH) homeopathic care in Lahore with Dr. Noor ul Qamar. Relieve night urination frequency and weak stream naturally.",
  },
  {
    slug: "warts",
    title: "Warts",
    category: "Skin & Hair",
    shortDescription: "Individualised constitutional homeopathic care for common, plantar, flat, and filiform skin warts without harsh burning or scarring.",
    commonConcerns: [
      "Rough, raised skin growths on fingers, hands, or feet (plantar warts)",
      "Recurrent warts returning after cautery, cryotherapy, or topical acids",
      "Clustered or spreading flat warts on face, neck, or limbs",
      "Tenderness when walking on sole warts or cosmetic discomfort on visible areas",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Rapidly bleeding, ulcerated, darkly pigmented, or irregularly changing skin growths",
      "Warts in patients with diabetes, peripheral neuropathy, or poor foot circulation",
      "Genital or perianal lesions requiring specialist STI/dermatological confirmation",
    ],
    faqs: [
      { question: "Can homeopathy help recurrent warts without cauterisation?", answer: "Homeopathic constitutional assessment focuses on immune resilience so recurrent viral warts are less likely to return after removal or resolution." },
      { question: "How long does wart care usually take?", answer: "Superficial recent warts may respond over several weeks, while deep plantar or long-standing warts typically require 2 to 4 months of consistent follow-up." },
    ],
    metaDescription: "Gentle homeopathic treatment for warts in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Non-scarring care for common and plantar warts.",
    image: "/images/treatments/warts-primary.webp",
    imageAlt: "Clinical dermatology skin examination for warts - Dr. Noor ul Qamar",
    imageCaption: "Gentle, non-scarring dermatological evaluation for persistent skin warts",
    supportingImage: "/images/treatments/warts-secondary.webp",
    supportingImageAlt: "Dermatoscope skin check in modern clinic",
    supportingImageCaption: "Detailed skin morphology review prior to constitutional remedy selection",
  },
  {
    slug: "fungal-infection-ringworm",
    title: "Fungal Infection & Ringworm",
    category: "Skin & Hair",
    shortDescription: "Supportive homeopathic care for recurrent tinea corporis (ringworm), groin, and skin-fold fungal rashes alongside hygiene guidance.",
    commonConcerns: [
      "Circular, itchy, red or scaly patches with clearer centres (tinea)",
      "Stubborn fungal rashes returning after stopping steroid-antifungal creams",
      "Skin-fold irritation (jock itch / athlete's foot) aggravated by sweat and humidity",
      "Darkened, thickened skin from prolonged scratching and repeated flare-ups",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Spreading warmth, pus, red streaks, or fever indicating secondary bacterial cellulitis",
      "Deep boggy scalp swelling (kerion) or hair loss in children",
      "Widespread fungal infection in immunocompromised or diabetic individuals",
    ],
    faqs: [
      { question: "Why do fungal infections keep coming back after steroid creams?", answer: "Over-the-counter steroid combinations temporarily mask redness while suppressing local skin immunity, often making fungal patches spread deeper and rebound." },
      { question: "Is hygiene advice included during consultation?", answer: "Yes, Dr. Noor ul Qamar pairs individualised remedies with practical breathable-clothing, laundering, and skin-drying steps to prevent reinfection." },
    ],
    metaDescription: "Homeopathic care for fungal infection and ringworm in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Stop recurrent skin itching safely.",
    image: "/images/treatments/fungal-infection-ringworm-primary.webp",
    imageAlt: "Clinical skin consultation for fungal infection and ringworm - Dr. Noor ul Qamar",
    imageCaption: "Targeted dermatological intake for recurrent ringworm and tinea skin patches",
    supportingImage: "/images/treatments/fungal-infection-ringworm-secondary.webp",
    supportingImageAlt: "Clean cotton towels and gentle hygiene care for fungal skin prevention",
    supportingImageCaption: "Breathable hygiene habits paired with constitutional skin barrier support",
  },
  {
    slug: "urticaria-hives",
    title: "Urticaria (Hives)",
    category: "Skin & Hair",
    shortDescription: "Calming constitutional homeopathic care for acute and chronic spontaneous urticaria, raised itchy wheals, and temperature triggers.",
    commonConcerns: [
      "Sudden raised red or skin-coloured itchy welts (wheals) shifting across the body",
      "Chronic hives recurring for more than 6 weeks without an obvious food allergy",
      "Flare-ups triggered by heat, cold air, sweat, pressure, or emotional stress",
      "Night-time itching disturbing sleep and daily focus",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Swelling of the lips, tongue, eyelids, or throat (angioedema) with voice hoarseness",
      "Difficulty breathing, wheezing, dizziness, or drop in blood pressure (anaphylaxis — call emergency services immediately)",
      "Hives lasting over 24 hours in one fixed spot leaving bruising or fever",
    ],
    faqs: [
      { question: "Can homeopathy help chronic urticaria without daily drowsiness?", answer: "Constitutional homeopathy aims to calm mast-cell hypersensitivity over time without causing daytime sedation. Never stop emergency rescue antihistamines or epinephrine abruptly." },
      { question: "Do I need allergy tests before consulting?", answer: "Sharing any prior IgE, CBC, thyroid, or trigger diary helps Dr. Noor ul Qamar tailor your evaluation, though it is not mandatory for an initial review." },
    ],
    metaDescription: "Homeopathic treatment for urticaria and chronic hives in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Safe relief for recurrent skin wheals.",
    image: "/images/treatments/urticaria-hives-primary.webp",
    imageAlt: "Clinical assessment for urticaria and allergic skin hives - Dr. Noor ul Qamar",
    imageCaption: "Detailed trigger mapping for acute and chronic spontaneous urticaria",
    supportingImage: "/images/treatments/urticaria-hives-secondary.webp",
    supportingImageAlt: "Dermatologist evaluating skin reactivity in bright clinic",
    supportingImageCaption: "Identifying physical, dietary, and stress-linked urticaria patterns",
  },
  {
    slug: "rosacea",
    title: "Rosacea",
    category: "Skin & Hair",
    shortDescription: "Gentle homeopathic care for persistent facial flushing, cheek redness, visible capillaries, and sensitive acne-like papules.",
    commonConcerns: [
      "Frequent flushing or lingering redness across cheeks, nose, chin, and forehead",
      "Small red bumps or pustules that worsen with harsh acne scrubs or steroids",
      "Stinging, burning facial sensitivity to sun, spicy food, or hot drinks",
      "Dry, gritty, or irritated eyes associated with ocular rosacea",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Eye pain, blurred vision, or severe light sensitivity suggesting corneal involvement",
      "Sudden butterfly rash with fever, joint pain, or kidney symptoms requiring lupus exclusion",
      "Rapidly worsening skin swelling or spreading pustular infection",
    ],
    faqs: [
      { question: "How is rosacea different from ordinary acne?", answer: "Rosacea lacks blackheads and centres around vascular flushing and extreme skin sensitivity, meaning harsh acne peels often worsen irritation." },
      { question: "What daily skincare helps alongside homeopathy?", answer: "Fragrance-free gentle cleansers, mineral sun protection, and lukewarm water help calm barrier reactivity alongside Dr. Noor ul Qamar's constitutional plan." },
    ],
    metaDescription: "Gentle homeopathic care for rosacea facial redness and flushing in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/rosacea-primary.webp",
    imageAlt: "Gentle facial dermatology assessment for rosacea redness - Dr. Noor ul Qamar",
    imageCaption: "Sensitive-skin evaluation for facial flushing and papulopustular rosacea",
    supportingImage: "/images/treatments/rosacea-secondary.webp",
    supportingImageAlt: "Calm gentle skincare routine for sensitive rosacea skin",
    supportingImageCaption: "Barrier-friendly skincare and trigger moderation guidance",
  },
  {
    slug: "keloids",
    title: "Keloids",
    category: "Skin & Hair",
    shortDescription: "Non-surgical homeopathic consultation for raised, firm keloid scars extending beyond original wounds, itching, and tenderness.",
    commonConcerns: [
      "Smooth, raised, firm scar tissue growing larger than the original cut, piercing, or acne spot",
      "Itching, pricking, or tight pulling discomfort over chest, shoulder, or earlobe scars",
      "Recurrence of keloids after previous surgical excision",
      "Preventing abnormal raised scarring after minor skin injuries",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Rapidly ulcerating, bleeding, or painful lesion that does not match prior trauma",
      "Signs of active wound infection including pus, spreading redness, or fever",
      "Joint-crossing contracture restricting normal limb or neck movement",
    ],
    faqs: [
      { question: "Why do keloids often return after surgical cutting?", answer: "Surgery creates a new wound that can stimulate the same overactive fibroblast collagen response unless carefully managed alongside dermatological care." },
      { question: "Can homeopathy soften keloid itching and discomfort?", answer: "Constitutional consultations aim to calm local itching, tightness, and scar tendency while setting realistic expectations about gradual tissue remodelling." },
    ],
    metaDescription: "Homeopathic support for keloids and raised scars in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Gentle non-surgical scar care.",
    image: "/images/treatments/keloids-primary.webp",
    imageAlt: "Clinical scar inspection for keloid tissue - Dr. Noor ul Qamar",
    imageCaption: "Assessment of raised keloid scar borders, firmness, and symptom activity",
    supportingImage: "/images/treatments/keloids-secondary.webp",
    supportingImageAlt: "Dermatology clinic consultation for skin healing",
    supportingImageCaption: "Individualised evaluation of wound-healing tendencies and scar sensitivity",
  },
  {
    slug: "lipoma",
    title: "Lipoma",
    category: "Skin & Hair",
    shortDescription: "Supportive homeopathic evaluation for soft, movable subcutaneous fatty lumps (lipomas) with diagnostic ultrasound guidance.",
    commonConcerns: [
      "Soft, doughy, painless lumps under the skin of arms, back, neck, or thighs",
      "Multiple familial lipomas appearing gradually over the years",
      "Mild aching when a lipoma sits near clothing seams or superficial nerves",
      "Monitoring size and softness safely without rushing to unnecessary procedures",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Hard, fixed, rapidly growing lump larger than 5 cm or deep beneath muscle fascia",
      "Persistent throbbing pain, skin ulceration, or unexplained weight loss",
      "Sudden inflammation, redness, or warmth suggesting an infected epidermoid cyst",
    ],
    faqs: [
      { question: "Should a new lump under the skin be scanned first?", answer: "Yes. Dr. Noor ul Qamar advises an ultrasound or clinician palpation first to confirm a benign lipoma before starting supportive constitutional care." },
      { question: "When is surgical removal recommended instead?", answer: "Large, painful, rapidly enlarging, or nerve-compressing lipomas should be evaluated by a surgeon for safe excision." },
    ],
    metaDescription: "Homeopathic evaluation for benign lipoma fatty lumps in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Evidence-informed care.",
    image: "/images/treatments/lipoma-primary.webp",
    imageAlt: "Diagnostic ultrasound check for subcutaneous lipoma - Dr. Noor ul Qamar",
    imageCaption: "Ultrasound and clinical palpation review for soft subcutaneous lipomas",
    supportingImage: "/images/treatments/lipoma-secondary.webp",
    supportingImageAlt: "Physician examining soft-tissue arm lump in clinic",
    supportingImageCaption: "Distinguishing benign movable lipomas from deeper soft-tissue lesions",
  },
  {
    slug: "molluscum-contagiosum",
    title: "Molluscum Contagiosum",
    category: "Skin & Hair",
    shortDescription: "Gentle, child-friendly homeopathic support for pearly dimpled molluscum bumps without painful scraping or acid burns.",
    commonConcerns: [
      "Small, smooth, pearly-white or pink dome-shaped bumps with a central dimple",
      "Spreading lesions across trunk, armpits, or skin folds in children",
      "Avoiding painful curettage or harsh caustic applications in young kids",
      "Preventing spread among siblings through shared towels or bath sponges",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Redness, swelling, pus, or crusting indicating secondary bacterial infection",
      "Lesions on or near the eyelids causing persistent red eye or blurred vision",
      "Extensive giant lesions in immunocompromised individuals",
    ],
    faqs: [
      { question: "Is homeopathy safe for children with molluscum?", answer: "Yes, gentle oral homeopathic remedies avoid stinging, scarring, or procedural trauma in children while supporting natural immune recognition." },
      { question: "How can we stop molluscum from spreading at home?", answer: "Avoid scratching, cover exposed bumps during play/swimming, and use separate clean towels and washcloths for your child." },
    ],
    metaDescription: "Gentle child-friendly homeopathic care for molluscum contagiosum in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/molluscum-contagiosum-primary.webp",
    imageAlt: "Gentle pediatric dermatology assessment for molluscum contagiosum - Dr. Noor ul Qamar",
    imageCaption: "Painless, child-friendly clinical evaluation for umbilicated molluscum papules",
    supportingImage: "/images/treatments/molluscum-contagiosum-secondary.webp",
    supportingImageAlt: "Clean cotton towels and hygiene routine for children",
    supportingImageCaption: "Household hygiene measures to prevent auto-inoculation and sibling spread",
  },
  {
    slug: "seborrheic-dermatitis",
    title: "Seborrheic Dermatitis",
    category: "Skin & Hair",
    shortDescription: "Targeted homeopathic care for greasy yellowish scalp scales, red flaky eyebrows, nasal creases, and beard-area dermatitis.",
    commonConcerns: [
      "Persistent red, itchy, greasy flaking along the scalp hairline, eyebrows, and ears",
      "Flaring scales beside the nose (nasolabial folds), beard, or upper chest",
      "Rebound redness after stopping medicated shampoos or steroid lotions",
      "Seasonal worsening in cold, dry winter months or high-stress weeks",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Oozing golden crusts, severe pain, or spreading facial swelling",
      "Thick silvery plaques over elbows/knees suggesting psoriasis overlap",
      "Severe refractory flare accompanied by systemic illness",
    ],
    faqs: [
      { question: "Is seborrheic dermatitis contagious or caused by poor hygiene?", answer: "No. It stems from an inflammatory skin reaction to normal scalp yeast (Malassezia) and oil gland activity, not dirtiness." },
      { question: "Can I continue gentle cleansing alongside homeopathic care?", answer: "Yes, mild non-irritating scalp cleansing and stress regulation pair smoothly with Dr. Noor ul Qamar's constitutional evaluation." },
    ],
    metaDescription: "Homeopathic care for seborrheic dermatitis on scalp, eyebrows, and face in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/seborrheic-dermatitis-primary.webp",
    imageAlt: "Scalp and hairline examination for seborrheic dermatitis - Dr. Noor ul Qamar",
    imageCaption: "Evaluating scalp and facial seborrheic flaking patterns and triggers",
    supportingImage: "/images/treatments/seborrheic-dermatitis-secondary.webp",
    supportingImageAlt: "Healthy scalp and gentle hair barrier care",
    supportingImageCaption: "Calm barrier-friendly care to reduce seasonal flaking and redness",
  },
  {
    slug: "herpes-shingles-support",
    title: "Herpes & Shingles Support",
    category: "Skin & Hair",
    shortDescription: "Supportive homeopathic care for post-herpetic nerve tingling, recurrent cold sores, and immune recovery alongside physician care.",
    commonConcerns: [
      "Lingering burning, tingling, or shooting nerve discomfort after shingles rash heals",
      "Recurrent stress- or fever-triggered cold sores around the lips",
      "Supporting overall immune recovery after viral flare-ups",
      "Managing skin sensitivity and sleep disruption during recovery",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Blistering rash near the eye, forehead, or tip of the nose (urgent ophthalmology & antiviral care needed immediately)",
      "New acute shingles rash within 72 hours (seek prompt physician evaluation for antiviral medicines)",
      "High fever, severe headache, neck stiffness, or widespread lesions in immunocompromised patients",
    ],
    faqs: [
      { question: "Should I still see a doctor promptly for acute shingles?", answer: "Yes. Early prescription antivirals within 72 hours of rash onset significantly reduce acute nerve damage and complications. Homeopathy serves as supportive follow-up care." },
      { question: "Can homeopathy help lingering post-herpetic nerve discomfort?", answer: "Constitutional consultations with Dr. Noor ul Qamar focus on soothing nerve hypersensitivity and supporting restful sleep during recovery." },
    ],
    metaDescription: "Supportive homeopathic care for shingles recovery, post-herpetic discomfort, and cold sores with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P), Lahore.",
    image: "/images/treatments/herpes-shingles-support-primary.webp",
    imageAlt: "Calm dermatology and nerve comfort review for shingles recovery - Dr. Noor ul Qamar",
    imageCaption: "Supportive recovery evaluation alongside standard physician antiviral guidance",
    supportingImage: "/images/treatments/herpes-shingles-support-secondary.webp",
    supportingImageAlt: "Restful immune recovery and calm sleep lifestyle",
    supportingImageCaption: "Stress reduction and restorative rest to help lower viral flare frequency",
  },
  {
    slug: "foot-corns-calluses",
    title: "Foot Corns & Calluses",
    category: "Skin & Hair",
    shortDescription: "Gentle homeopathic care for painful thickened foot corns and calluses on soles or toes without sharp cutting risks.",
    commonConcerns: [
      "Hard, painful central core corns on soles or tops of toes making walking difficult",
      "Thickened rough callus pads returning repeatedly after pumice filing or pads",
      "Pressure soreness from tight footwear, flat feet, or prolonged standing",
      "Preventing recurrent skin thickening on weight-bearing pressure points",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Any foot corn, ulcer, or skin crack in a person with diabetes or poor circulation (see a podiatrist immediately)",
      "Redness, pus, throbbing warmth, or bleeding around the thickened skin",
      "Severe foot deformity causing inability to bear weight",
    ],
    faqs: [
      { question: "How can I tell a foot corn apart from a plantar wart?", answer: "Corns sit over bony pressure points and hurt most with direct inward pressure, whereas plantar warts often show pinpoint black dots and hurt when squeezed side-to-side." },
      { question: "Do footwear changes matter during homeopathic treatment?", answer: "Yes, cushioned wide-toe shoes and silicone pressure pads work hand-in-hand with Dr. Noor ul Qamar's constitutional remedy plan." },
    ],
    metaDescription: "Homeopathic care for painful foot corns and calluses in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Safe non-cutting relief.",
    image: "/images/treatments/foot-corns-calluses-primary.webp",
    imageAlt: "Podiatry and skin comfort check for foot corns - Dr. Noor ul Qamar",
    imageCaption: "Distinguishing pressure corns and calluses from plantar warts safely",
    supportingImage: "/images/treatments/foot-corns-calluses-secondary.webp",
    supportingImageAlt: "Comfortable supportive footwear for pressure relief",
    supportingImageCaption: "Footwear pressure offload combined with constitutional skin softening care",
  },
  {
    slug: "menopause-support",
    title: "Menopause Support",
    category: "Women's Health",
    shortDescription: "Natural, non-hormonal homeopathic support for hot flashes, night sweats, mood shifts, and sleep comfort during perimenopause and menopause.",
    commonConcerns: [
      "Sudden daytime hot flashes and drenching night sweats interrupting sleep",
      "Perimenopausal irregular heavy or skipped cycles during the transition years",
      "Irritability, low mood, brain fog, and heightened anxiety",
      "Joint stiffness, vaginal dryness, and bone/cardiovascular wellness guidance",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Any vaginal bleeding occurring 12 months or more after your final period (requires prompt gynaecological evaluation)",
      "Soaking menstrual flooding during perimenopause causing dizziness or severe anaemia",
      "Chest pain, palpitations, or shortness of breath",
    ],
    faqs: [
      { question: "Is homeopathic menopause support hormone-free?", answer: "Yes. Homeopathic remedies contain no synthetic oestrogen or progesterone, making them a gentle non-hormonal option discussed during private consultation." },
      { question: "Can I consult online from outside Lahore?", answer: "Yes, Dr. Noor ul Qamar provides confidential audio/video menopause consultations worldwide." },
    ],
    metaDescription: "Non-hormonal homeopathic menopause support in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Relief for hot flashes and sleep.",
    image: "/images/treatments/menopause-support-primary.webp",
    imageAlt: "Serene women's health consultation for menopause support - Dr. Noor ul Qamar",
    imageCaption: "Private, non-hormonal constitutional support through perimenopause and menopause",
    supportingImage: "/images/treatments/menopause-support-secondary.webp",
    supportingImageAlt: "Balanced nutrition, chamomile tea and restful sleep setting",
    supportingImageCaption: "Nutrition, calcium/vitamin D, and sleep hygiene guidance during hormonal transition",
  },
  {
    slug: "amenorrhea",
    title: "Amenorrhea (Absent Periods)",
    category: "Women's Health",
    shortDescription: "Investigating and supporting secondary amenorrhea (missed/stopped periods) with hormone lab review and constitutional homeopathic care.",
    commonConcerns: [
      "Missing menstrual periods for 3 or more consecutive months (secondary amenorrhea)",
      "Periods stopping after stress, rapid weight loss, or stopping oral contraceptives",
      "Associated hormonal acne, fatigue, or unexplained weight changes",
      "Restoring regular natural ovulation before planning pregnancy",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Possible pregnancy (always check a urine pregnancy test first for missed periods)",
      "Sudden milky nipple discharge, severe headaches, or vision changes (possible pituitary prolactinoma)",
      "Primary amenorrhea (no period by age 15–16) requiring specialist endocrinology/gynaecology workup",
    ],
    faqs: [
      { question: "What blood tests help during an amenorrhea consultation?", answer: "Pregnancy testing, TSH, prolactin, FSH, LH, and pelvic ultrasound help identify whether PCOS, thyroid imbalance, stress, or low body weight is driving missed cycles." },
      { question: "Does Dr. Noor ul Qamar coordinate with lab reports?", answer: "Yes, sharing your hormone panel and ultrasound via private WhatsApp helps guide safe, targeted constitutional care." },
    ],
    metaDescription: "Homeopathic consultation for amenorrhea and missed periods in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/amenorrhea-primary.webp",
    imageAlt: "Menstrual cycle tracking and hormonal wellness assessment for amenorrhea",
    imageCaption: "Reviewing cycle history, stress load, and endocrine balance privately",
    supportingImage: "/images/treatments/amenorrhea-secondary.webp",
    supportingImageAlt: "Hormone blood test laboratory evaluation",
    supportingImageCaption: "Correlating thyroid, prolactin, and ovarian hormone panels safely",
  },
  {
    slug: "ovarian-cyst-support",
    title: "Ovarian Cyst Support",
    category: "Women's Health",
    shortDescription: "Private homeopathic consultation and ultrasound follow-up support for functional ovarian cysts, pelvic ache, and cycle regularity.",
    commonConcerns: [
      "Recurrent functional (follicular or corpus luteum) ovarian cysts seen on ultrasound",
      "Dull one-sided lower pelvic ache, bloating, or pain during periods",
      "Irregular menstrual timing linked with ovarian cyst formation",
      "Calm monitoring alongside serial pelvic ultrasounds to avoid unnecessary worry",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden, severe, stabbing lower abdominal pain with nausea, vomiting, or fever (possible ovarian torsion or rupture — go to Hospital ER immediately)",
      "Dizziness, fainting, rapid pulse, or cold sweats suggesting internal bleeding",
      "New ovarian cyst appearing after menopause (requires urgent gynaecological oncology screening)",
    ],
    faqs: [
      { question: "Can functional ovarian cysts shrink or resolve over time?", answer: "Many simple functional cysts resolve naturally over 1 to 3 cycles. Dr. Noor ul Qamar reviews your pelvic ultrasound to track size safely alongside constitutional care." },
      { question: "When is surgery necessary for an ovarian cyst?", answer: "Very large, persistent, complex, post-menopausal, or twisted (torsion) cysts require prompt gynaecological surgical care." },
    ],
    metaDescription: "Supportive homeopathic care for ovarian cysts in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Ultrasound-guided private care.",
    image: "/images/treatments/ovarian-cyst-support-primary.webp",
    imageAlt: "Pelvic ultrasound monitoring for ovarian cyst care - Dr. Noor ul Qamar",
    imageCaption: "Ultrasound-informed women's health review for simple and functional ovarian cysts",
    supportingImage: "/images/treatments/ovarian-cyst-support-secondary.webp",
    supportingImageAlt: "Private women's health doctor consultation",
    supportingImageCaption: "Empathetic constitutional case-taking for pelvic comfort and cycle balance",
  },
  {
    slug: "fibroadenoma-support",
    title: "Fibroadenoma Support",
    category: "Women's Health",
    shortDescription: "Supportive homeopathic care for benign breast fibroadenomas and premenstrual breast tenderness alongside diagnostic breast imaging.",
    commonConcerns: [
      "Smooth, firm, rubbery, painless movable lump confirmed benign on ultrasound/FNAC",
      "Pre-menstrual heaviness, soreness, or cyclic breast tenderness",
      "Anxiety over recurring benign fibroadenomas in young women",
      "Safe constitutional follow-up alongside regular breast specialist monitoring",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Any new undiagnosed breast lump (must first be evaluated via clinical breast exam, ultrasound/mammogram, or biopsy to rule out malignancy)",
      "Skin dimpling, orange-peel texture, nipple inversion, or bloody nipple discharge",
      "Rapidly enlarging, hard, fixed lump or swollen underarm lymph nodes",
    ],
    faqs: [
      { question: "Must a breast lump be diagnosed before homeopathic care?", answer: "Always. A breast ultrasound (and biopsy if advised by your surgeon/gynaecologist) is mandatory first to confirm benign fibroadenoma." },
      { question: "Can homeopathy help cyclic breast tenderness around periods?", answer: "Yes, Dr. Noor ul Qamar addresses hormonal breast soreness and constitutional balance while coordinating with your regular imaging schedule." },
    ],
    metaDescription: "Supportive homeopathic care for benign breast fibroadenoma in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/fibroadenoma-support-primary.webp",
    imageAlt: "Women's health screening and diagnostic review for breast fibroadenoma",
    imageCaption: "Ultrasound-confirmed benign fibroadenoma support and tenderness relief",
    supportingImage: "/images/treatments/fibroadenoma-support-secondary.webp",
    supportingImageAlt: "Private clinical report review on clean clinic desk",
    supportingImageCaption: "Careful correlation with breast ultrasound and specialist follow-up",
  },
  {
    slug: "bartholin-cyst-support",
    title: "Bartholin Cyst Support",
    category: "Women's Health",
    shortDescription: "Discreet, gentle homeopathic support for recurring non-infected Bartholin gland cysts, swelling comfort, and sitz-bath care.",
    commonConcerns: [
      "Painless or mildly tender pea-to-marble swelling near the vaginal opening",
      "Recurrent Bartholin duct blockage and swelling after sitting or friction",
      "Discomfort during walking or intimate activity",
      "Private female-sensitive or confidential online guidance",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Severe throbbing pain, hot swollen red lump, fever, or pus discharge (Bartholin abscess requiring prompt gynaecological drainage & antibiotics)",
      "Any new Bartholin swelling in a woman over age 40 (needs specialist biopsy to rule out rare gland pathology)",
      "Difficulty walking or urinating due to acute swelling",
    ],
    faqs: [
      { question: "When does a Bartholin cyst need immediate medical drainage?", answer: "If it turns into a hot, acutely painful abscess with fever, prompt clinic drainage (Word catheter/marsupialisation) and medical care are essential." },
      { question: "Are consultations completely confidential?", answer: "Yes. Dr. Noor ul Qamar maintains strict clinical privacy for all sensitive women's health discussions." },
    ],
    metaDescription: "Discreet homeopathic support for recurrent Bartholin cyst in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/bartholin-cyst-support-primary.webp",
    imageAlt: "Private modern women's clinic consultation room for Bartholin cyst care",
    imageCaption: "Confidential gynaecological wellness guidance and warm sitz-bath support",
    supportingImage: "/images/treatments/bartholin-cyst-support-secondary.webp",
    supportingImageAlt: "Soothing herbal tea and warm bath recovery care",
    supportingImageCaption: "Gentle comfort measures paired with constitutional follow-up",
  },
  {
    slug: "varicocele-support",
    title: "Varicocele Support",
    category: "Men's Health",
    shortDescription: "Confidential homeopathic support for mild Grade I–II varicocele dragging ache, venous tone, and male reproductive comfort.",
    commonConcerns: [
      "Dull dragging or heavy scrotal ache worse after prolonged standing or heat",
      "Grade I–II varicocele diagnosed on scrotal Doppler ultrasound",
      "Concern over scrotal warmth and sperm parameter impact",
      "Supportive venous and lifestyle care alongside urological follow-up",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden, severe, acute testicular pain with swelling or nausea (possible testicular torsion — Hospital ER immediately!)",
      "Sudden right-sided varicocele appearing in an older adult or a lump that does not flatten when lying down",
      "Fever, chills, or acute hot tender scrotum (epididymo-orchitis)",
    ],
    faqs: [
      { question: "Can homeopathy help mild varicocele aching?", answer: "Individualised consultations aim to ease dragging venous heaviness alongside supportive scrotal underwear, cooling habits, and avoiding prolonged standing." },
      { question: "When is urological microsurgery advised?", answer: "High-grade varicoceles with severe pain, testicular atrophy, or persistent impaired semen parameters should be reviewed with a urologist for varicocelectomy." },
    ],
    metaDescription: "Confidential homeopathic support for varicocele ache and male wellness in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/varicocele-support-primary.webp",
    imageAlt: "Private male urology consultation for varicocele support - Dr. Noor ul Qamar",
    imageCaption: "Confidential urological history and Doppler ultrasound correlation",
    supportingImage: "/images/treatments/varicocele-support-secondary.webp",
    supportingImageAlt: "Active male circulation and healthy lifestyle",
    supportingImageCaption: "Venous-friendly posture, supportive wear, and vascular wellness habits",
  },
  {
    slug: "low-sperm-count-support",
    title: "Low Sperm Count (Oligospermia) Support",
    category: "Men's Health",
    shortDescription: "Discreet homeopathic and lifestyle consultation for oligospermia, motility support, stress reduction, and semen analysis review.",
    commonConcerns: [
      "Reduced sperm concentration or sluggish motility (asthenozoospermia) on semen analysis",
      "High oxidative stress from smoking, heat exposure, poor sleep, or desk work",
      "Fertility-related anxiety affecting couple confidence",
      "Structured 90-day lifestyle, nutrition, and constitutional follow-up",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden testicular pain, trauma, or swelling",
      "Zero sperm (azoospermia) or severe hormonal deficiency requiring specialist reproductive urology and karyotyping",
      "Urethral discharge, fever, or painful urination indicating acute infection",
    ],
    faqs: [
      { question: "Why do sperm evaluations take about 3 months?", answer: "Human spermatogenesis (full sperm maturation cycle) takes roughly 72 to 90 days, so repeat semen analysis is usually checked after 3 months of consistent care." },
      { question: "Should I share my semen analysis and hormone reports?", answer: "Yes, reviewing your semen analysis, FSH/testosterone, and scrotal Doppler privately helps Dr. Noor ul Qamar tailor a realistic, evidence-informed plan." },
    ],
    metaDescription: "Confidential homeopathic consultation for low sperm count (oligospermia) in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/low-sperm-count-support-primary.webp",
    imageAlt: "Fertility laboratory microscope analysis for oligospermia support",
    imageCaption: "Reviewing semen concentration, motility, and morphology privately",
    supportingImage: "/images/treatments/low-sperm-count-support-secondary.webp",
    supportingImageAlt: "Antioxidant-rich walnuts, almonds and healthy nutrition",
    supportingImageCaption: "90-day antioxidant nutrition, heat avoidance, and stress-sleep alignment",
  },
  {
    slug: "azoospermia-male-fertility-support",
    title: "Azoospermia & Male Fertility Support",
    category: "Men's Health",
    shortDescription: "Honest, confidential supportive consultation for men navigating azoospermia diagnostics, stress, and reproductive urology coordination.",
    commonConcerns: [
      "Understanding obstructive vs non-obstructive azoospermia reports calmly",
      "Emotional stress, sleep strain, and general vitality support during workup",
      "Coordinating constitutional wellness alongside specialist urological care",
      "Strict confidentiality and clear, realistic communication",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Acute testicular swelling, pain, or fever",
      "Confirmed azoospermia must be evaluated by a reproductive urologist (hormones, genetics, micro-TESE options) — never rely solely on alternative care",
    ],
    faqs: [
      { question: "Can homeopathy alone resolve genetic or complete obstructive azoospermia?", answer: "No — honest medical care requires a reproductive urologist to distinguish blockage from production failure using FSH, genetic tests, and ultrasound. Homeopathy offers supportive wellbeing and vitality care alongside specialist treatment." },
      { question: "Is my consultation strictly private?", answer: "Yes, all records and discussions with Dr. Noor ul Qamar remain strictly confidential." },
    ],
    metaDescription: "Confidential supportive male fertility and azoospermia guidance in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/azoospermia-male-fertility-support-primary.webp",
    imageAlt: "Clinical diagnostic laboratory review for male fertility support",
    imageCaption: "Clear, honest guidance alongside reproductive urology diagnostics",
    supportingImage: "/images/treatments/azoospermia-male-fertility-support-secondary.webp",
    supportingImageAlt: "Private couple wellness consultation with doctor",
    supportingImageCaption: "Confidential emotional, vitality, and lifestyle support for couples",
  },
  {
    slug: "ulcerative-colitis-support",
    title: "Ulcerative Colitis Support",
    category: "Digestive Health",
    shortDescription: "Supportive homeopathic and dietary guidance alongside gastroenterology care to ease flare discomfort, bowel urgency, and fatigue.",
    commonConcerns: [
      "Frequent loose stools, urgency, and lower abdominal cramping during mild-moderate flares",
      "Stress-triggered bowel sensitivity and fatigue between remission cycles",
      "Gentle low-residue meal pacing alongside prescribed IBD medications",
      "Supportive nutritional and hydration habits to protect energy and iron levels",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "More than 6 bloody stools per day, high fever, rapid heart rate, or severe abdominal distension (severe acute colitis — go to Hospital ER immediately!)",
      "Never stop prescribed mesalamine, biologics, or steroids without your gastroenterologist's supervision",
      "Signs of severe dehydration, fainting, or persistent rectal bleeding",
    ],
    faqs: [
      { question: "Should I stop my prescribed IBD medicines during homeopathic care?", answer: "Never. Ulcerative colitis requires ongoing gastroenterological monitoring and prescribed anti-inflammatory therapy; homeopathy is strictly supportive." },
      { question: "What dietary habits help during a mild flare?", answer: "Small, frequent bland meals, oral hydration, and temporary reduction of raw insoluble roughage and spicy triggers are reviewed during consultation." },
    ],
    metaDescription: "Supportive homeopathic care for ulcerative colitis alongside gastroenterology treatment with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P), Lahore & online.",
    image: "/images/treatments/ulcerative-colitis-support-primary.webp",
    imageAlt: "Digestive consultation for ulcerative colitis support - Dr. Noor ul Qamar",
    imageCaption: "Complementary digestive and stress-resilience support alongside IBD care",
    supportingImage: "/images/treatments/ulcerative-colitis-support-secondary.webp",
    supportingImageAlt: "Soothing oatmeal bowl and hydration for gentle gut comfort",
    supportingImageCaption: "Gentle flare-friendly nutrition and hydration guidance",
  },
  {
    slug: "celiac-disease-support",
    title: "Celiac Disease Support",
    category: "Digestive Health",
    shortDescription: "Supportive homeopathic digestive and nutritional guidance alongside strict lifelong gluten-free living for celiac recovery.",
    commonConcerns: [
      "Lingering bloating, gas, and gut sensitivity after accidental gluten cross-contact",
      "Supporting nutrient absorption, energy, and recovery after diagnosis",
      "Practical Pakistani/global gluten-free meal swaps (millet, rice, corn, lentils)",
      "Managing associated fatigue, iron deficiency, or skin sensitivity",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Severe refractory diarrhoea, marked weight loss, or persistent vomiting",
      "Do NOT reintroduce wheat/gluten — strict lifelong gluten avoidance is the only proven protection against intestinal villous damage",
      "Severe anaemia, bone fractures, or growth faltering in children",
    ],
    faqs: [
      { question: "Can homeopathy allow a celiac patient to eat wheat safely?", answer: "No. Celiac disease is an autoimmune reaction to gluten; lifelong 100% gluten avoidance is essential. Homeopathy supports gut comfort, recovery from accidental exposure, and overall vitality." },
      { question: "Should blood tests be done before starting a gluten-free diet?", answer: "Yes, tTG-IgA antibody testing must be done while still eating gluten so the diagnosis is accurate." },
    ],
    metaDescription: "Supportive homeopathic care for celiac disease recovery and gluten-free digestive comfort with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/celiac-disease-support-primary.webp",
    imageAlt: "Gluten-free whole grains and digestive wellness for celiac disease support",
    imageCaption: "Supporting mucosal recovery alongside strict lifelong gluten-free nutrition",
    supportingImage: "/images/treatments/celiac-disease-support-secondary.webp",
    supportingImageAlt: "Fresh gluten-free vegetable rice bowl for digestive comfort",
    supportingImageCaption: "Nutrient-dense gluten-free meal guidance and iron/vitamin monitoring",
  },
  {
    slug: "mouth-ulcers",
    title: "Mouth Ulcers (Canker Sores)",
    category: "Digestive Health",
    shortDescription: "Gentle homeopathic care for recurrent painful aphthous mouth ulcers on tongue, cheeks, or gums alongside nutritional checks.",
    commonConcerns: [
      "Repeated painful round sores inside cheeks, lips, or under the tongue",
      "Stinging discomfort when eating citrus, spicy food, or brushing teeth",
      "Ulcers triggered by stress, accidental cheek biting, or stomach acidity",
      "Screening for underlying B12, iron, folate, or zinc deficiencies",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Any single mouth ulcer lasting longer than 3 weeks without healing (urgent dental/ENT check required to rule out oral cancer)",
      "High fever, widespread blistering across lips/eyes/genitals, or inability to swallow fluids",
      "Recurrent deep ulcers paired with genital ulcers or eye inflammation (possible Behcet's disease)",
    ],
    faqs: [
      { question: "Why do mouth ulcers keep coming back?", answer: "Recurrent aphthous ulcers often link to minor cheek trauma, SLS toothpaste irritation, stress, or low vitamin B12, iron, and folate levels." },
      { question: "What blood tests help if ulcers are frequent?", answer: "Checking CBC, serum vitamin B12, ferritin, and folate helps address nutritional triggers alongside Dr. Noor ul Qamar's constitutional remedy." },
    ],
    metaDescription: "Homeopathic care for recurrent mouth ulcers and canker sores in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/mouth-ulcers-primary.webp",
    imageAlt: "Dental and oral examination for recurrent mouth ulcers",
    imageCaption: "Evaluating recurrent aphthous sores and nutritional/digestive triggers",
    supportingImage: "/images/treatments/mouth-ulcers-secondary.webp",
    supportingImageAlt: "Fresh vitamin-rich fruits and clean hydration",
    supportingImageCaption: "Nutritional replenishment and gentle oral care guidance",
  },
  {
    slug: "diverticulitis-support",
    title: "Diverticulitis Support",
    category: "Digestive Health",
    shortDescription: "Supportive homeopathic and fibre-hydration lifestyle care for chronic diverticular discomfort alongside medical monitoring.",
    commonConcerns: [
      "Recurrent mild left lower abdominal cramping and alternating bowel habits",
      "Bloating and sluggish colonic transit after previous uncomplicated diverticulitis",
      "Transitioning safely between flare liquids and long-term high-fibre meals",
      "Preventing straining and constipation to lower pouch pressure",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden severe left lower abdominal pain with fever, chills, vomiting, or rigid abdomen (acute diverticulitis/perforation — Hospital ER immediately!)",
      "Bright red rectal bleeding or inability to pass gas or stool",
    ],
    faqs: [
      { question: "Can homeopathy replace antibiotics in acute feverish diverticulitis?", answer: "No. Acute diverticulitis with fever and severe abdominal pain requires urgent physician assessment, CT imaging, and prescribed medical/antibiotic care." },
      { question: "What helps prevent future flares during remission?", answer: "Gradual dietary fibre, generous water intake, daily walking, and avoiding constipation—reviewed alongside Dr. Noor ul Qamar's digestive follow-up." },
    ],
    metaDescription: "Supportive homeopathic digestive care for diverticular wellness in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/diverticulitis-support-primary.webp",
    imageAlt: "High-fiber oatmeal and vegetables for long-term diverticular digestive health",
    imageCaption: "Preventive hydration and fibre pacing during uncomplicated remission",
    supportingImage: "/images/treatments/diverticulitis-support-secondary.webp",
    supportingImageAlt: "Digestive health consultation and lifestyle review",
    supportingImageCaption: "Coordinating gentle bowel support alongside gastroenterological care",
  },
  {
    slug: "adenoids-support",
    title: "Adenoids Support",
    category: "Respiratory Health",
    shortDescription: "Gentle pediatric homeopathic support for enlarged adenoids, mouth breathing, snoring, and recurrent childhood throat/ear congestion.",
    commonConcerns: [
      "Child breathing through an open mouth especially while sleeping",
      "Loud childhood snoring, nasal speech, and restless sleep",
      "Repeated colds triggering middle-ear fluid or blocked nose",
      "Exploring gentle constitutional support alongside ENT monitoring",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Pauses in breathing during sleep (obstructive sleep apnoea), gasping, or daytime extreme sleepiness",
      "Failure to thrive, severe swallowing difficulty, or recurrent ear infections threatening hearing",
      "High fever with neck stiffness or severe breathing distress",
    ],
    faqs: [
      { question: "Do enlarged adenoids always need surgery?", answer: "Mild to moderate adenoid hypertrophy often shrinks naturally as children grow; ENT surgery is mainly considered for severe sleep apnoea or persistent ear fluid affecting hearing." },
      { question: "Is homeopathy easy for young children to take?", answer: "Yes, Dr. Noor ul Qamar prescribes gentle, pleasant-tasting pediatric formulations tailored to your child's immunity." },
    ],
    metaDescription: "Gentle pediatric homeopathic support for enlarged adenoids in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/adenoids-support-primary.webp",
    imageAlt: "Pediatric ENT throat and airway assessment for enlarged adenoids",
    imageCaption: "Gentle pediatric consultation for nasal airway comfort and immunity",
    supportingImage: "/images/treatments/adenoids-support-secondary.webp",
    supportingImageAlt: "Child sleeping peacefully with unobstructed breathing",
    supportingImageCaption: "Supporting restful sleep and reducing recurrent upper-airway congestion",
  },
  {
    slug: "nasal-polyps-support",
    title: "Nasal Polyps Support",
    category: "Respiratory Health",
    shortDescription: "Supportive homeopathic care for benign inflammatory nasal polyps, chronic nasal stuffiness, post-nasal drip, and reduced smell.",
    commonConcerns: [
      "Persistent two-sided nasal blockage making nose breathing difficult",
      "Reduced or lost sense of smell (anosmia) and taste",
      "Continuous post-nasal drip, sinus pressure, and morning congestion",
      "Preventing polyp regrowth after previous sinus procedures",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "One-sided nasal blockage with blood-stained discharge, facial numbness, or double vision (requires urgent ENT endoscopy/CT)",
      "Severe sudden headache, high fever, or swelling around an eye",
      "Asthma attacks triggered by aspirin/NSAIDs (Samter's triad — avoid NSAIDs and alert your physician)",
    ],
    faqs: [
      { question: "Can homeopathy help reduce sinus congestion around nasal polyps?", answer: "Constitutional care aims to calm chronic mucosal allergy inflammation alongside saline irrigation and ENT follow-up." },
      { question: "When is ENT surgery required for nasal polyps?", answer: "Large polyps completely obstructing airflow or unresponsive to medical sprays may require endoscopic sinus surgery (FESS) alongside ongoing inflammation control." },
    ],
    metaDescription: "Supportive homeopathic care for nasal polyps and chronic sinus blockage in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/nasal-polyps-support-primary.webp",
    imageAlt: "ENT sinus and nasal examination for nasal polyps support",
    imageCaption: "Evaluating chronic allergic sinus inflammation and nasal airflow",
    supportingImage: "/images/treatments/nasal-polyps-support-secondary.webp",
    supportingImageAlt: "Fresh mountain air breathing and nasal relief",
    supportingImageCaption: "Saline rinsing and allergen control paired with constitutional care",
  },
  {
    slug: "deviated-nasal-septum-support",
    title: "Deviated Nasal Septum (DNS) Support",
    category: "Respiratory Health",
    shortDescription: "Supportive homeopathic care to reduce mucosal swelling, allergic congestion, and sinus headaches in mild-to-moderate DNS.",
    commonConcerns: [
      "Alternating or one-sided nasal stuffiness aggravated by dust or weather changes",
      "Recurrent sinus pressure headaches and post-nasal drip around a crooked septum",
      "Dry mouth and snoring during sleep from blocked nasal airflow",
      "Reducing overlapping mucosal inflammation before considering surgery",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Severe facial trauma, sudden bridge deformity, or septal haematoma after injury",
      "Frequent heavy unexplained nosebleeds or unilateral foul/bloody discharge",
      "Severe obstructive sleep apnoea",
    ],
    faqs: [
      { question: "Can homeopathy straighten a bent nasal bone/cartilage?", answer: "No physical remedy can straighten structural bone or cartilage—only septoplasty corrects severe anatomical deviation. However, treating overlapping allergic mucosal swelling often significantly improves breathing comfort." },
      { question: "Who benefits most from supportive care?", answer: "Patients with mild DNS whose blockage mainly fluctuates with colds, dust allergies, and turbinate swelling." },
    ],
    metaDescription: "Supportive homeopathic care for DNS-related nasal congestion and sinus comfort in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/deviated-nasal-septum-support-primary.webp",
    imageAlt: "ENT nasal airway check for deviated nasal septum congestion",
    imageCaption: "Managing overlapping mucosal and allergic swelling in mild-moderate DNS",
    supportingImage: "/images/treatments/deviated-nasal-septum-support-secondary.webp",
    supportingImageAlt: "Deep fresh outdoor breathing wellness walk",
    supportingImageCaption: "Nasal saline care and allergen reduction for clearer breathing",
  },
  {
    slug: "vertigo-balance-support",
    title: "Vertigo & Balance Support",
    category: "General Wellness",
    shortDescription: "Supportive homeopathic consultation for recurrent spinning dizziness, inner-ear balance sensitivity, and cervical/stress triggers.",
    commonConcerns: [
      "Brief spinning sensations when rolling over in bed or looking up (BPPV pattern)",
      "Recurrent episodes of fullness in the ear, dizziness, and nausea",
      "Neck-stiffness or stress-linked lightheadedness and unsteadiness",
      "Safe guidance alongside ENT positional manoeuvres (Epley) and diagnostics",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden dizziness accompanied by slurred speech, facial droop, arm weakness, double vision, or inability to walk (possible stroke — Hospital ER immediately!)",
      "Sudden vertigo with new severe headache, neck stiffness, or chest pain/fainting",
      "Sudden unilateral hearing loss",
    ],
    faqs: [
      { question: "What causes most benign vertigo episodes?", answer: "Inner-ear crystal displacement (BPPV), viral vestibular neuritis, Meniere's fluid changes, and vestibular migraine are common causes evaluated by your doctor." },
      { question: "Do positional exercises still help alongside consultation?", answer: "Yes, ENT-guided Epley manoeuvres for BPPV and hydration pair safely with Dr. Noor ul Qamar's constitutional evaluation." },
    ],
    metaDescription: "Supportive homeopathic care for vertigo and inner-ear balance in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/vertigo-balance-support-primary.webp",
    imageAlt: "ENT vestibular and inner-ear balance evaluation for vertigo",
    imageCaption: "Careful triage separating benign inner-ear vertigo from urgent neurological signs",
    supportingImage: "/images/treatments/vertigo-balance-support-secondary.webp",
    supportingImageAlt: "Calm seated meditation and steady balance posture",
    supportingImageCaption: "Vestibular rehabilitation and trigger moderation alongside constitutional care",
  },
  {
    slug: "tinnitus-support",
    title: "Tinnitus (Ringing in Ears) Support",
    category: "General Wellness",
    shortDescription: "Supportive homeopathic and stress-sleep consultation for persistent ear ringing, buzzing, or hissing alongside audiology screening.",
    commonConcerns: [
      "Constant or intermittent ringing, buzzing, whistling, or crickets sound in one or both ears",
      "Worse awareness of ringing in quiet bedrooms at night disturbing sleep",
      "Tinnitus worsened by neck tension, jaw clenching (TMJ), or high stress",
      "Coordinating with earwax checks and pure-tone audiometry",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Tinnitus accompanied by sudden hearing loss in one ear within 24–72 hours (urgent ENT steroid evaluation needed)",
      "Pulsatile whooshing tinnitus matching your heartbeat (requires vascular imaging)",
      "Tinnitus with vertigo, facial weakness, or ear discharge",
    ],
    faqs: [
      { question: "Should I get my ears checked for wax and hearing first?", answer: "Yes, simple impacted earwax or treatable middle-ear fluid should always be ruled out by an ENT/audiologist first." },
      { question: "How does Dr. Noor ul Qamar support chronic tinnitus?", answer: "Constitutional care focuses on easing stress amplification, jaw/neck tension, and sleep quality alongside sound enrichment." },
    ],
    metaDescription: "Supportive homeopathic care for tinnitus and ear ringing in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/tinnitus-support-primary.webp",
    imageAlt: "Person covering ears due to tinnitus ringing discomfort",
    imageCaption: "Reviewing audiology findings, stress triggers, and sleep hygiene",
    supportingImage: "/images/treatments/tinnitus-support-secondary.webp",
    supportingImageAlt: "Peaceful quiet forest relaxation for tinnitus stress relief",
    supportingImageCaption: "Sound enrichment and relaxation routines to calm tinnitus perception",
  },
  {
    slug: "chalazion-stye-support",
    title: "Chalazion & Stye Support",
    category: "General Wellness",
    shortDescription: "Gentle homeopathic support for recurrent eyelid styes and painless chalazion oil-gland bumps alongside warm eyelid hygiene.",
    commonConcerns: [
      "Painless, firm rounded lump inside the upper or lower eyelid (chalazion)",
      "Recurrent tender pimple-like eyelid margin bumps (styes)",
      "Preventing repeated meibomian gland blockages and blepharitis",
      "Avoiding repeat incision procedures for recurring small eyelid cysts",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Spreading redness and swelling across the entire eyelid/cheek, fever, or painful eye movement (orbital cellulitis — Hospital ER immediately!)",
      "Blurred vision, severe eye pain, or a lump bleeding/ulcerating on the eyelid margin",
      "Chalazion persisting without shrinking beyond several months in older adults (ophthalmology check)",
    ],
    faqs: [
      { question: "Should I ever squeeze or pop a stye or chalazion?", answer: "Never squeeze an eyelid bump, as this can push infection deeper into orbital tissues. Warm clean compresses and eyelid hygiene are key." },
      { question: "Can homeopathy help reduce repeated styes?", answer: "Yes, constitutional consultations with Dr. Noor ul Qamar address recurrent gland-blockage tendency alongside warm compress routines." },
    ],
    metaDescription: "Gentle homeopathic care for recurrent chalazion and eyelid styes in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/chalazion-stye-support-primary.webp",
    imageAlt: "Ophthalmology eye examination for chalazion and stye care",
    imageCaption: "Evaluating blocked meibomian eyelid glands and recurrent stye triggers",
    supportingImage: "/images/treatments/chalazion-stye-support-secondary.webp",
    supportingImageAlt: "Clean warm compress and eyelid hygiene routine",
    supportingImageCaption: "Daily warm eyelid compresses paired with constitutional skin/gland care",
  },
  {
    slug: "conjunctivitis-support",
    title: "Conjunctivitis (Allergic & Recurrent)",
    category: "General Wellness",
    shortDescription: "Supportive homeopathic care for seasonal allergic red eyes, itching, and watering alongside hygienic eye care.",
    commonConcerns: [
      "Seasonal itchy, watery, pink eyes triggered by pollen, dust, or heat",
      "Recurrent allergic conjunctivitis in children and adults",
      "Avoiding long-term unmonitored steroid eye drops",
      "Supportive relief alongside proper hygiene and ophthalmology checks",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Moderate-to-severe eye pain, blurred vision, sensitivity to light (photophobia), or contact-lens-associated red eye (urgent ophthalmologist exam immediately!)",
      "Thick yellow-green pus in a newborn baby's eyes (urgent emergency)",
      "Chemical splash or foreign body trauma in the eye",
    ],
    faqs: [
      { question: "Should I use over-the-counter steroid eye drops for red eyes?", answer: "Never use steroid eye drops without an ophthalmologist's exam—they can worsen corneal ulcers and raise eye pressure." },
      { question: "Can homeopathy help seasonal allergic eye itching?", answer: "Constitutional consultations with Dr. Noor ul Qamar address systemic allergy reactivity alongside cold compresses and allergen avoidance." },
    ],
    metaDescription: "Supportive homeopathic care for allergic and recurrent conjunctivitis in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/conjunctivitis-support-primary.webp",
    imageAlt: "Ophthalmologist checking allergic red eye conjunctivitis",
    imageCaption: "Careful screening to distinguish allergic red eyes from urgent corneal infection",
    supportingImage: "/images/treatments/conjunctivitis-support-secondary.webp",
    supportingImageAlt: "Clean hand washing hygiene and eye protection",
    supportingImageCaption: "Hygiene and dust-protection habits alongside constitutional allergy care",
  },
  {
    slug: "cervical-spondylosis",
    title: "Cervical Spondylosis",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic and posture-ergonomic care for neck stiffness, upper-shoulder tension, and cervical spondylosis discomfort.",
    commonConcerns: [
      "Chronic neck stiffness and grinding ache worse after desk or phone use",
      "Pain radiating across the upper shoulders or back of the head (cervicogenic headache)",
      "Mild occasional finger tingling reviewed alongside cervical spine X-ray/MRI",
      "Ergonomic pillow, posture, and gentle neck-care guidance",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Progressive arm/hand weakness, dropping objects, clumsy walking, or loss of bowel/bladder control (cervical myelopathy — urgent neurosurgical/ER assessment!)",
      "Neck pain following a fall, road accident, or accompanied by fever",
    ],
    faqs: [
      { question: "Can homeopathy help neck stiffness from cervical spondylosis?", answer: "While age-related disc wear remains on X-ray, constitutional care combined with ergonomic adjustments and physiotherapy eases muscle spasm and pain flares." },
      { question: "What sleeping pillow height is recommended?", answer: "A single supportive contour pillow keeping your neck neutral (not propped high) reduces overnight strain." },
    ],
    metaDescription: "Homeopathic care for cervical spondylosis and neck pain in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/cervical-spondylosis-primary.webp",
    imageAlt: "Clinician examining neck posture for cervical spondylosis - Dr. Noor ul Qamar",
    imageCaption: "Cervical spine mobility review and nerve-symptom screening",
    supportingImage: "/images/treatments/cervical-spondylosis-secondary.webp",
    supportingImageAlt: "Ergonomic desk posture and gentle lateral neck stretch",
    supportingImageCaption: "Desk ergonomics and gentle physiotherapy paired with constitutional care",
  },
  {
    slug: "frozen-shoulder",
    title: "Frozen Shoulder",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic care and gentle mobility pacing for adhesive capsulitis (frozen shoulder) stiffness and night pain.",
    commonConcerns: [
      "Progressive stiffness making combing hair, dressing, or reaching behind impossible",
      "Deep aching shoulder pain worse when lying on the affected side at night",
      "Frozen shoulder linked with diabetes or post-injury shoulder immobility",
      "Supporting recovery alongside guided physiotherapy pendulum stretches",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Left shoulder pain accompanied by chest tightness, jaw pain, sweating, or shortness of breath (possible heart attack — call emergency services immediately!)",
      "Sudden inability to lift the arm after a fall (possible rotator cuff tear or fracture)",
      "Hot, red, swollen joint with fever (septic arthritis)",
    ],
    faqs: [
      { question: "Should blood sugar be checked if I have frozen shoulder?", answer: "Yes — diabetes and thyroid disorders are major risk factors for frozen shoulder, so Dr. Noor ul Qamar reviews HbA1c/TSH alongside your mobility plan." },
      { question: "Is gentle physiotherapy still important?", answer: "Yes, daily pain-tolerant pendulum and wall-climb exercises are essential alongside constitutional care to restore range of motion." },
    ],
    metaDescription: "Homeopathic support for frozen shoulder (adhesive capsulitis) in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/frozen-shoulder-primary.webp",
    imageAlt: "Clinician assessing shoulder elevation mobility for frozen shoulder",
    imageCaption: "Evaluating freezing, frozen, and thawing stages alongside metabolic checks",
    supportingImage: "/images/treatments/frozen-shoulder-secondary.webp",
    supportingImageAlt: "Gentle shoulder physiotherapy stretching exercise",
    supportingImageCaption: "Guided range-of-motion exercises paired with supportive constitutional care",
  },
  {
    slug: "plantar-fasciitis",
    title: "Plantar Fasciitis (Heel Pain)",
    category: "Joint & Pain Care",
    shortDescription: "Targeted homeopathic support and foot-stretch guidance for sharp first-step morning heel pain and plantar fascia strain.",
    commonConcerns: [
      "Sharp stabbing pain under the heel on the very first steps out of bed",
      "Heel soreness returning after sitting or standing on hard tile floors",
      "Tight calf muscles, flat arches, or weight-bearing strain",
      "Coordinating cushioned heel support and calf stretches with constitutional care",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden severe heel pain after a jump/fall with inability to bear weight",
      "Numbness, burning tingling in the foot sole, or foot ulcer in a diabetic patient",
      "Redness, warmth, and swelling over the back of the heel",
    ],
    faqs: [
      { question: "Do I always need a heel spur X-ray?", answer: "Heel pain usually comes from micro-tears in the plantar fascia ligament rather than a bony spur itself; cushioned arch support and stretching are key." },
      { question: "What simple home habit helps morning heel pain?", answer: "Rolling the arch over a chilled bottle and stretching your calves before stepping out of bed pairs well with Dr. Noor ul Qamar's evaluation." },
    ],
    metaDescription: "Homeopathic care for plantar fasciitis and morning heel pain in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/plantar-fasciitis-primary.webp",
    imageAlt: "Orthopedic foot and heel assessment for plantar fasciitis",
    imageCaption: "Assessing arch mechanics, calf tightness, and morning heel tenderness",
    supportingImage: "/images/treatments/plantar-fasciitis-secondary.webp",
    supportingImageAlt: "Calf stretching and supportive running shoe arch care",
    supportingImageCaption: "Arch-supportive footwear and gentle plantar fascia stretching",
  },
  {
    slug: "carpal-tunnel-syndrome",
    title: "Carpal Tunnel Syndrome",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic and wrist-ergonomic guidance for night-time hand numbness, tingling thumb/fingers, and median nerve irritation.",
    commonConcerns: [
      "Pins-and-needles tingling or numbness in thumb, index, and middle fingers",
      "Waking up at night needing to shake out a numb, aching hand",
      "Weak grip when holding a phone, tea cup, or steering wheel",
      "Pregnancy-related or typing/desk-related wrist nerve compression",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Visible wasting (flattening) of the thumb-base muscle or constant loss of finger sensation (needs urgent nerve conduction study & surgical decompression evaluation)",
      "Sudden hand weakness accompanied by slurred speech or facial droop (ER immediately)",
    ],
    faqs: [
      { question: "Does wearing a neutral wrist splint at night help?", answer: "Yes. Keeping the wrist neutral overnight prevents sleeping flexion and pairs effectively with Dr. Noor ul Qamar's constitutional evaluation." },
      { question: "Should thyroid or blood sugar be checked?", answer: "Yes — hypothyroidism, diabetes, and pregnancy fluid retention commonly contribute to carpal tunnel swelling." },
    ],
    metaDescription: "Supportive homeopathic care for carpal tunnel hand tingling and wrist comfort in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/carpal-tunnel-syndrome-primary.webp",
    imageAlt: "Clinical wrist and median nerve assessment for carpal tunnel syndrome",
    imageCaption: "Checking median nerve sensation, grip strength, and metabolic drivers",
    supportingImage: "/images/treatments/carpal-tunnel-syndrome-secondary.webp",
    supportingImageAlt: "Ergonomic keyboard wrist posture at desk",
    supportingImageCaption: "Neutral wrist splinting and workstation ergonomics paired with care",
  },
  {
    slug: "tennis-elbow",
    title: "Tennis Elbow",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic and forearm-rehab care for outer elbow tendon soreness when lifting, gripping, or pouring.",
    commonConcerns: [
      "Sharp pain on the bony outer bump of the elbow radiating down the forearm",
      "Soreness when shaking hands, turning doorknobs, lifting a kettle, or typing",
      "Overuse tendon strain from sports, kitchen work, or mouse usage",
      "Gradual tendon recovery alongside eccentric forearm exercises",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Inability to bend or straighten the elbow after a fall or visible joint deformity",
      "Hot, red, markedly swollen elbow joint with fever",
      "Numbness or tingling spreading into the fingers",
    ],
    faqs: [
      { question: "Do you have to play tennis to get tennis elbow?", answer: "No — most cases come from everyday gripping, lifting, plumbing, kitchen work, or prolonged computer mouse use." },
      { question: "What helps tennis elbow heal steadily?", answer: "Relative rest from painful heavy gripping, a forearm counterforce strap if needed, and progressive eccentric wrist-extensor exercises alongside consultation." },
    ],
    metaDescription: "Homeopathic care for tennis elbow and outer elbow tendon pain in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/tennis-elbow-primary.webp",
    imageAlt: "Physiotherapist and clinician examining outer elbow for tennis elbow",
    imageCaption: "Assessing lateral epicondyle tendon tenderness and grip load",
    supportingImage: "/images/treatments/tennis-elbow-secondary.webp",
    supportingImageAlt: "Forearm tendon rehabilitation and sport recovery",
    supportingImageCaption: "Progressive eccentric forearm strengthening and ergonomic rest",
  },
  {
    slug: "fibromyalgia-support",
    title: "Fibromyalgia Support",
    category: "Joint & Pain Care",
    shortDescription: "Compassionate whole-person homeopathic care for widespread musculoskeletal aching, non-restorative sleep, fatigue, and fibro-fog.",
    commonConcerns: [
      "Widespread dull muscle and soft-tissue aching on both sides of the body",
      "Waking exhausted despite sleeping 7–8 hours",
      "Mental fatigue ('fibro-fog'), tension headaches, and overlapping IBS",
      "Gentle pacing, sleep hygiene, and stress modulation without overwhelming routines",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "New severe joint swelling, morning stiffness >1 hour, or high fever (must rule out rheumatoid arthritis, lupus, or polymyalgia)",
      "Severe unexplained weight loss or progressive muscle weakness",
      "Severe depressive hopelessness or thoughts of self-harm",
    ],
    faqs: [
      { question: "How is fibromyalgia diagnosed before starting care?", answer: "Blood tests (CBC, ESR/CRP, TSH, vitamin D, B12, ANA if needed) are reviewed to exclude inflammatory arthritis, thyroid disease, or vitamin deficiencies." },
      { question: "Can gentle lifestyle pacing help alongside homeopathy?", answer: "Yes, graded low-impact walking/stretching, steady sleep hours, and stress reduction form a core part of Dr. Noor ul Qamar's support plan." },
    ],
    metaDescription: "Supportive homeopathic care for fibromyalgia pain, fatigue, and sleep in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/fibromyalgia-support-primary.webp",
    imageAlt: "Compassionate holistic consultation for fibromyalgia support - Dr. Noor ul Qamar",
    imageCaption: "Whole-person review of pain sensitivity, sleep quality, and lab exclusions",
    supportingImage: "/images/treatments/fibromyalgia-support-secondary.webp",
    supportingImageAlt: "Gentle yoga mat stretching and calm restorative sleep setting",
    supportingImageCaption: "Paced low-impact movement and sleep hygiene alongside constitutional care",
  },
  {
    slug: "bells-palsy-support",
    title: "Bell’s Palsy Support",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic recovery care and gentle facial exercise guidance alongside prompt physician corticosteroid treatment.",
    commonConcerns: [
      "Gradual facial nerve recovery after acute medical clearance and steroid course",
      "Supporting eyelid lubrication, facial comfort, and muscle tone during healing",
      "Post-earache sensitivity and stress reassurance during recovery weeks",
      "Coordinating gentle facial physiotherapy alongside constitutional care",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden facial droop WITH arm weakness, leg weakness, slurred speech, confusion, or inability to raise the forehead normally (possible stroke — Hospital ER immediately!)",
      "Acute Bell's palsy onset within 72 hours (see a physician urgently for oral corticosteroids and eye protection drops!)",
      "Vesicular rash inside the ear canal (Ramsay Hunt syndrome requiring urgent antivirals)",
    ],
    faqs: [
      { question: "Must a doctor rule out stroke and prescribe early steroids first?", answer: "Always. Sudden facial weakness is a medical emergency until stroke is ruled out, and oral corticosteroids within 72 hours significantly improve nerve recovery." },
      { question: "How does homeopathy fit into Bell's palsy care?", answer: "Once medically evaluated and eye-lubrication protection is in place, Dr. Noor ul Qamar provides supportive recovery care and gentle facial relaxation guidance." },
    ],
    metaDescription: "Supportive homeopathic recovery care for Bell's palsy in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/bells-palsy-support-primary.webp",
    imageAlt: "Neurological facial nerve assessment for Bell's palsy support",
    imageCaption: "Coordinating post-clearance nerve recovery and eye-protection habits",
    supportingImage: "/images/treatments/bells-palsy-support-secondary.webp",
    supportingImageAlt: "Gentle facial relaxation therapy during nerve recovery",
    supportingImageCaption: "Supportive facial muscle care and eye moisture protection",
  },
  {
    slug: "ganglion-cyst-support",
    title: "Ganglion Cyst Support",
    category: "Joint & Pain Care",
    shortDescription: "Supportive homeopathic care for benign fluid-filled wrist and hand ganglion cysts alongside ergonomic wrist rest.",
    commonConcerns: [
      "Smooth, round fluid-filled bump on the back or palm side of the wrist",
      "Size fluctuating up and down with heavy wrist typing or lifting",
      "Mild aching when bending the wrist backward during daily work",
      "Safe non-invasive monitoring without dangerous home 'smashing'",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Hard, irregular, rapidly growing lump or pain radiating with finger numbness/coldness (needs orthopedic ultrasound/MRI)",
      "Redness, heat, pus, or fever over the bump",
    ],
    faqs: [
      { question: "Should you ever hit or pop a ganglion cyst at home?", answer: "Never! Striking a wrist cyst with a heavy object risks fracturing small wrist bones, injuring nerves/arteries, and causing infection." },
      { question: "Do ganglion cysts ever resolve on their own?", answer: "Yes, many harmless painless ganglion cysts shrink or disappear spontaneously over time; Dr. Noor ul Qamar supports joint comfort alongside wrist ergonomics." },
    ],
    metaDescription: "Safe supportive homeopathic care for wrist ganglion cysts in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/ganglion-cyst-support-primary.webp",
    imageAlt: "Clinical wrist joint inspection for ganglion cyst",
    imageCaption: "Evaluating smooth wrist synovial cysts and ergonomic hand strain",
    supportingImage: "/images/treatments/ganglion-cyst-support-secondary.webp",
    supportingImageAlt: "Orthopedic wrist brace support for ergonomic care",
    supportingImageCaption: "Temporary wrist rest and safe monitoring for fluctuating ganglion cysts",
  },
  {
    slug: "bedwetting-enuresis",
    title: "Bedwetting (Enuresis)",
    category: "Child Health",
    shortDescription: "Gentle, shame-free pediatric homeopathic care and bladder-routine support for childhood nocturnal enuresis (bedwetting).",
    commonConcerns: [
      "Frequent involuntary night-time wetting in children aged 5 years and older",
      "Deep sleep making it hard for the child to wake to bladder signals",
      "Emotional embarrassment around sleepovers, camp, or family travel",
      "Gentle hydration timing and supportive parent-child reassurance",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Sudden return of bedwetting after 6+ dry months (secondary enuresis — check for UTI, diabetes, or constipation)",
      "Excessive thirst, frequent daytime urination, weight loss, or lethargy (rule out Type 1 diabetes promptly)",
      "Painful urination, daytime wetting/dribbling, or chronic constipation",
    ],
    faqs: [
      { question: "Is bedwetting a child's fault or laziness?", answer: "Never. Night-time wetting is an involuntary developmental delay in bladder-brain arousal or overnight urine concentration—punishment only worsens anxiety." },
      { question: "What tests should be done if bedwetting starts suddenly?", answer: "A simple urinalysis and blood glucose check rule out urinary infection or diabetes alongside Dr. Noor ul Qamar's pediatric consultation." },
    ],
    metaDescription: "Gentle homeopathic care for childhood bedwetting (nocturnal enuresis) in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/bedwetting-enuresis-primary.webp",
    imageAlt: "Gentle pediatric consultation with parent and child for bedwetting",
    imageCaption: "Shame-free pediatric evaluation of sleep depth, fluid timing, and bowel habits",
    supportingImage: "/images/treatments/bedwetting-enuresis-secondary.webp",
    supportingImageAlt: "Peaceful child bedroom and reassuring bedtime routine",
    supportingImageCaption: "Supportive bedtime routines and daytime hydration pacing",
  },
  {
    slug: "adhd-focus-support",
    title: "ADHD & Focus Support",
    category: "Child Health",
    shortDescription: "Supportive homeopathic and sleep-nutrition consultation for children and teens with attention, restlessness, and school-focus challenges.",
    commonConcerns: [
      "Restlessness, fidgeting, and difficulty sustaining classroom or homework focus",
      "Sleep-onset difficulty, emotional sensitivity, and impulsivity",
      "Supporting calm routines, screen hygiene, and nutrition alongside specialist care",
      "Working collaboratively with paediatricians, psychologists, and school plans",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Severe aggression, self-harm risk, or sudden acute behavioural regression",
      "New staring spells or rhythmic jerking (rule out absence seizures)",
      "Never stop prescribed ADHD medications without your child psychiatrist/paediatrician",
    ],
    faqs: [
      { question: "Can homeopathy replace formal ADHD assessment or educational therapy?", answer: "No. Comprehensive ADHD care involves paediatric/psychological evaluation, school accommodations, and behavioural therapy; homeopathy serves as supportive constitutional care." },
      { question: "Do sleep, screen time, and iron/nutrition matter for focus?", answer: "Yes — Dr. Noor ul Qamar reviews sleep consistency, screen boundaries, and ferritin/dietary triggers during pediatric consultations." },
    ],
    metaDescription: "Supportive pediatric homeopathic consultation for ADHD, focus, and restlessness in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/adhd-focus-support-primary.webp",
    imageAlt: "Child calmly focusing on wooden blocks in supportive setting",
    imageCaption: "Supporting attention routines, sleep quality, and emotional calm alongside specialist care",
    supportingImage: "/images/treatments/adhd-focus-support-secondary.webp",
    supportingImageAlt: "Child reading calmly with supportive educational guidance",
    supportingImageCaption: "Structured study routines, nutrition, and behavioural coordination",
  },
  {
    slug: "autism-spectrum-support",
    title: "Autism Spectrum Support",
    category: "Child Health",
    shortDescription: "Compassionate, supportive homeopathic care for sleep, digestive comfort, and sensory-stress regulation alongside speech/OT therapy.",
    commonConcerns: [
      "Supporting common co-occurring challenges such as constipation, picky eating, and sleep disturbance",
      "Soothing sensory overwhelm, irritability, and transition anxiety gently",
      "Honest, ethical support complementing speech therapy, OT, and ABA/developmental plans",
      "Supportive guidance for parents navigating long-term care",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Any sudden loss of previously acquired speech or motor skills, or suspected seizures (urgent paediatric neurology referral)",
      "Severe self-injurious behaviour or acute distress",
      "Beware of any practitioner promising to 'cure' autism—autism is a lifelong neurodevelopmental profile",
    ],
    faqs: [
      { question: "Does homeopathy claim to cure autism?", answer: "Absolutely not. Autism is a neurodevelopmental difference, not a disease to be cured. Dr. Noor ul Qamar focuses ethically on co-occurring sleep, gut comfort, and emotional calm alongside speech and occupational therapies." },
      { question: "What therapies should continue alongside consultation?", answer: "Early speech therapy, occupational therapy, and structured developmental/educational support remain essential." },
    ],
    metaDescription: "Compassionate supportive homeopathic care for autism-related sleep and gut comfort in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/autism-spectrum-support-primary.webp",
    imageAlt: "Child engaged in calm sensory play with wooden blocks",
    imageCaption: "Ethical supportive care for sleep, gut comfort, and calm alongside OT/speech therapy",
    supportingImage: "/images/treatments/autism-spectrum-support-secondary.webp",
    supportingImageAlt: "Compassionate family-centered developmental support",
    supportingImageCaption: "Supporting co-occurring digestive, sleep, and sensory comfort gently",
  },
  {
    slug: "allergic-pharyngitis-throat-care",
    title: "Allergic Pharyngitis & Recurrent Throat Care",
    category: "Respiratory Health",
    shortDescription: "Gentle homeopathic care for chronic throat tickling, dry morning cough, post-nasal drip, and dust-triggered sore throat.",
    commonConcerns: [
      "Persistent scratchy throat, dry tickle cough, and constant throat clearing",
      "Throat irritation from AC air, dust, weather shifts, or post-nasal drip",
      "Frequent mild sore throats without bacterial fever or pus",
      "Reducing dependence on repeated unnecessary antibiotic courses",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "High fever, white pus spots on tonsils, swollen tender neck glands, or severe pain swallowing (needs strep throat evaluation)",
      "Drooling, muffled 'hot-potato' voice, or difficulty breathing/opening the mouth (peritonsillar abscess/epiglottitis — ER immediately!)",
      "Hoarseness lasting longer than 3 weeks in an adult",
    ],
    faqs: [
      { question: "Do all sore throats require antibiotics?", answer: "No — most sore throats and allergic pharyngitis flares are viral or allergy/drip-related, where antibiotics do not help." },
      { question: "What simple daily habits calm allergic throat irritation?", answer: "Warm saline gargles, avoiding ice-cold drinks during dust flares, and managing nasal allergies complement Dr. Noor ul Qamar's evaluation." },
    ],
    metaDescription: "Homeopathic care for allergic pharyngitis and recurrent throat irritation in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/allergic-pharyngitis-throat-care-primary.webp",
    imageAlt: "ENT throat examination for allergic pharyngitis care",
    imageCaption: "Separating allergic/post-nasal throat irritation from bacterial strep infection",
    supportingImage: "/images/treatments/allergic-pharyngitis-throat-care-secondary.webp",
    supportingImageAlt: "Soothing warm honey lemon herbal tea for throat comfort",
    supportingImageCaption: "Warm hydration and allergen moderation alongside constitutional care",
  },
  {
    slug: "obesity-metabolic-wellness",
    title: "Obesity & Metabolic Wellness",
    category: "General Wellness",
    shortDescription: "Holistic constitutional, metabolic, and sustainable lifestyle support for weight management, insulin resistance, and sluggish energy.",
    commonConcerns: [
      "Gradual weight gain around the waist paired with fatigue or sweet cravings",
      "Checking hidden metabolic drivers like hypothyroidism, PCOS, or insulin resistance",
      "Sustainable Pakistani whole-food portion guidance without crash diets",
      "Joint-friendly daily walking and sleep-stress alignment",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Rapid unexplained swelling of legs/face or sudden shortness of breath",
      "Severe snoring with daytime falling asleep (screen for sleep apnoea)",
      "Avoid unregulated 'weight-loss' pills or hidden steroid/stimulant powders",
    ],
    faqs: [
      { question: "Do homeopathic remedies replace diet and exercise for weight loss?", answer: "No — sustainable calorie balance, protein/fibre nutrition, sleep, and daily movement are essential. Dr. Noor ul Qamar addresses coexisting thyroid, PCOS, stress-eating, and digestive factors." },
      { question: "What blood tests help guide metabolic care?", answer: "HbA1c, fasting lipid profile, TSH, liver enzymes (ALT), and vitamin D help build a safe, personalised plan." },
    ],
    metaDescription: "Evidence-informed metabolic wellness and holistic weight management support in Lahore and online with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
    image: "/images/treatments/obesity-metabolic-wellness-primary.webp",
    imageAlt: "Balanced whole-food nutrition plate for metabolic wellness",
    imageCaption: "Sustainable nutrition, hormone screening, and metabolic wellness guidance",
    supportingImage: "/images/treatments/obesity-metabolic-wellness-secondary.webp",
    supportingImageAlt: "Brisk morning outdoor walk for active metabolic health",
    supportingImageCaption: "Joint-friendly daily activity and sleep-stress regulation",
  },
  {
    slug: "hyperthyroidism-support",
    title: "Hyperthyroidism Support",
    category: "General Wellness",
    shortDescription: "Supportive homeopathic care for anxiety, palpitations, heat intolerance, and sleep comfort alongside endocrinology thyroid monitoring.",
    commonConcerns: [
      "Supportive calm for restlessness, trembling hands, and heat intolerance",
      "Reviewing TSH, Free T3, Free T4, and thyroid antibody trends safely",
      "Sleep support and stress reduction alongside prescribed antithyroid medicine",
      "Coordination with your endocrinologist for safe lab-guided follow-up",
    ],
    howConsultationWorks: [
      {
        step: "1. Private Clinical Intake",
        description: "Share your full symptom timeline, triggers, prior reports, and current medicines with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
      },
      {
        step: "2. Constitutional Evaluation",
        description: "Dr. Noor ul Qamar prepares an individualised homeopathic plan tailored to your constitution alongside practical lifestyle guidance.",
      },
      {
        step: "3. Safe Monitored Follow-Up",
        description: "Regular follow-up in Lahore or online via WhatsApp while respecting essential diagnostics and ongoing specialist care.",
      },
    ],
    whenToSeekUrgentCare: [
      "Very rapid pounding heart (>120 bpm at rest), high fever, confusion, or severe agitation (thyroid storm — Hospital ER immediately!)",
      "Never stop prescribed carbimazole, methimazole, PTU, or beta-blockers abruptly without your endocrinologist",
      "Bulging eyes with vision changes or severe eye pain (Graves' ophthalmopathy)",
    ],
    faqs: [
      { question: "Can I stop carbimazole or beta-blockers and use only homeopathy?", answer: "No — uncontrolled hyperthyroidism carries serious heart and bone risks. Prescribed antithyroid medicine must only be adjusted by your endocrinologist based on lab results." },
      { question: "How can Dr. Noor ul Qamar support me alongside medical care?", answer: "Constitutional consultations support nervous calm, sleep quality, and digestive comfort while strictly respecting your endocrinology treatment." },
    ],
    metaDescription: "Supportive homeopathic care for hyperthyroidism comfort alongside endocrinology monitoring with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P), Lahore.",
    image: "/images/treatments/hyperthyroidism-support-primary.webp",
    imageAlt: "Endocrinology thyroid assessment and lab review for hyperthyroidism support",
    imageCaption: "Safe supportive care coordinated strictly with TSH/FT3/FT4 monitoring",
    supportingImage: "/images/treatments/hyperthyroidism-support-secondary.webp",
    supportingImageAlt: "Blood pressure check and calm mindfulness breathing",
    supportingImageCaption: "Stress-sleep regulation alongside prescribed antithyroid care",
  },
];

export function getTreatmentBySlug(slug: string): Treatment | undefined {
  return TREATMENTS.find((t) => t.slug === slug);
}

export function getTreatmentsByCategory(category: TreatmentCategory): Treatment[] {
  return TREATMENTS.filter((t) => t.category === category);
}

export function searchTreatments(query: string, category?: string): Treatment[] {
  const q = query.trim().toLowerCase();
  return TREATMENTS.filter((t) => {
    const matchesCategory =
      !category || category === "All" || t.category.toLowerCase() === category.toLowerCase();
    const matchesQuery =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.shortDescription.toLowerCase().includes(q) ||
      t.commonConcerns.some((c) => c.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });
}
