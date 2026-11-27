import { ConditionOverview, LAST_MEDICALLY_REVIEWED } from "./condition-overviews";

export const OVERVIEWS_JOINTS_GENERAL: Record<string, ConditionOverview> = {
  "thyroid-concerns": {
    whatIs:
      "Thyroid concerns arise when the butterfly-shaped gland in the lower neck produces too little hormone (hypothyroidism), slowing body metabolism, or too much hormone (hyperthyroidism), accelerating metabolism. Timely blood testing ensures accurate diagnosis because symptoms overlap with many everyday conditions.",
    causesSummary:
      "Autoimmune inflammation is the most frequent cause in adults alongside iodine variation, thyroid nodules, or post-treatment changes.",
    causesAndRiskFactors: [
      "Autoimmune thyroid disease (Hashimoto's hypothyroidism or Graves' hyperthyroidism)",
      "Family history of thyroid or autoimmune disorders",
      "Iodine deficiency or excess, pregnancy/postpartum changes, or ageing",
      "Prior thyroid surgery, neck radiation, or medicines such as amiodarone or lithium",
    ],
    signsAndSymptoms: [
      "Hypothyroid signs: persistent fatigue, weight gain, constipation, cold intolerance, dry skin",
      "Hyperthyroid signs: unexplained weight loss, palpitations, heat intolerance, hand tremors, anxiety",
      "Irregular menstrual cycles or hair thinning",
    ],
    urgentCareRedFlags: [
      "Sudden high fever, racing heartbeat, severe agitation, or confusion (thyroid storm emergency)",
      "Extreme drowsiness, severe cold sensitivity, slow heart rate, or unresponsiveness (myxoedema coma emergency)",
      "Rapidly growing hard neck lump, hoarse voice, or breathing/swallowing difficulty",
    ],
    howAssessed:
      "Assessment starts with sensitive blood tests measuring TSH, free T4, free T3, and thyroid antibodies, followed by thyroid ultrasound or endocrinology referral if nodules or complex imbalances appear.",
    treatmentAndCareOptions:
      "Treatment depends strictly on hormone status. Underactive thyroid generally requires carefully dosed daily levothyroxine prescribed by a doctor, whereas hyperthyroidism is managed with antithyroid drugs, beta-blockers, radioiodine, or surgery.",
    references: [
      { title: "Underactive thyroid (hypothyroidism)", source: "NHS", url: "https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/" },
      { title: "Thyroid Diseases", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/thyroiddiseases.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  goitre: {
    whatIs:
      "A goitre is an enlargement of the thyroid gland visible or felt as a swelling at the front of the lower neck. A goitre may occur with normal, underactive, or overactive thyroid hormone levels, and can be smooth (diffuse) or contain one or more distinct nodules.",
    causesSummary:
      "Gland enlargement develops as thyroid tissue compensates for reduced hormone efficiency, autoimmune stimulation, or nodular growth; mild cases sometimes have no single clear trigger.",
    causesAndRiskFactors: [
      "Iodine deficiency in regional diets (historically common in mountainous/subcontinental regions)",
      "Hashimoto's thyroiditis or Graves' autoimmune stimulation",
      "Multinodular or solitary benign thyroid cysts and adenomas",
      "Hormonal demand during puberty or pregnancy, or rare thyroid malignancy",
    ],
    signsAndSymptoms: [
      "Visible swelling at the base of the front neck moving gently on swallowing",
      "Feeling of throat fullness or tightness under shirt collars",
      "Occasional neck discomfort or mild cough",
    ],
    urgentCareRedFlags: [
      "Hard, fixed, rapidly growing neck lump or persistently hoarse voice — urgent assessment is required to exclude thyroid cancer",
      "Noisy breathing (stridor), shortness of breath when lying flat, or difficulty swallowing solid food or water",
      "High fever with intense painful neck swelling",
    ],
    howAssessed:
      "Doctors perform a neck examination, measure TSH and thyroid antibodies, order a high-resolution thyroid ultrasound to evaluate size and nodule risk, and refer suspicious nodules for fine-needle aspiration (FNA) biopsy.",
    treatmentAndCareOptions:
      "Small benign goitres with normal thyroid hormone levels often require only periodic ultrasound monitoring. Larger compressive, toxic, or suspicious goitres are managed by endocrinologists or surgeons using hormone medication, radioiodine, or thyroidectomy.",
    references: [
      { title: "Goitre", source: "NHS", url: "https://www.nhs.uk/conditions/goitre/" },
      { title: "Thyroid Diseases", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/thyroiddiseases.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "diabetes-wellness-support": {
    whatIs:
      "Diabetes mellitus is a chronic metabolic condition in which blood glucose remains persistently elevated because the body does not produce enough insulin (Type 1) or cannot use insulin effectively (Type 2). Ongoing medical monitoring helps protect blood vessels, kidneys, eyes, and nerves.",
    causesSummary:
      "Type 1 involves autoimmune insulin deficiency, while Type 2 reflects inherited susceptibility interacting with insulin resistance and lifestyle factors.",
    causesAndRiskFactors: [
      "Genetic risk and South Asian ethnic predisposition to insulin resistance",
      "Abdominal overweight, physical inactivity, and refined carbohydrate-heavy diets",
      "History of gestational diabetes or PCOS",
      "Autoimmune beta-cell loss (Type 1 diabetes)",
    ],
    signsAndSymptoms: [
      "Increased thirst and frequent urination, especially at night",
      "Persistent fatigue, blurred vision, or unexplained weight loss",
      "Slow-healing cuts, recurrent infections, or tingling numbness in feet",
    ],
    urgentCareRedFlags: [
      "Fruity-smelling breath, abdominal pain, vomiting, deep rapid breathing, or confusion — emergency warning of Diabetic Ketoacidosis (DKA) or hyperosmolar crisis",
      "Severe low blood sugar (<70 mg/dL) with confusion, seizures, or fainting",
      "Chest pain, stroke signs (face/arm weakness, slurred speech), sudden vision loss, or infected/blackening foot ulcers",
    ],
    howAssessed:
      "Diagnosis relies on venous laboratory tests: fasting plasma glucose, 3-month average HbA1c, or oral glucose tolerance testing, plus routine urine albumin, kidney creatinine, lipid panel, blood pressure, retinal eye exam, and foot checks.",
    treatmentAndCareOptions:
      "Diabetes care must always be anchored with a qualified doctor or endocrinologist. Evidence-based treatment combines nutrition, regular exercise, home glucose tracking, oral medications, GLP-1/SGLT2 therapies, or life-saving insulin according to individual need.",
    references: [
      { title: "Diabetes", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/diabetes" },
      { title: "Type 2 diabetes", source: "NHS", url: "https://www.nhs.uk/conditions/type-2-diabetes/" },
      { title: "About Diabetes", source: "CDC", url: "https://www.cdc.gov/diabetes/about/index.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "high-blood-pressure-wellness-support": {
    whatIs:
      "High blood pressure (hypertension) occurs when the force of blood pushing against artery walls remains persistently elevated (typically 140/90 mmHg or above in clinic). Because hypertension rarely produces noticeable symptoms on its own, uncontrolled pressure silently raises stroke, heart attack, and kidney risks.",
    causesSummary:
      "In over 90% of adults (essential hypertension), no single cause is identified; genetics, diet, age, and vascular stiffness combine.",
    causesAndRiskFactors: [
      "High dietary salt intake, overweight, low potassium intake, and physical inactivity",
      "Advancing age and family history of hypertension",
      "Smoking, chronic stress, poor sleep, or obstructive sleep apnoea",
      "Secondary causes such as kidney disease, thyroid disorders, or adrenal conditions",
    ],
    signsAndSymptoms: [
      "Usually symptom-free ('silent condition')",
      "Occasional morning headaches, dizziness, or flushed face when readings surge",
      "Nosebleeds or blurred vision in severely uncontrolled cases",
    ],
    urgentCareRedFlags: [
      "Blood pressure ≥180/120 mmHg accompanied by chest pain, shortness of breath, severe headache, vision changes, confusion, or sudden weakness — go to emergency room immediately (hypertensive crisis/stroke/MI warning)",
      "Sudden facial droop, arm weakness, or slurred speech (acute stroke symptoms)",
      "Severe tearing back or chest pain",
    ],
    howAssessed:
      "Diagnosis requires repeated accurate blood pressure measurements using a validated cuff (often confirmed with home logs or 24-hour ambulatory monitoring), alongside blood tests for kidneys, lipids, glucose, urine protein, and ECG.",
    treatmentAndCareOptions:
      "Standard care depends on pressure stage and cardiovascular risk. Daily salt reduction, DASH-style nutrition, regular walking, weight management, and doctor-prescribed antihypertensive medicines (never stopped abruptly) protect heart and brain health reliably.",
    references: [
      { title: "Hypertension", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/hypertension" },
      { title: "High blood pressure (hypertension)", source: "NHS", url: "https://www.nhs.uk/conditions/high-blood-pressure-hypertension/" },
      { title: "About High Blood Pressure", source: "CDC", url: "https://www.cdc.gov/high-blood-pressure/about/index.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  arthritis: {
    whatIs:
      "Arthritis is a broad medical term describing inflammation, pain, swelling, or wear-and-tear affecting one or more joints. It encompasses distinct conditions—most commonly osteoarthritis, rheumatoid arthritis, and gout—each requiring accurate diagnosis because treatments differ significantly.",
    causesSummary:
      "Causes depend on the arthritis subtype: mechanical cartilage wear, autoimmune synovial inflammation, crystal buildup, or joint infection.",
    causesAndRiskFactors: [
      "Age-related cartilage degeneration and prior joint injuries",
      "Autoimmune activity targeting joint linings (rheumatoid or psoriatic arthritis)",
      "Metabolic uric acid crystal deposits (gout)",
      "Overweight, repetitive occupational joint load, or genetic predisposition",
    ],
    signsAndSymptoms: [
      "Joint aching, stiffness, and tenderness limiting normal movement",
      "Visible joint swelling or warmth",
      "Morning stiffness or creaking sensation (crepitus) on bending",
    ],
    urgentCareRedFlags: [
      "One suddenly hot, red, exquisitely painful swollen joint with fever or chills — emergency hospital evaluation is essential to exclude septic joint infection",
      "Sudden inability to bear weight or severe deformity after a fall/injury",
      "Joint pain paired with sudden numbness/weakness in limbs or painful red eye",
    ],
    howAssessed:
      "A physician or rheumatologist reviews stiffness patterns, examines swollen joints, and orders X-rays, joint ultrasound, and targeted blood tests (ESR, CRP, rheumatoid factor, anti-CCP, uric acid) or joint fluid aspiration.",
    treatmentAndCareOptions:
      "Because optimal care differs drastically between wear-and-tear osteoarthritis and autoimmune inflammatory arthritis, diagnosis guides treatment. Options include structured physiotherapy, joint-friendly movement, appropriate pain relief, disease-modifying drugs (DMARDs) for autoimmune types, or orthopaedic care.",
    references: [
      { title: "Arthritis", source: "NHS", url: "https://www.nhs.uk/conditions/arthritis/" },
      { title: "Arthritis Basics", source: "CDC", url: "https://www.cdc.gov/arthritis/basics/index.html" },
      { title: "Arthritis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/arthritis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "rheumatoid-arthritis-support": {
    whatIs:
      "Rheumatoid arthritis (RA) is a chronic autoimmune inflammatory disease where the immune system mistakenly attacks the thin lining (synovium) surrounding joints, typically affecting fingers, wrists, and feet symmetrically. Early rheumatology treatment is crucial to prevent irreversible joint damage and systemic complications.",
    causesSummary:
      "The exact cause is not fully understood, though genetic predisposition, immune activation, and triggers such as smoking interact.",
    causesAndRiskFactors: [
      "Autoimmune antibodies (such as rheumatoid factor and anti-CCP)",
      "Family history of rheumatoid arthritis",
      "Tobacco smoking (a major modifiable risk factor)",
      "Female hormonal predominance and periodontal/mucosal triggers",
    ],
    signsAndSymptoms: [
      "Symmetrical tender, warm, boggy swelling in small hand, wrist, and foot joints",
      "Prolonged morning stiffness typically lasting more than 45 to 60 minutes",
      "Systemic fatigue, low-grade fever, or firm nodules near elbows",
    ],
    urgentCareRedFlags: [
      "Sudden hot, red single joint flare with high fever (exclude septic arthritis immediately)",
      "New neck pain with tingling, numbness, or sudden weakness in arms or legs (cervical spine instability emergency)",
      "Sudden painful red eye, vision blur, chest pain, or breathlessness",
    ],
    howAssessed:
      "A rheumatologist evaluates swollen/tender joint counts and orders inflammatory blood markers (ESR, CRP), RF and anti-CCP antibodies, full blood count, liver/kidney baseline checks, and hand/foot X-rays or musculoskeletal ultrasound.",
    treatmentAndCareOptions:
      "Early specialist rheumatology management is essential to halt erosive joint damage. Standard medical care relies on disease-modifying antirheumatic drugs (DMARDs such as methotrexate) or biologic therapies, complemented by physiotherapy and joint protection.",
    references: [
      { title: "Rheumatoid arthritis", source: "NHS", url: "https://www.nhs.uk/conditions/rheumatoid-arthritis/" },
      { title: "Rheumatoid Arthritis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/rheumatoidarthritis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "osteoarthritis-support": {
    whatIs:
      "Osteoarthritis (OA) is the most common joint condition worldwide, arising when smooth protective cartilage cushioning the ends of bones gradually thins and roughens. It mainly affects weight-bearing knees, hips, the spine, and small hand joints, causing activity-related pain and stiffness.",
    causesSummary:
      "Cartilage breakdown develops from cumulative mechanical stress, repair imbalance, age, and prior joint injuries.",
    causesAndRiskFactors: [
      "Increasing age and previous sports trauma, ligament tear, or fracture",
      "Excess body weight adding compressive load onto knees and hips",
      "Occupational kneeling, squatting, or heavy repetitive lifting",
      "Genetic factors and muscle weakness around the joint",
    ],
    signsAndSymptoms: [
      "Deep aching pain worsening during stairs, walking, or standing and easing with rest",
      "Brief stiffness (under 30 minutes) first thing in the morning or after sitting",
      "Clicking, grating sensations (crepitus), or bony joint enlargement",
    ],
    urgentCareRedFlags: [
      "Sudden locked knee unable to straighten, acute swelling after trauma, or total inability to walk",
      "Hot, red, extremely painful single joint with fever (exclude septic joint infection in ER)",
      "Pain accompanied by unintended weight loss, night sweats, or new numbness/weakness in the leg",
    ],
    howAssessed:
      "Diagnosis is usually clinical based on age, activity-pain pattern, and joint examination, often supported by weight-bearing X-rays checking joint-space narrowing and osteophytes. Blood tests are mainly used to rule out inflammatory arthritis or gout.",
    treatmentAndCareOptions:
      "Treatment depends on pain impact and mobility stage. Core evidence-based care emphasizes targeted muscle-strengthening physiotherapy, low-impact exercise (such as walking or cycling), weight management if overweight, topical/oral medical analgesics, or orthopaedic joint replacement for severe end-stage joints.",
    references: [
      { title: "Osteoarthritis", source: "NHS", url: "https://www.nhs.uk/conditions/osteoarthritis/" },
      { title: "Osteoarthritis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/osteoarthritis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "ankylosing-spondylitis-support": {
    whatIs:
      "Ankylosing spondylitis (axial spondyloarthritis) is a chronic inflammatory condition primarily affecting the sacroiliac joints at the base of the pelvis and the spine. Unlike ordinary muscular backache, inflammatory stiffness worsens during rest and improves with movement, and untreated inflammation can gradually fuse spinal vertebrae.",
    causesSummary:
      "The exact cause is not known, though genetic factors (particularly the HLA-B27 gene) strongly predispose to immune inflammation.",
    causesAndRiskFactors: [
      "Inherited genetic marker HLA-B27 and family history of spondyloarthritis",
      "Typical symptom onset in late adolescence or young adulthood (under age 45)",
      "Associated psoriasis or inflammatory bowel disease",
    ],
    signsAndSymptoms: [
      "Deep lower back and buttock pain developing gradually over months",
      "Stiffness waking the person in the second half of the night that improves after hot showers or stretching",
      "Reduced spinal flexibility, heel/tendon pain (enthesitis), or chest tightness on deep breath",
    ],
    urgentCareRedFlags: [
      "Sudden painful red eye, extreme light sensitivity, and blurred vision — emergency warning of acute anterior uveitis requiring same-day eye specialist assessment",
      "Sudden worsening back pain after minor fall or trauma (fragile fused spine fracture risk)",
      "Sudden leg weakness, numbness, or loss of bowel/bladder control",
    ],
    howAssessed:
      "A rheumatologist evaluates inflammatory back-pain features, spine/chest expansion measurements, blood inflammation markers (CRP/ESR) plus HLA-B27 status, and arranges pelvic X-rays or specialised MRI scans of the sacroiliac joints.",
    treatmentAndCareOptions:
      "Dedicated rheumatology follow-up and daily postural physiotherapy form the cornerstone of care. Medical treatments include prescribed anti-inflammatory medicines (NSAIDs) and targeted biologic therapies (such as TNF or IL-17 inhibitors) to control spinal inflammation and preserve mobility.",
    references: [
      { title: "Ankylosing spondylitis", source: "NHS", url: "https://www.nhs.uk/conditions/ankylosing-spondylitis/" },
      { title: "Ankylosing Spondylitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ankylosingspondylitis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  sciatica: {
    whatIs:
      "Sciatica describes nerve pain radiating along the path of the sciatic nerve—from the lower back through the buttock and down the back of one leg, sometimes reaching the foot. It occurs when a nerve root exiting the lower spine becomes compressed or chemically irritated.",
    causesSummary:
      "Lumbar disc herniation accounts for most acute cases alongside age-related spinal narrowing or bone spurs.",
    causesAndRiskFactors: [
      "Slipped or herniated lumbar disc pressing on nerve roots (most commonly L4–S1)",
      "Lumbar spinal stenosis or bony osteophytes",
      "Heavy lifting with poor posture, prolonged sitting, or occupational vibration",
      "Deep buttock muscular irritation (piriformis syndrome)",
    ],
    signsAndSymptoms: [
      "Sharp, shooting, burning, or electric pain down one buttock and leg (usually worse than back ache)",
      "Tingling, pins-and-needles, or numbness in the calf, shin, or foot",
      "Pain spiking when coughing, sneezing, or sitting long hours",
    ],
    urgentCareRedFlags: [
      "Sudden difficulty controlling urine or bowels, inability to pass urine, or numbness around the groin/buttocks (saddle area) — Cauda Equina Syndrome surgical emergency; go to hospital immediately",
      "Sudden or progressive weakness / 'foot drop' making the foot slap or drag",
      "Sciatica on both legs at once, fever, unexplained weight loss, or history of cancer",
    ],
    howAssessed:
      "A clinician checks straight-leg raise nerve tension, leg muscle strength, sensation, and tendon reflexes. Persistent pain (>6–8 weeks) or neurological deficits prompt lumbar spine MRI and spine/orthopaedic referral.",
    treatmentAndCareOptions:
      "Most uncomplicated sciatica improves gradually within 4 to 8 weeks with staying gently active, avoiding heavy bending, targeted physiotherapy, and short-term medical pain or neuropathic pain relief; persistent severe nerve compression may require specialist epidural injections or microdiscectomy.",
    references: [
      { title: "Sciatica", source: "NHS", url: "https://www.nhs.uk/conditions/sciatica/" },
      { title: "Sciatica", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/sciatica.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "low-back-pain": {
    whatIs:
      "Low back pain is aching, tension, or stiffness anywhere between the bottom of the ribs and the gluteal fold. Most episodes are mechanical ('non-specific') muscular or ligamentous strain that settle within a few weeks with gentle activity, though specific spinal or medical causes must be excluded when warning signs appear.",
    causesSummary:
      "In most non-specific back pain, a single precise tissue injury cannot be pinpointed on routine scans; posture, muscle strain, and disc wear interact.",
    causesAndRiskFactors: [
      "Mechanical muscle or ligament strain after lifting, twisting, or sudden awkward movement",
      "Prolonged sedentary desk posture, weak core support, or poor mattress ergonomics",
      "Age-related disc wear, facet arthritis, or spinal stenosis",
      "Non-spinal mimics such as kidney infection, kidney stones, or pelvic disease",
    ],
    signsAndSymptoms: [
      "Dull aching, stiffness, or sharp muscular spasm across the lower lumbar area",
      "Morning tightness easing slowly after moving around",
      "Localized tenderness without shooting leg numbness or weakness",
    ],
    urgentCareRedFlags: [
      "Loss of bladder/bowel control, urinary retention, or numbness around groin/buttocks (emergency Cauda Equina warning)",
      "Back pain with high fever, unexplained weight loss, night pain waking you, or prior cancer history",
      "Severe pain after a major fall, road accident, or sudden progressive leg weakness",
    ],
    howAssessed:
      "Doctors focus on excluding nerve compression and serious 'red flag' illnesses through physical spinal and neurological testing. Routine X-rays or MRI scans are generally reserved for persistent symptoms (>6 weeks) or warning signs.",
    treatmentAndCareOptions:
      "Staying gently active rather than strict bed rest speeds recovery. Standard medical care includes guided physiotherapy/core exercise, heat/ergonomic adjustments, short-term analgesic relief, and specialist orthopaedic or pain evaluation for persistent structural issues.",
    references: [
      { title: "Back pain", source: "NHS", url: "https://www.nhs.uk/conditions/back-pain/" },
      { title: "Back Pain", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/backpain.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "gout-high-uric-acid": {
    whatIs:
      "Gout is a painful inflammatory arthritis triggered when excess uric acid in the blood forms sharp microscopic urate crystals inside a joint—most classically at the base of the big toe. Note that high blood uric acid alone without joint attacks does not always mean active gout, though chronic gout can damage joints and kidneys.",
    causesSummary:
      "Elevated uric acid results mostly from reduced kidney uric acid clearance alongside dietary purines and metabolic factors.",
    causesAndRiskFactors: [
      "Genetic differences in kidney uric acid excretion",
      "High-purine foods (red meat, organ meats, seafood) and sugary fructose beverages",
      "Obesity, high blood pressure, kidney impairment, dehydration, or diuretic medicines",
    ],
    signsAndSymptoms: [
      "Sudden severe throbbing pain, swelling, heat, and shiny redness in one joint (often big toe, ankle, or knee)",
      "Extreme sensitivity where even the weight of a light sheet hurts",
      "Attacks peaking over hours and slowly settling over 7–14 days; firm tophi lumps in chronic cases",
    ],
    urgentCareRedFlags: [
      "A hot, red, exquisitely swollen joint paired with high fever and chills — go to emergency care immediately to rule out bacterial septic arthritis",
      "Severe back/flank pain or blood in urine (possible uric acid kidney stone)",
      "Severe vomiting or dehydration",
    ],
    howAssessed:
      "Clinicians evaluate flare pattern, check blood uric acid (noting levels can appear falsely normal during an acute flare), kidney creatinine, metabolic screen, and occasionally examine joint fluid under polarised microscopy for urate crystals.",
    treatmentAndCareOptions:
      "Management has two phases: calming acute agonizing flares promptly with doctor-prescribed NSAIDs, colchicine, or corticosteroids, followed by long-term medical uric-acid-lowering therapy (such as allopurinol or febuxostat) plus hydration and dietary guidance when flares recur.",
    references: [
      { title: "Gout", source: "NHS", url: "https://www.nhs.uk/conditions/gout/" },
      { title: "Gout", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/gout.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "varicose-veins": {
    whatIs:
      "Varicose veins are enlarged, swollen, and twisted superficial veins most commonly visible on the legs and calves. They develop when tiny one-way valves inside leg veins weaken, allowing blood to pool downward under gravity rather than flowing smoothly back toward the heart.",
    causesSummary:
      "Inherited vein-wall weakness and prolonged upright venous pressure account for most primary varicose veins.",
    causesAndRiskFactors: [
      "Family history of varicose veins and advancing age",
      "Occupations involving standing or sitting for long hours (teachers, surgeons, retail staff)",
      "Pregnancy, obesity, or previous deep vein blood clots (DVT)",
    ],
    signsAndSymptoms: [
      "Visible bulging dark purple or blue twisted veins along calves or thighs",
      "Heavy, aching, throbbing, or cramping legs especially by evening",
      "Swollen ankles, dry itchy skin over ankles (venous eczema), or leg restlessness",
    ],
    urgentCareRedFlags: [
      "Sudden, unilateral swollen, hot, painful calf or thigh — seek emergency care immediately to rule out Deep Vein Thrombosis (DVT), especially if accompanied by chest pain or breathlessness",
      "Heavy bleeding from a bumped varicose vein (lie flat, elevate leg above heart, press firmly on bleeding spot, and seek emergency medical help)",
      "Hard, hot, tender red cord-like vein swelling or open non-healing skin ulcers near the ankle",
    ],
    howAssessed:
      "A clinician or vascular specialist inspects legs while standing and orders a non-invasive Venous Duplex Doppler ultrasound to check superficial valve reflux and verify deep vein patency.",
    treatmentAndCareOptions:
      "Mild symptoms often respond well to walking, leg elevation, maintaining healthy weight, and fitted medical compression stockings. Significant reflux, skin changes, or ulceration may be treated effectively by vascular surgeons using endothermal ablation, foam sclerotherapy, or vein stripping.",
    references: [
      { title: "Varicose veins", source: "NHS", url: "https://www.nhs.uk/conditions/varicose-veins/" },
      { title: "Varicose Veins", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/varicoseveins.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  migraine: {
    whatIs:
      "Migraine is a neurological headache disorder causing recurring attacks of moderate-to-severe throbbing head pain—often on one side—accompanied by nausea and heightened sensitivity to light and sound. Some people experience temporary visual or sensory warnings (aura) shortly before the headache starts.",
    causesSummary:
      "The exact cause is not fully understood; genetic brain-nerve excitability interacting with vascular and chemical signalling triggers attacks.",
    causesAndRiskFactors: [
      "Genetic susceptibility (frequently runs in families)",
      "Hormonal fluctuations around menstruation or perimenopause",
      "Skipped meals, dehydration, irregular sleep, bright glare, or stress 'let-down'",
      "Frequent overuse of acute painkillers worsening chronic daily headaches",
    ],
    signsAndSymptoms: [
      "Pulsating moderate-to-severe headache, often unilateral, lasting 4 to 72 hours",
      "Sensitivity to bright light, noise, and strong smells",
      "Nausea, vomiting, or temporary visual zigzags/blind spots (aura)",
    ],
    urgentCareRedFlags: [
      "Sudden explosive 'thunderclap' headache reaching peak severity within seconds — emergency warning of brain bleeding (go to ER immediately)",
      "Headache with sudden weakness/numbness on one side, facial droop, speech slurring, vision loss, seizure, or confusion (stroke emergency)",
      "Headache with high fever and stiff neck, or new headache beginning after age 50 or worsening with coughing",
    ],
    howAssessed:
      "Diagnosis is clinical using characteristic headache criteria and a detailed neurological exam to verify normal nerve function. Brain MRI/CT scans are ordered only if atypical or red-flag features appear.",
    treatmentAndCareOptions:
      "Treatment depends on monthly attack frequency and disability. Care combines identifying trigger patterns and keeping hydration/sleep steady with acute medical abortives (NSAIDs, triptans) and, for frequent migraines, doctor-prescribed preventive therapies.",
    references: [
      { title: "Migraine", source: "NHS", url: "https://www.nhs.uk/conditions/migraine/" },
      { title: "Migraine", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/migraine.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "tension-headache": {
    whatIs:
      "Tension-type headache is the most common form of primary headache, typically felt as a steady, dull, pressing ache or tight band squeezing both sides of the forehead, temples, or back of the head and neck. Unlike migraine, it usually does not cause nausea or throbbing visual auras.",
    causesSummary:
      "Exact pain pathways remain under study, involving heightened sensitivity in pericranial head/neck muscles and central pain-processing nerves.",
    causesAndRiskFactors: [
      "Mental stress, anxiety, fatigue, or long screen hours with poor neck posture",
      "Dehydration, missed meals, jaw clenching, or lack of restorative sleep",
      "Frequent over-the-counter painkiller intake causing medication-overuse headache",
    ],
    signsAndSymptoms: [
      "Mild-to-moderate steady bilateral pressure ('tight headband' feeling)",
      "Tenderness or tightness in scalp, neck, and upper shoulder muscles",
      "No severe vomiting or vision loss",
    ],
    urgentCareRedFlags: [
      "Sudden, extremely severe headache ('worst headache of your life')",
      "Headache accompanied by fever, stiff neck, confusion, seizure, or sudden weakness/slurred speech",
      "New progressive headache starting after age 50, worsening after head injury, or waking you nightly with vomiting (rule out brain mass/bleed urgently)",
    ],
    howAssessed:
      "A clinician reviews headache pattern, analgesic frequency, posture, vision, blood pressure, and performs a neurological exam. Imaging is reserved for warning signs or atypical features.",
    treatmentAndCareOptions:
      "Occasional episodes often ease with rest, hydration, ergonomic breaks, neck physiotherapy, and cautious short-term simple painkillers. Frequent chronic tension headaches benefit from stress management, stopping painkiller overuse, and doctor-guided preventive care.",
    references: [
      { title: "Tension headaches", source: "NHS", url: "https://www.nhs.uk/conditions/tension-headaches/" },
      { title: "Headache", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/headache.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "anxiety-sleep-support": {
    whatIs:
      "Anxiety disorders and chronic insomnia involve persistent, excessive worry, physical nervous tension, or ongoing difficulty falling or staying asleep even when conditions allow rest. When distress interferes with work, relationships, or physical wellbeing for weeks, structured assessment helps identify both mental health and medical contributors.",
    causesSummary:
      "Anxiety and sleep disorders arise from complex interactions among life stressors, brain neurotransmitter regulation, genetics, and physical illness.",
    causesAndRiskFactors: [
      "Prolonged financial, family, trauma, or occupational stress",
      "Inherited vulnerability and coexisting depression",
      "Medical contributors such as hyperthyroidism, chronic pain, sleep apnoea, or excess caffeine",
    ],
    signsAndSymptoms: [
      "Persistent uncontrollable worry, restlessness, or feeling constantly on edge",
      "Difficulty falling asleep, waking repeatedly at night, or non-refreshing sleep",
      "Physical tension signs: racing heart, muscle tightness, or stomach churning",
    ],
    urgentCareRedFlags: [
      "Any active thoughts of self-harm, hopelessness, or suicide — contact emergency hospital services, a trusted family member, or a crisis helpline immediately",
      "Sudden severe panic paired with crushing chest pain, arm/jaw pain, or breathlessness (always rule out cardiac emergencies first)",
      "Severe agitation, hallucinations, or sudden neurological changes",
    ],
    howAssessed:
      "A doctor takes a respectful mental health and sleep history, uses validated screening tools (like GAD-7), and checks physical mimics including thyroid function, anaemia, blood sugar, and medication/caffeine effects.",
    treatmentAndCareOptions:
      "Care depends on severity and patient preference. Cognitive Behavioural Therapy (CBT/CBT-I), regular circadian sleep habits, stress reduction, and evidence-based prescription anxiolytics or antidepressants supervised by a GP or psychiatrist form standard care.",
    references: [
      { title: "Generalised anxiety disorder", source: "NHS", url: "https://www.nhs.uk/mental-health/conditions/generalised-anxiety-disorder/overview/" },
      { title: "Insomnia", source: "NHS", url: "https://www.nhs.uk/conditions/insomnia/" },
      { title: "Sleep Disorders", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/sleepdisorders.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "epilepsy-support": {
    whatIs:
      "Epilepsy is a chronic neurological condition characterized by a tendency to experience two or more unprovoked seizures caused by sudden bursts of abnormal electrical activity in the brain. Proper diagnosis and continuous neurologist supervision are essential to keep patients safe and minimise seizure risks.",
    causesSummary:
      "In around half of people with epilepsy globally, no identifiable structural or genetic cause is found.",
    causesAndRiskFactors: [
      "Genetic epilepsy syndromes",
      "Brain injury from head trauma, stroke, birth oxygen deprivation, or meningitis/encephalitis",
      "Brain tumours, vascular malformations, or developmental cortical differences",
      "Triggers lowering threshold: missed medicines, sleep deprivation, alcohol, or flashing lights",
    ],
    signsAndSymptoms: [
      "Temporary staring spells or brief lapses in awareness (absence seizures)",
      "Uncontrolled stiffening and rhythmic jerking limbs with loss of consciousness (tonic-clonic)",
      "Sudden sensory auras (unusual smell, déjà vu, rising stomach feeling) before events",
    ],
    urgentCareRedFlags: [
      "A seizure lasting 5 minutes or longer, or repeated seizures without regaining full awareness between them — Status Epilepticus is a life-threatening emergency; call emergency services immediately",
      "A first-ever seizure, seizure during pregnancy, seizure in water, or seizure following a head injury",
      "Difficulty breathing or persistent confusion/weakness after a seizure ends",
    ],
    howAssessed:
      "A neurologist assesses eyewitness accounts (or video recordings) alongside an electroencephalogram (EEG) to record brain wave activity, high-resolution brain MRI to examine structure, and blood tests.",
    treatmentAndCareOptions:
      "Epilepsy requires dedicated medical management led by a neurologist. Prescribed anti-seizure medications (ASMs) control seizures in up to 70% of patients and must NEVER be stopped or altered abruptly without neurologist guidance; surgery or dietary therapy helps select drug-resistant cases.",
    references: [
      { title: "Epilepsy", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/epilepsy" },
      { title: "Epilepsy", source: "NHS", url: "https://www.nhs.uk/conditions/epilepsy/" },
      { title: "About Epilepsy", source: "CDC", url: "https://www.cdc.gov/epilepsy/about/index.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "ear-infection-support": {
    whatIs:
      "An ear infection typically affects either the outer ear canal (otitis externa, 'swimmer's ear') or the space behind the eardrum (otitis media, especially common in children). Fluid buildup behind the eardrum after colds causes throbbing earache and temporary muffled hearing.",
    causesSummary:
      "Viral colds blocking Eustachian tube drainage, trapped water, or bacterial colonisation inside the middle or outer ear cause most infections.",
    causesAndRiskFactors: [
      "Recent viral cold, sinusitis, or allergic nasal swelling blocking Eustachian drainage",
      "Shorter, flatter Eustachian tubes in infants and young children",
      "Water exposure, cotton-bud trauma, or hearing-aid canal irritation (outer ear)",
    ],
    signsAndSymptoms: [
      "Throbbing earache (children may pull at the ear and cry when lying flat)",
      "Feeling of ear fullness, crackling, or temporarily muffled hearing",
      "Fever or fluid/discharge draining if the eardrum has a small tear",
    ],
    urgentCareRedFlags: [
      "Painful red swelling behind the ear bone pushing the ear forward with high fever (mastoiditis emergency)",
      "Severe headache, stiff neck, confusion, or sudden weakness of one side of the face",
      "Ear pain in infants under 3 months with fever, or ear discharge in diabetic/older adults with severe pain",
    ],
    howAssessed:
      "A doctor examines the ear canal and eardrum using an otoscope, checks temperature and mastoid bone behind the ear, and refers recurrent fluid ('glue ear') or hearing concerns for audiology and ENT review.",
    treatmentAndCareOptions:
      "Many mild viral middle ear infections settle within 3 days with age-appropriate pain relief and hydration. High-risk infants, severe systemic illness, bacterial outer ear infections, or non-resolving fluid may require doctor-prescribed antibiotics, medicated ear drops, or ENT drainage.",
    references: [
      { title: "Ear infections", source: "NHS", url: "https://www.nhs.uk/conditions/ear-infections/" },
      { title: "Ear Infections", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/earinfections.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "eosinophilia-support": {
    whatIs:
      "Eosinophilia means having an elevated number of eosinophils—a specialised type of white blood cell—seen on a routine complete blood count (generally above 500 cells per microlitre). Rather than being a disease on its own, eosinophilia is a laboratory clue pointing toward allergic, parasitic, medication, or less commonly bone-marrow/autoimmune activity.",
    causesSummary:
      "Mild eosinophilia is most commonly triggered by allergies or intestinal parasites, while high persistent counts require targeted specialist investigation.",
    causesAndRiskFactors: [
      "Allergic conditions including asthma, allergic rhinitis, and atopic eczema",
      "Parasitic worm infections (helminths)",
      "Drug reactions to antibiotics, anticonvulsants, or supplements",
      "Uncommon autoimmune or hypereosinophilic blood disorders",
    ],
    signsAndSymptoms: [
      "Often discovered incidentally on blood tests without direct symptoms",
      "When symptomatic, reflects the underlying driver: wheezing, dry cough, sneezing, itchy rashes, or tummy upset",
    ],
    urgentCareRedFlags: [
      "Markedly elevated eosinophils (>1,500 cells/mcL) or rising counts paired with chest pain, breathlessness, leg swelling, or numbness/weakness — urgent specialist haematology/cardiology care required",
      "Widespread skin rash, facial swelling, and high fever after starting a new medication (DRESS syndrome emergency)",
      "Unexplained weight loss, drenching night sweats, or swollen lymph glands",
    ],
    howAssessed:
      "A clinician repeats the complete blood count with peripheral smear, checks stool samples for parasites, reviews all current medicines/herbs, and arranges chest X-ray or haematology referral when counts are high or persistent.",
    treatmentAndCareOptions:
      "Management depends strictly on finding and treating the underlying trigger—such as targeted deworming medicines for parasites, stopping offending drugs, optimising allergy/asthma care, or specialist haematological treatment for hypereosinophilic disorders.",
    references: [
      { title: "Eosinophil count - absolute", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/003649.htm" },
      { title: "Asthma & Allergy Overview", source: "NHS", url: "https://www.nhs.uk/conditions/allergic-rhinitis/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "anaemia-support": {
    whatIs:
      "Anaemia occurs when the body lacks sufficient healthy red blood cells or haemoglobin to carry adequate oxygen to tissues, leading to tiredness and weakness. Iron deficiency is the most widespread cause globally—especially in menstruating women and children—though vitamin B12, folate, chronic disease, and inherited traits (like thalassaemia trait in Pakistan) are also major causes.",
    causesSummary:
      "Anaemia always has an underlying reason—nutritional shortfall, poor absorption, chronic blood loss, or red-cell production disorders.",
    causesAndRiskFactors: [
      "Dietary iron, vitamin B12, or folate deficiency",
      "Heavy menstrual bleeding or slow digestive tract blood loss (ulcers, piles, coeliac disease)",
      "Increased demand during pregnancy and childhood growth",
      "Inherited haemoglobin variants (such as beta-thalassaemia trait) or chronic kidney/inflammatory disease",
    ],
    signsAndSymptoms: [
      "Persistent exhaustion, poor stamina, and shortness of breath climbing stairs",
      "Pale skin or inner lower eyelids, dizziness, or cold hands and feet",
      "Brittle spooned nails, headache, or palpitations",
    ],
    urgentCareRedFlags: [
      "Severe chest pain, shortness of breath at rest, rapid irregular heartbeat, or fainting — emergency care needed (possible transfusion)",
      "Vomiting blood, black tarry stools, or profuse heavy vaginal/rectal bleeding",
      "New unexplained iron-deficiency anaemia in men or postmenopausal women (urgent medical GI screening essential to exclude stomach or bowel cancer)",
    ],
    howAssessed:
      "Doctors assess haemoglobin, red cell size (MCV), serum ferritin, vitamin B12, folate, and reticulocytes, plus Hb electrophoresis where thalassaemia trait is possible, and evaluate menstruation or GI endoscopy to uncover hidden blood loss.",
    treatmentAndCareOptions:
      "Safe treatment requires identifying the exact type first (for example, taking unneeded iron when someone has thalassaemia trait can harm the liver). Proven care includes doctor-dosed oral or IV iron, B12/folate replacement, treating bleeding sources, and dietary Vitamin C pairing.",
    references: [
      { title: "Iron deficiency anaemia", source: "NHS", url: "https://www.nhs.uk/conditions/iron-deficiency-anaemia/" },
      { title: "Anemia", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/anemia.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "child-health": {
    whatIs:
      "Child health and paediatric wellness covers the physical growth, immunity, nutrition, digestion, and developmental milestones of infants, toddlers, and school-aged children. Because young children can become dehydrated or acutely unwell far faster than adults, any acute fever or breathing change requires prompt medical assessment.",
    causesSummary:
      "Frequent minor colds and tummy bugs are common while young immune systems mature, though growth, nutrition, and allergies need close attention.",
    causesAndRiskFactors: [
      "Developing immune systems exposed to respiratory viruses at school or daycare",
      "Dietary iron or vitamin D shortfalls affecting appetite, immunity, and growth",
      "Atopic predisposition to childhood eczema, asthma, or allergic rhinitis",
      "Gaps in routine childhood immunisations or unsafe water/hygiene exposure",
    ],
    signsAndSymptoms: [
      "Frequent mild coughs, runny noses, or seasonal ear discomfort",
      "Fussy appetite, mild constipation, or teething irritability",
      "Dry itchy flexural skin patches",
    ],
    urgentCareRedFlags: [
      "Any fever (≥38°C) in a baby under 3 months old — go to a paediatric hospital emergency room immediately",
      "Fast breathing, rib/neck sucking-in (retractions), grunting, blue lips, or stiff neck with lethargy/unresponsiveness",
      "Seizure, non-blanching purple/red rash (glass test), or dehydration signs (sunken eyes, no wet nappies for 6–8 hours, extreme drowsiness)",
    ],
    howAssessed:
      "A paediatrician or family doctor tracks weight/height centiles, head circumference, developmental milestones, hydration, ear/throat/chest exam, and runs blood/urine checks whenever fever persists or growth falters.",
    treatmentAndCareOptions:
      "Routine preventive health centers on WHO/EPI routine childhood immunisations, balanced nutrient-rich meals, oral rehydration therapy (ORS) during diarrhoea, and age-appropriate paediatric medical care whenever bacterial infection or asthma is diagnosed.",
    references: [
      { title: "Child health", source: "WHO", url: "https://www.who.int/health-topics/child-health" },
      { title: "Children's Health", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/childrenshealth.html" },
      { title: "National Institute of Health Pakistan", source: "NIH Pakistan", url: "https://www.nih.org.pk/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "erectile-dysfunction-mens-wellness": {
    whatIs:
      "Erectile dysfunction (ED) is the persistent or repeated inability to get or maintain an erection firm enough for satisfactory sexual activity. While occasional difficulty due to tiredness or stress is normal, ongoing ED can be an early medical warning marker of cardiovascular or metabolic health changes.",
    causesSummary:
      "Erections rely on blood flow, nerves, hormones, and emotional state; physical vascular factors and performance anxiety frequently overlap.",
    causesAndRiskFactors: [
      "Narrowed blood vessels from high blood pressure, diabetes, high cholesterol, or smoking",
      "Performance anxiety, depression, relationship stress, or chronic sleep exhaustion",
      "Hormonal imbalances (low testosterone or thyroid disease) or pelvic/prostate nerve injury",
      "Side-effects of certain blood pressure, antidepressant, or prostate medications",
    ],
    signsAndSymptoms: [
      "Consistent difficulty achieving an erection or erections too soft for intimacy",
      "Difficulty sustaining an erection until completion",
      "Loss of confidence or anticipatory anxiety around intimacy",
    ],
    urgentCareRedFlags: [
      "Painful, unwanted erection lasting longer than 4 hours (priapism emergency — go to hospital ER immediately to avoid permanent tissue injury)",
      "Sudden severe testicular pain or swelling (urgent emergency torsion rule-out)",
      "Chest pain or shortness of breath occurring during physical exertion or intimacy",
    ],
    howAssessed:
      "A doctor takes a private medical and relationship history, checks blood pressure and body mass, and orders morning blood tests (fasting glucose/HbA1c, lipid profile, morning total testosterone, thyroid function) to catch hidden cardiovascular risks.",
    treatmentAndCareOptions:
      "Treatment depends on whether vascular, metabolic, medication-related, or psychological drivers dominate. Proven care includes smoking cessation, exercise, controlling blood pressure/diabetes, psychosexual counselling, doctor-prescribed PDE-5 inhibitors (safe only if cardiac health permits and without nitrates), or urology specialist options.",
    references: [
      { title: "Erection problems (erectile dysfunction)", source: "NHS", url: "https://www.nhs.uk/conditions/erection-problems-erectile-dysfunction/" },
      { title: "Erectile Dysfunction", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/erectiledysfunction.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "premature-ejaculation-support": {
    whatIs:
      "Premature ejaculation (PE) is a common male sexual concern where ejaculation consistently happens earlier than desired—often within one minute of penetration—causing distress or frustration. It can be lifelong (primary) or develop later in life (secondary) due to stress, prostatitis, or erectile changes.",
    causesSummary:
      "Both heightened penile/nervous sensitivity and psychological anxiety play roles; exact biological thresholds vary among individuals.",
    causesAndRiskFactors: [
      "Performance anxiety, stress, or rushed sexual experiences",
      "Heightened serotonin/nerve reflex sensitivity in lifelong cases",
      "Secondary triggers including prostatitis, thyroid overactivity, or coexisting erectile worry",
      "Relationship tension or long gaps between intimacy",
    ],
    signsAndSymptoms: [
      "Ejaculating repeatedly before or shortly after penetration with minimal control",
      "Distress, embarrassment, or avoidance of intimacy",
    ],
    urgentCareRedFlags: [
      "Painful ejaculation with visible blood in semen or urine, high fever, chills, or severe perineal pain (urgent urology check for acute bacterial prostatitis)",
      "Sudden onset testicular swelling or severe groin pain",
      "Significant depression or relationship despair accompanied by thoughts of self-harm",
    ],
    howAssessed:
      "A clinician conducts a confidential history distinguishing lifelong versus recent-onset PE, screens for erectile difficulty or urinary symptoms, and arranges urine/prostate or thyroid tests if an underlying physical trigger is suspected.",
    treatmentAndCareOptions:
      "Depending on onset and severity, effective care combines behavioural pelvic/start-stop techniques, anxiety/relationship counselling, medically approved topical desensitising sprays or condoms, and doctor-supervised oral therapies when appropriate.",
    references: [
      { title: "Ejaculation problems", source: "NHS", url: "https://www.nhs.uk/conditions/ejaculation-problems/" },
      { title: "Prostate & Men's Health", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/prostatediseases.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "prostate-enlargement-support": {
    whatIs:
      "Benign Prostatic Hyperplasia (BPH) is a non-cancerous enlargement of the prostate gland common in men over age 50. As the gland grows around the urethra below the bladder, it can gradually squeeze urine flow and cause bothersome lower urinary tract symptoms.",
    causesSummary:
      "Exact triggers are linked with age-related male hormonal shifts (testosterone/DHT pathways) and prostate cell remodelling.",
    causesAndRiskFactors: [
      "Advancing age (increasing steadily after age 45–50)",
      "Natural age-related hormonal signalling within prostate tissue",
      "Family history of enlarged prostate, obesity, or diabetes",
    ],
    signsAndSymptoms: [
      "Waking frequently at night to pass urine (nocturia)",
      "Difficulty starting the urine stream (hesitancy) or a weak, interrupted flow",
      "Urgent sudden need to urinate, dribbling at the end, or feeling the bladder is not empty",
    ],
    urgentCareRedFlags: [
      "Sudden complete inability to pass urine with painful swelling in the lower belly (acute urinary retention — immediate emergency hospital catheterisation required)",
      "Visible blood in the urine, painful burning with high fever/chills, or bone/back pain with unexplained weight loss (urgent urological workup essential to rule out prostate cancer or severe infection)",
      "Swelling of legs or kidney pain from chronic urine backup",
    ],
    howAssessed:
      "A doctor or urologist reviews urinary symptom scores (IPSS), checks urine for infection/blood, performs a gentle digital rectal examination, orders serum PSA and kidney creatinine blood tests, and arranges pelvic/prostate ultrasound measuring gland size and post-void residual urine.",
    treatmentAndCareOptions:
      "Care depends on symptom severity and whether bladder emptying is safe. Mild cases benefit from evening fluid management and reducing caffeine; moderate-to-severe symptoms are treated medically with prescribed alpha-blockers or 5-alpha-reductase inhibitors, or minimally invasive urological surgery (such as TURP) if obstruction persists.",
    references: [
      { title: "Prostate enlargement (BPH)", source: "NHS", url: "https://www.nhs.uk/conditions/prostate-enlargement/" },
      { title: "Enlarged Prostate (BPH)", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/enlargedprostatebph.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
};
