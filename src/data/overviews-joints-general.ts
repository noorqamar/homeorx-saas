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
  "varicocele-support": {
    whatIs:
      "A varicocele is an enlargement of the pampiniform plexus veins inside the scrotum (similar to varicose veins in the leg), most commonly occurring on the left side due to venous valve weakness and drainage anatomy.",
    causesSummary:
      "Faulty or absent venous valves allow blood to pool inside the scrotal veins, raising local venous pressure and warmth.",
    causesAndRiskFactors: [
      "Congenital weakness of spermatic vein valves (often appearing during adolescence)",
      "Left-sided anatomical venous drainage angle",
      "Prolonged standing or heavy straining raising abdominal venous pressure",
    ],
    signsAndSymptoms: [
      "Dull, aching, or heavy dragging scrotal sensation that worsens by evening or standing",
      "Visible or palpable 'bag of worms' coiled veins above the testicle when standing",
      "Discomfort eased by lying flat",
      "Occasionally associated with reduced sperm count or motility",
    ],
    urgentCareRedFlags: [
      "Sudden, severe, acute testicular pain with swelling or nausea (possible testicular torsion — Hospital ER immediately!)",
      "Sudden right-sided varicocele appearing in an older adult or a lump that does not flatten when lying down",
      "Fever, chills, or acute hot tender scrotum (epididymo-orchitis)",
    ],
    howAssessed:
      "A urologist examines the scrotum both standing and lying down and confirms vein diameter and reflux using a painless scrotal colour Doppler ultrasound, plus semen analysis if fertility is a concern.",
    treatmentAndCareOptions:
      "Mild painless varicoceles may only need supportive briefs and monitoring; significant pain, testicular shrinkage, or fertility impact may warrant urological varicocelectomy or embolisation. Homeopathic consultations with Dr. Noor ul Qamar provide supportive venous comfort.",
    references: [
      { title: "Varicocele", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001284.htm" },
      { title: "Varicocele", source: "Mayo Clinic", url: "https://www.mayoclinic.org/diseases-conditions/varicocele/symptoms-causes/syc-35376618" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "low-sperm-count-support": {
    whatIs:
      "Oligospermia refers to a lower-than-reference sperm concentration in ejaculate (below 15–16 million sperm per millilitre on WHO semen analysis criteria), often evaluated alongside sperm motility and morphology.",
    causesSummary:
      "Pre-testicular hormonal signals, testicular heat/varicocele/oxidative stress, or partial tract blockages can lower sperm output.",
    causesAndRiskFactors: [
      "Varicocele raising scrotal temperature and oxidative stress",
      "Smoking, excessive heat (laptops on lap, saunas), obesity, and chronic sleep debt",
      "Past mumps orchitis, untreated genital infections, or environmental toxins",
      "Endocrine imbalances (low gonadotropins, thyroid disorders, high prolactin)",
    ],
    signsAndSymptoms: [
      "Usually no obvious outward symptoms other than difficulty achieving conception",
      "Occasionally dull scrotal ache (if varicocele present) or low libido if testosterone is low",
    ],
    urgentCareRedFlags: [
      "Sudden testicular pain, trauma, or swelling",
      "Zero sperm (azoospermia) or severe hormonal deficiency requiring specialist reproductive urology and karyotyping",
      "Urethral discharge, fever, or painful urination indicating acute infection",
    ],
    howAssessed:
      "Workup includes two separate semen analyses (after 2–7 days abstinence), hormonal blood tests (FSH, LH, total testosterone, prolactin, TSH), and scrotal ultrasound.",
    treatmentAndCareOptions:
      "Standard care addresses reversible factors (quitting tobacco, cooling habits, treating infections, varicocele repair, hormonal therapy, or ART/IUI/IVF when indicated). Homeopathic consultations with Dr. Noor ul Qamar offer supportive constitutional and lifestyle guidance.",
    references: [
      { title: "Low sperm count", source: "NHS", url: "https://www.nhs.uk/conditions/low-sperm-count/" },
      { title: "Male Infertility", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/maleinfertility.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "azoospermia-male-fertility-support": {
    whatIs:
      "Azoospermia is the complete absence of measurable spermatozoa in centrifuged semen analysis. It is broadly divided into obstructive azoospermia (a blockage in the reproductive tract) and non-obstructive azoospermia (impaired sperm production).",
    causesSummary:
      "Ejaculatory duct/vas deferens blockages or intrinsic testicular/hormonal production failure account for azoospermia.",
    causesAndRiskFactors: [
      "Obstructive causes: congenital absence of vas deferens, prior infection, or surgical scarring",
      "Non-obstructive causes: genetic variations (Klinefelter, Y-microdeletions), prior chemotherapy, or severe testicular injury",
      "Pre-testicular hormonal deficiency (hypogonadotropic hypogonadism)",
    ],
    signsAndSymptoms: [
      "Absence of sperm on repeat semen analyses; ejaculate volume is often normal unless ducts are blocked",
      "Possible low energy, reduced body hair, or small testes in endocrine/genetic causes",
    ],
    urgentCareRedFlags: [
      "Acute testicular swelling, pain, or fever",
      "Confirmed azoospermia must be evaluated by a reproductive urologist (hormones, genetics, micro-TESE options) — never rely solely on alternative care",
    ],
    howAssessed:
      "A reproductive urologist performs repeat centrifuged semen analysis, hormone panel (FSH, LH, testosterone), genetic testing (karyotype, Y-chromosome microdeletion), and transrectal/scrotal ultrasound.",
    treatmentAndCareOptions:
      "Specialist treatment may include hormone replacement (for hypogonadism), microsurgical duct reconstruction, or surgical sperm retrieval (micro-TESE/PESA) paired with ICSI. Homeopathic consultations with Dr. Noor ul Qamar provide supportive stress and general vitality care.",
    references: [
      { title: "Male Infertility", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/maleinfertility.html" },
      { title: "Infertility", source: "NHS", url: "https://www.nhs.uk/conditions/infertility/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "vertigo-balance-support": {
    whatIs:
      "Vertigo is a false sensation that you or your surroundings are spinning or tilting, most often arising from the inner ear's vestibular balance organs or, less commonly, central brain pathways.",
    causesSummary:
      "Dislodged inner-ear calcium crystals, viral nerve inflammation, or inner-ear fluid pressure disrupt balance signals.",
    causesAndRiskFactors: [
      "Benign paroxysmal positional vertigo (BPPV) triggered by head position changes",
      "Vestibular neuritis or labyrinthitis following viral illness",
      "Meniere's disease or vestibular migraine",
      "Neck strain, dehydration, or blood pressure drops (lightheadedness)",
    ],
    signsAndSymptoms: [
      "Spinning or swaying sensation lasting seconds to hours",
      "Nausea, vomiting, sweating, and involuntary eye movements (nystagmus)",
      "Unsteadiness while walking or turning quickly",
      "Ear ringing or fullness in Meniere's-type episodes",
    ],
    urgentCareRedFlags: [
      "Sudden dizziness accompanied by slurred speech, facial droop, arm weakness, double vision, or inability to walk (possible stroke — Hospital ER immediately!)",
      "Sudden vertigo with new severe headache, neck stiffness, or chest pain/fainting",
      "Sudden unilateral hearing loss",
    ],
    howAssessed:
      "A doctor performs a neurological exam, blood pressure checks, and Dix-Hallpike positional testing, ordering MRI or audiometry when central or hearing symptoms appear.",
    treatmentAndCareOptions:
      "BPPV responds rapidly to Epley canalith repositioning manoeuvres; acute episodes may use short-term vestibular suppressants. Homeopathic consultations with Dr. Noor ul Qamar support recurrent balance sensitivity alongside medical clearance.",
    references: [
      { title: "Vertigo", source: "NHS", url: "https://www.nhs.uk/conditions/vertigo/" },
      { title: "Dizziness and Vertigo", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/dizzinessandvertigo.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "tinnitus-support": {
    whatIs:
      "Tinnitus is the perception of sound—such as ringing, buzzing, humming, or hissing—in one or both ears without an external acoustic source. It is a symptom rather than a standalone disease.",
    causesSummary:
      "Inner-ear hair cell wear, earwax blockage, jaw/neck tension, or auditory nerve hypersensitivity alter sound signalling.",
    causesAndRiskFactors: [
      "Age-related or noise-induced inner-ear hearing changes",
      "Impacted earwax, middle-ear infection, or Eustachian tube dysfunction",
      "Temporomandibular joint (TMJ) jaw tension, neck strain, or high stress",
      "Certain ototoxic medicines or blood pressure fluctuations",
    ],
    signsAndSymptoms: [
      "Ringing, buzzing, roaring, or hissing heard predominantly in quiet environments",
      "Difficulty falling asleep or concentrating",
      "Heightened anxiety or irritability during loud episodes",
    ],
    urgentCareRedFlags: [
      "Tinnitus accompanied by sudden hearing loss in one ear within 24–72 hours (urgent ENT steroid evaluation needed)",
      "Pulsatile whooshing tinnitus matching your heartbeat (requires vascular imaging)",
      "Tinnitus with vertigo, facial weakness, or ear discharge",
    ],
    howAssessed:
      "Evaluation includes otoscopic earwax inspection, pure-tone audiometry, and ENT MRI if tinnitus is one-sided, pulsatile, or paired with asymmetric hearing loss.",
    treatmentAndCareOptions:
      "Management includes earwax removal, hearing aids/sound masking, CBT relaxation, and treating jaw/neck tension. Individualised homeopathic consultations with Dr. Noor ul Qamar support sleep and stress resilience.",
    references: [
      { title: "Tinnitus", source: "NHS", url: "https://www.nhs.uk/conditions/tinnitus/" },
      { title: "Tinnitus", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/tinnitus.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "chalazion-stye-support": {
    whatIs:
      "A stye (hordeolum) is an acute, tender red bump at the eyelash follicle caused by minor bacterial infection, whereas a chalazion is a typically painless, firmer lump deeper in the eyelid caused by a blocked meibomian oil gland.",
    causesSummary:
      "Thickened meibomian oil secretions or chronic eyelid margin inflammation (blepharitis) block normal gland drainage.",
    causesAndRiskFactors: [
      "Chronic blepharitis (flaky/oily eyelid margins) or rosacea",
      "Blocked meibomian oil glands or rubbing eyes with unwashed hands",
      "Expired eye makeup or poor contact lens hygiene",
    ],
    signsAndSymptoms: [
      "Painful red swelling near the eyelashes with tearing (stye)",
      "Smooth, painless pea-sized nodule inside the eyelid (chalazion)",
      "Mild eyelid heaviness or grittiness",
    ],
    urgentCareRedFlags: [
      "Spreading redness and swelling across the entire eyelid/cheek, fever, or painful eye movement (orbital cellulitis — Hospital ER immediately!)",
      "Blurred vision, severe eye pain, or a lump bleeding/ulcerating on the eyelid margin",
      "Chalazion persisting without shrinking beyond several months in older adults (ophthalmology check)",
    ],
    howAssessed:
      "An eye doctor or physician inspects the everted eyelid under magnification to confirm gland blockage and rule out preseptal cellulitis or atypical eyelid lesions.",
    treatmentAndCareOptions:
      "First-line care relies on clean warm compresses (10 minutes, 3–4 times daily) and gentle lid-margin cleansing; persistent chalazia may need minor ophthalmology drainage. Homeopathic consultations with Dr. Noor ul Qamar support recurring tendencies.",
    references: [
      { title: "Stye", source: "NHS", url: "https://www.nhs.uk/conditions/stye/" },
      { title: "Chalazion", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001006.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "conjunctivitis-support": {
    whatIs:
      "Conjunctivitis is inflammation of the conjunctiva—the thin, clear membrane lining the inner eyelids and covering the white of the eye—commonly caused by allergies, viruses, or bacteria.",
    causesSummary:
      "Airborne allergens, viral upper-respiratory spread, or bacterial contamination irritate conjunctival blood vessels.",
    causesAndRiskFactors: [
      "Seasonal pollen, house dust mites, and pet dander (allergic conjunctivitis)",
      "Adenovirus or other contagious viral infections",
      "Bacterial contamination from unwashed hands, towels, or contact lenses",
    ],
    signsAndSymptoms: [
      "Pink or red whites of the eyes",
      "Intense itching and clear tearing (allergic) or gritty sticky discharge (infective)",
      "Mild eyelid puffiness without severe deep eye pain or vision loss",
    ],
    urgentCareRedFlags: [
      "Moderate-to-severe eye pain, blurred vision, sensitivity to light (photophobia), or contact-lens-associated red eye (urgent ophthalmologist exam immediately!)",
      "Thick yellow-green pus in a newborn baby's eyes (urgent emergency)",
      "Chemical splash or foreign body trauma in the eye",
    ],
    howAssessed:
      "A doctor or optometrist checks visual acuity, pupil response, and the cornea (slit lamp) to rule out keratitis, uveitis, or acute glaucoma before confirming simple conjunctivitis.",
    treatmentAndCareOptions:
      "Allergic conjunctivitis uses lubricating artificial tears, cold compresses, and antihistamine drops; bacterial cases may need prescribed antibiotic drops. Individualised homeopathic consultations with Dr. Noor ul Qamar support recurring allergic sensitivity.",
    references: [
      { title: "Conjunctivitis", source: "NHS", url: "https://www.nhs.uk/conditions/conjunctivitis/" },
      { title: "Pink Eye (Conjunctivitis)", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/pinkeye.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "cervical-spondylosis": {
    whatIs:
      "Cervical spondylosis is age- and posture-related wear and tear affecting the spinal discs and facet joints of the neck (cervical spine), often causing localised neck stiffness or occasional nerve-root irritation.",
    causesSummary:
      "Gradual disc dehydration, bone-spur formation, and prolonged forward-head posture strain cervical muscles and joints.",
    causesAndRiskFactors: [
      "Natural ageing of cervical intervertebral discs and joints",
      "Prolonged computer, smartphone ('tech neck'), or driving posture",
      "Prior whiplash or neck strain injuries",
    ],
    signsAndSymptoms: [
      "Neck pain and morning stiffness easing slightly with gentle movement",
      "Pain radiating into the shoulder blades or base of the skull",
      "Occasional tingling or numbness down an arm if a nerve root is irritated",
    ],
    urgentCareRedFlags: [
      "Progressive arm/hand weakness, dropping objects, clumsy walking, or loss of bowel/bladder control (cervical myelopathy — urgent neurosurgical/ER assessment!)",
      "Neck pain following a fall, road accident, or accompanied by fever",
    ],
    howAssessed:
      "A physician assesses neck range of motion, arm reflexes, and strength, ordering cervical X-rays or MRI if radicular arm numbness or weakness is present.",
    treatmentAndCareOptions:
      "First-line care centres on physiotherapy, ergonomic workstation alignment, gentle heat, and short-term analgesics; surgery is reserved for severe nerve/cord compression. Homeopathic consultations with Dr. Noor ul Qamar support ongoing neck comfort.",
    references: [
      { title: "Cervical spondylosis", source: "NHS", url: "https://www.nhs.uk/conditions/cervical-spondylosis/" },
      { title: "Cervical Spondylosis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/000436.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "frozen-shoulder": {
    whatIs:
      "Frozen shoulder (adhesive capsulitis) is a condition in which the connective-tissue capsule surrounding the shoulder joint thickens and tightens, causing progressive stiffness and deep aching pain.",
    causesSummary:
      "Capsular inflammation leads to fibrous adhesions that restrict both active and passive shoulder rotation.",
    causesAndRiskFactors: [
      "Prolonged shoulder immobility after arm fracture, stroke, or surgery",
      "Diabetes mellitus (significantly higher incidence) and thyroid disorders",
      "Idiopathic capsular inflammation most common between ages 40 and 60",
    ],
    signsAndSymptoms: [
      "Freezing stage: worsening deep shoulder ache, especially at night",
      "Frozen stage: marked stiffness limiting overhead reach and external rotation",
      "Thawing stage: gradual improvement in range of motion over months",
    ],
    urgentCareRedFlags: [
      "Left shoulder pain accompanied by chest tightness, jaw pain, sweating, or shortness of breath (possible heart attack — call emergency services immediately!)",
      "Sudden inability to lift the arm after a fall (possible rotator cuff tear or fracture)",
      "Hot, red, swollen joint with fever (septic arthritis)",
    ],
    howAssessed:
      "A doctor examines both active and passive shoulder rotation (loss of passive external rotation is classic) and orders X-ray or ultrasound to rule out arthritis or rotator cuff tears, plus glucose/thyroid screening.",
    treatmentAndCareOptions:
      "Treatment combines targeted physiotherapy, heat, analgesics, or intra-articular steroid injections for severe early pain. Homeopathic consultations with Dr. Noor ul Qamar support pain comfort and constitutional recovery.",
    references: [
      { title: "Frozen shoulder", source: "NHS", url: "https://www.nhs.uk/conditions/frozen-shoulder/" },
      { title: "Frozen Shoulder", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/000455.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "plantar-fasciitis": {
    whatIs:
      "Plantar fasciitis is inflammation and micro-degeneration of the plantar fascia—the thick band of fibrous tissue running across the bottom of the foot connecting the heel bone to the toes.",
    causesSummary:
      "Repetitive tension overloads the fascia insertion at the heel, creating tiny micro-tears.",
    causesAndRiskFactors: [
      "Prolonged standing on hard floors or sudden increase in walking/running",
      "Flat feet, high arches, or tight Achilles tendons and calf muscles",
      "Unsupportive flat slippers or worn-out shoes, and excess body weight",
    ],
    signsAndSymptoms: [
      "Stabbing pain under the inner heel on the first steps in the morning",
      "Pain easing slightly after walking a few minutes, then aching after long standing",
      "Tenderness when pressing the bottom of the heel",
    ],
    urgentCareRedFlags: [
      "Sudden severe heel pain after a jump/fall with inability to bear weight",
      "Numbness, burning tingling in the foot sole, or foot ulcer in a diabetic patient",
      "Redness, warmth, and swelling over the back of the heel",
    ],
    howAssessed:
      "Diagnosis is clinical via tenderness at the medial heel tubercle and arch stretch; X-rays or ultrasound are only ordered to exclude stress fractures or nerve entrapment.",
    treatmentAndCareOptions:
      "Cornerstone recovery includes cushioned arch-supportive footwear, daily calf/plantar stretching, ice massage, and weight offloading. Homeopathic consultations with Dr. Noor ul Qamar offer supportive heel comfort care.",
    references: [
      { title: "Plantar fasciitis", source: "NHS", url: "https://www.nhs.uk/conditions/plantar-fasciitis/" },
      { title: "Plantar Fasciitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/007021.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "carpal-tunnel-syndrome": {
    whatIs:
      "Carpal tunnel syndrome occurs when the median nerve becomes compressed as it passes through the narrow carpal tunnel passageway on the palm side of the wrist, causing tingling, numbness, and hand weakness.",
    causesSummary:
      "Tissue swelling inside the rigid carpal tunnel squeezes the median nerve and reduces its blood supply.",
    causesAndRiskFactors: [
      "Repetitive wrist flexion, vibrating tools, or prolonged poor keyboard ergonomics",
      "Fluid retention during pregnancy",
      "Hypothyroidism, diabetes, or rheumatoid arthritis wrist inflammation",
      "Prior wrist fracture narrowing the tunnel space",
    ],
    signsAndSymptoms: [
      "Tingling, burning, or numbness in the thumb, index, middle, and half of the ring finger",
      "Night-time waking with hand pain relieved by shaking the hand",
      "Clumsiness or dropping small objects as grip weakens",
    ],
    urgentCareRedFlags: [
      "Visible wasting (flattening) of the thumb-base muscle or constant loss of finger sensation (needs urgent nerve conduction study & surgical decompression evaluation)",
      "Sudden hand weakness accompanied by slurred speech or facial droop (ER immediately)",
    ],
    howAssessed:
      "A doctor tests sensation, Phalen's/Tinel's signs, and thumb strength, and may order nerve conduction studies (NCS/EMG) or wrist ultrasound and thyroid/glucose blood checks.",
    treatmentAndCareOptions:
      "Early cases often respond to neutral night-time wrist splints, ergonomic adjustments, and treating thyroid/fluid drivers; severe persistent compression benefits from carpal tunnel release surgery. Homeopathic consultations with Dr. Noor ul Qamar support symptom comfort.",
    references: [
      { title: "Carpal tunnel syndrome", source: "NHS", url: "https://www.nhs.uk/conditions/carpal-tunnel-syndrome/" },
      { title: "Carpal Tunnel Syndrome", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/carpaltunnelsyndrome.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "tennis-elbow": {
    whatIs:
      "Tennis elbow (lateral epicondylitis) is an overuse tendon condition affecting the extensor tendon attachment on the outside bony prominence of the elbow, causing localised pain during gripping and wrist extension.",
    causesSummary:
      "Repetitive forearm muscle contractions create microscopic wear in the common extensor tendon.",
    causesAndRiskFactors: [
      "Repetitive gripping, lifting, typing, painting, or kitchen/manual work",
      "Racquet sports with poor technique or heavy equipment",
      "Sudden unaccustomed physical chores in adults aged 35–55",
    ],
    signsAndSymptoms: [
      "Aching or burning pain over the outer elbow bone",
      "Pain triggered by lifting a cup, turning a key, or shaking hands",
      "Morning forearm stiffness and weakened grip",
    ],
    urgentCareRedFlags: [
      "Inability to bend or straighten the elbow after a fall or visible joint deformity",
      "Hot, red, markedly swollen elbow joint with fever",
      "Numbness or tingling spreading into the fingers",
    ],
    howAssessed:
      "Diagnosis is clinical by palpating the lateral epicondyle and testing resisted wrist/middle-finger extension; X-ray or ultrasound is occasionally used to exclude joint arthritis.",
    treatmentAndCareOptions:
      "Most cases improve over months with activity modification, physiotherapy eccentric loading, and counterforce bracing. Individualised homeopathic consultations with Dr. Noor ul Qamar support tendon comfort and recovery.",
    references: [
      { title: "Tennis elbow", source: "NHS", url: "https://www.nhs.uk/conditions/tennis-elbow/" },
      { title: "Tennis Elbow", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/000449.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "fibromyalgia-support": {
    whatIs:
      "Fibromyalgia is a chronic central pain-processing condition characterised by widespread musculoskeletal pain, heightened tenderness, persistent fatigue, non-restorative sleep, and cognitive difficulty ('fibro-fog').",
    causesSummary:
      "Amplified pain signalling within the central nervous system lowers pain thresholds alongside sleep and stress dysregulation.",
    causesAndRiskFactors: [
      "Altered central pain amplification in brain and spinal cord pathways",
      "Triggered or worsened by severe physical trauma, viral illness, or prolonged psychological stress",
      "Genetic susceptibility and overlapping sleep disorders or IBS",
    ],
    signsAndSymptoms: [
      "Widespread aching across upper and lower body lasting >3 months",
      "Extreme fatigue and waking unrefreshed",
      "Difficulty concentrating, memory lapses, headaches, and heightened sensory sensitivity",
    ],
    urgentCareRedFlags: [
      "New severe joint swelling, morning stiffness >1 hour, or high fever (must rule out rheumatoid arthritis, lupus, or polymyalgia)",
      "Severe unexplained weight loss or progressive muscle weakness",
      "Severe depressive hopelessness or thoughts of self-harm",
    ],
    howAssessed:
      "A doctor diagnoses fibromyalgia clinically using symptom-severity and widespread-pain criteria after blood tests (CBC, ESR/CRP, TSH, vitamin D) rule out inflammatory, endocrine, or autoimmune mimics.",
    treatmentAndCareOptions:
      "Multidisciplinary care combines gentle graded aerobic exercise, sleep hygiene, psychological/CBT support, and prescribed nerve-pain modulators when needed. Individualised homeopathic consultations with Dr. Noor ul Qamar provide calm constitutional support.",
    references: [
      { title: "Fibromyalgia", source: "NHS", url: "https://www.nhs.uk/conditions/fibromyalgia/" },
      { title: "Fibromyalgia", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/fibromyalgia.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "bells-palsy-support": {
    whatIs:
      "Bell's palsy is a sudden, temporary weakness or paralysis of the muscles on one side of the face caused by acute inflammation and swelling of the 7th cranial (facial) nerve.",
    causesSummary:
      "Viral reactivation (commonly HSV-1) causes nerve swelling inside its narrow bony canal near the ear.",
    causesAndRiskFactors: [
      "Idiopathic facial nerve inflammation often linked to viral reactivation",
      "Higher risk during pregnancy, diabetes, or following upper-respiratory viral illness",
    ],
    signsAndSymptoms: [
      "Rapid weakness or drooping on one side of the face (including forehead)",
      "Difficulty closing the affected eye, watering, or dry eye irritation",
      "Drooling, altered taste, and ache behind the ear",
    ],
    urgentCareRedFlags: [
      "Sudden facial droop WITH arm weakness, leg weakness, slurred speech, confusion, or inability to raise the forehead normally (possible stroke — Hospital ER immediately!)",
      "Acute Bell's palsy onset within 72 hours (see a physician urgently for oral corticosteroids and eye protection drops!)",
      "Vesicular rash inside the ear canal (Ramsay Hunt syndrome requiring urgent antivirals)",
    ],
    howAssessed:
      "A doctor immediately differentiates peripheral Bell's palsy from central stroke (examining forehead movement, limbs, and speech), checks the ear for vesicles, and orders MRI/tests only if atypical.",
    treatmentAndCareOptions:
      "Prompt oral prednisolone within 72 hours plus strict lubricating eye drops/taping to protect the cornea are the medical standard. Individualised homeopathic consultations with Dr. Noor ul Qamar offer supportive recovery care alongside eye protection.",
    references: [
      { title: "Bell's palsy", source: "NHS", url: "https://www.nhs.uk/conditions/bells-palsy/" },
      { title: "Bell's Palsy", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/bellspalsy.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "ganglion-cyst-support": {
    whatIs:
      "A ganglion cyst is a benign, non-cancerous, fluid-filled sac that forms along a tendon sheath or joint capsule—most commonly on the back or inner side of the wrist, or occasionally on the fingers or top of the foot.",
    causesSummary:
      "Thick jelly-like synovial lubricating fluid leaks out through a tiny weak spot in the joint capsule or tendon sheath.",
    causesAndRiskFactors: [
      "Minor repetitive wrist joint strain or tendon micro-irritation",
      "Most common in women aged 20 to 40 and gymnasts/keyboard workers",
      "Underlying finger joint wear (mucous cysts near fingernails in older adults)",
    ],
    signsAndSymptoms: [
      "Visible smooth, firm-to-spongy round lump near a wrist joint",
      "Size may fluctuate with activity or rest",
      "Usually painless, though may ache or tingle if pressing on a nearby nerve",
    ],
    urgentCareRedFlags: [
      "Hard, irregular, rapidly growing lump or pain radiating with finger numbness/coldness (needs orthopedic ultrasound/MRI)",
      "Redness, heat, pus, or fever over the bump",
    ],
    howAssessed:
      "A clinician diagnoses a ganglion cyst by physical exam and transillumination (shining a small penlight through the fluid), using ultrasound if deep or uncertain.",
    treatmentAndCareOptions:
      "Painless cysts can simply be observed safely; painful or movement-limiting cysts may be managed with wrist splinting, medical aspiration, or surgical excision. Homeopathic consultations with Dr. Noor ul Qamar provide supportive non-invasive care.",
    references: [
      { title: "Ganglion cyst", source: "NHS", url: "https://www.nhs.uk/conditions/ganglion/" },
      { title: "Ganglion cyst", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001233.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "bedwetting-enuresis": {
    whatIs:
      "Nocturnal enuresis (bedwetting) is involuntary urination during sleep in children aged 5 years or older—a common developmental stage affecting roughly 15% of 5-year-olds and gradually resolving in most children.",
    causesSummary:
      "Deep sleep arousal thresholds, smaller functional nighttime bladder capacity, low nighttime antidiuretic hormone (ADH), or hidden constipation combine.",
    causesAndRiskFactors: [
      "Deep sleep preventing awakening when the bladder signals fullness",
      "Genetic family history (common when a parent experienced childhood bedwetting)",
      "Chronic hidden constipation pressing on the bladder",
      "Lower nighttime vasopressin (ADH) output or secondary triggers (UTI, diabetes, stress)",
    ],
    signsAndSymptoms: [
      "Involuntary wetting during night-time sleep without waking",
      "Occasional daytime urgency if constipation or bladder overactivity coexists",
    ],
    urgentCareRedFlags: [
      "Sudden return of bedwetting after 6+ dry months (secondary enuresis — check for UTI, diabetes, or constipation)",
      "Excessive thirst, frequent daytime urination, weight loss, or lethargy (rule out Type 1 diabetes promptly)",
      "Painful urination, daytime wetting/dribbling, or chronic constipation",
    ],
    howAssessed:
      "A paediatrician takes a voiding and bowel history, performs a physical exam, and runs a urinalysis to rule out urinary tract infection or diabetes.",
    treatmentAndCareOptions:
      "First-line support uses supportive positive reinforcement, daytime hydration (tapering before bed), treating constipation, and enuresis alarms or prescribed desmopressin when needed. Homeopathic consultations with Dr. Noor ul Qamar offer gentle pediatric support.",
    references: [
      { title: "Bedwetting in children", source: "NHS", url: "https://www.nhs.uk/conditions/bedwetting/" },
      { title: "Bedwetting", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001556.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "adhd-focus-support": {
    whatIs:
      "Attention-Deficit/Hyperactivity Disorder (ADHD) is a neurodevelopmental condition characterised by persistent patterns of inattention, hyperactivity, and/or impulsivity across multiple settings (home and school) that interfere with daily functioning.",
    causesSummary:
      "Genetic neurodevelopmental wiring affecting prefrontal executive-function networks interacts with environmental factors.",
    causesAndRiskFactors: [
      "Strong inherited genetic predisposition affecting dopamine/norepinephrine pathways",
      "Premature birth or early developmental vulnerabilities",
      "Aggravating lifestyle factors such as sleep deprivation, excess screen stimulation, or iron deficiency",
    ],
    signsAndSymptoms: [
      "Difficulty sustaining attention, losing items, or leaving tasks unfinished",
      "Fidgeting, restlessness, or interrupting conversations",
      "Emotional frustration and difficulty with time-management routines",
    ],
    urgentCareRedFlags: [
      "Severe aggression, self-harm risk, or sudden acute behavioural regression",
      "New staring spells or rhythmic jerking (rule out absence seizures)",
      "Never stop prescribed ADHD medications without your child psychiatrist/paediatrician",
    ],
    howAssessed:
      "A paediatrician, child psychiatrist, or clinical psychologist evaluates developmental history using standardised multi-setting rating scales (parent + teacher) and rules out hearing, vision, thyroid, sleep apnoea, or iron-deficiency mimics.",
    treatmentAndCareOptions:
      "Evidence-based care pairs parent behavioural training, school accommodations, and prescribed stimulant or non-stimulant medications when indicated. Individualised homeopathic consultations with Dr. Noor ul Qamar provide supportive calm and sleep-routine guidance.",
    references: [
      { title: "Attention deficit hyperactivity disorder (ADHD)", source: "NHS", url: "https://www.nhs.uk/conditions/attention-deficit-hyperactivity-disorder-adhd/" },
      { title: "Attention Deficit Hyperactivity Disorder", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/attentiondeficithyperactivitydisorder.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "autism-spectrum-support": {
    whatIs:
      "Autism spectrum disorder (ASD) is a lifelong neurodevelopmental difference affecting how a person communicates, interacts socially, and experiences sensory input, often accompanied by focused interests and co-occurring sleep or gastrointestinal sensitivities.",
    causesSummary:
      "Complex genetic and early neurodevelopmental factors shape brain connectivity and sensory processing.",
    causesAndRiskFactors: [
      "Multifactorial genetic variations influencing early brain development",
      "Co-occurring gastrointestinal motility, selective eating, or sleep-rhythm challenges",
    ],
    signsAndSymptoms: [
      "Differences in verbal/non-verbal social communication and eye contact",
      "Sensory sensitivities (sound, light, textures) and preference for predictable routines",
      "Common co-occurring constipation, reflux, or fragmented sleep",
    ],
    urgentCareRedFlags: [
      "Any sudden loss of previously acquired speech or motor skills, or suspected seizures (urgent paediatric neurology referral)",
      "Severe self-injurious behaviour or acute distress",
      "Beware of any practitioner promising to reverse or eliminate autism—autism is a lifelong neurodevelopmental profile",
    ],
    howAssessed:
      "Diagnosis is performed by developmental paediatricians, child psychiatrists, or multidisciplinary autism teams using standardised developmental observations and hearing/medical screening.",
    treatmentAndCareOptions:
      "Core support centres on early speech-language therapy, occupational/sensory therapy, and tailored educational support. Individualised homeopathic consultations with Dr. Noor ul Qamar provide ethical supportive care for sleep and digestive comfort.",
    references: [
      { title: "Autism", source: "NHS", url: "https://www.nhs.uk/conditions/autism/" },
      { title: "Autism Spectrum Disorder", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/autismspectrumdisorder.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "obesity-metabolic-wellness": {
    whatIs:
      "Obesity and metabolic syndrome involve excess body fat accumulation that increases strain on blood sugar regulation, blood pressure, liver fat, and weight-bearing joints, driven by interacting genetic, hormonal, dietary, and lifestyle factors.",
    causesSummary:
      "Sustained energy imbalance interacts with insulin resistance, sleep debt, stress cortisol, and endocrine slowdowns.",
    causesAndRiskFactors: [
      "Calorie-dense refined carbohydrates, sugary drinks, and sedentary work hours",
      "Endocrine contributors including hypothyroidism, PCOS, or Cushing's",
      "Chronic poor sleep (<6 hours) and stress-driven appetite hormones",
      "Certain medications such as steroids or some antidepressants",
    ],
    signsAndSymptoms: [
      "Elevated BMI or central abdominal waist circumference",
      "Daytime fatigue, afternoon energy crashes, and exertional breathlessness",
      "Associated knee/back ache, snoring, or fatty liver on ultrasound",
    ],
    urgentCareRedFlags: [
      "Rapid unexplained swelling of legs/face or sudden shortness of breath",
      "Severe snoring with daytime falling asleep (screen for sleep apnoea)",
      "Avoid unregulated 'weight-loss' pills or hidden steroid/stimulant powders",
    ],
    howAssessed:
      "Clinicians measure BMI, waist circumference, and blood pressure, and order fasting glucose/HbA1c, lipid profile, TSH, and liver function tests to assess metabolic risk.",
    treatmentAndCareOptions:
      "Evidence-based care centres on structured nutrition, regular physical activity, behavioural support, and medical/bariatric therapies when clinically indicated. Homeopathic consultations with Dr. Noor ul Qamar support metabolic habits and coexisting thyroid/digestive wellness.",
    references: [
      { title: "Obesity", source: "NHS", url: "https://www.nhs.uk/conditions/obesity/" },
      { title: "Obesity", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/obesity.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "hyperthyroidism-support": {
    whatIs:
      "Hyperthyroidism (overactive thyroid) occurs when the thyroid gland produces excess thyroid hormones (T3 and T4), accelerating the body's metabolism and affecting heart rate, temperature regulation, weight, and mood.",
    causesSummary:
      "Autoimmune thyroid stimulation (Graves' disease) or autonomous thyroid nodules drive excess hormone output.",
    causesAndRiskFactors: [
      "Graves' disease (autoimmune antibodies stimulating the thyroid)",
      "Toxic multinodular goitre or single hyperfunctioning thyroid nodule",
      "Thyroiditis (temporary inflammation releasing stored thyroid hormone)",
    ],
    signsAndSymptoms: [
      "Rapid or pounding heartbeat (palpitations) and fine hand tremors",
      "Unexplained weight loss despite increased appetite",
      "Heat intolerance, excessive sweating, anxiety, and insomnia",
      "Neck swelling (goitre) or frequent bowel movements",
    ],
    urgentCareRedFlags: [
      "Very rapid pounding heart (>120 bpm at rest), high fever, confusion, or severe agitation (thyroid storm — Hospital ER immediately!)",
      "Never stop prescribed carbimazole, methimazole, PTU, or beta-blockers abruptly without your endocrinologist",
      "Bulging eyes with vision changes or severe eye pain (Graves' ophthalmopathy)",
    ],
    howAssessed:
      "Diagnosis relies on blood tests showing suppressed TSH with elevated Free T4/Free T3, thyroid receptor antibodies (TRAb), and thyroid ultrasound or radioiodine uptake scan.",
    treatmentAndCareOptions:
      "Standard endocrinology treatments include antithyroid drugs (carbimazole/methimazole), beta-blockers for heart-rate control, radioiodine, or thyroid surgery. Homeopathic consultations with Dr. Noor ul Qamar offer supportive anxiety and sleep care alongside prescribed therapy.",
    references: [
      { title: "Overactive thyroid (hyperthyroidism)", source: "NHS", url: "https://www.nhs.uk/conditions/overactive-thyroid-hyperthyroidism/" },
      { title: "Hyperthyroidism", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/hyperthyroidism.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
};
