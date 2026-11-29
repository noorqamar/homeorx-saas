import { ConditionOverview, LAST_MEDICALLY_REVIEWED } from "./condition-overviews";

export const OVERVIEWS_DIGESTIVE_RESP: Record<string, ConditionOverview> = {
  "fatty-liver": {
    whatIs:
      "Fatty liver disease (commonly metabolic dysfunction-associated steatotic liver disease, MASLD, previously NAFLD) develops when excess fat accumulates inside liver cells in people who drink little or no alcohol. While early fat buildup often causes minimal trouble, persistent liver inflammation can progress over years to fibrosis or cirrhosis.",
    causesSummary:
      "Exact individual susceptibility varies, though insulin resistance and metabolic overload drive fat storage in the liver.",
    causesAndRiskFactors: [
      "Overweight, abdominal obesity, insulin resistance, or type 2 diabetes",
      "High blood triglycerides, high cholesterol, or hypertension",
      "Diets rich in sugary drinks and refined carbohydrates alongside low physical activity",
      "Alcohol use, rapid weight loss, or certain medications in secondary cases",
    ],
    signsAndSymptoms: [
      "Often completely symptom-free in early stages",
      "Mild dull ache or heaviness in the upper right side of the abdomen",
      "Persistent low energy or sluggishness",
    ],
    urgentCareRedFlags: [
      "Yellowing of the whites of eyes or skin (jaundice), dark urine, or pale clay-coloured stools",
      "Swollen abdomen (ascites), swollen ankles, vomiting blood, or black tarry stools",
      "Sudden confusion, drowsiness, or personality changes requiring emergency hospital liver care",
    ],
    howAssessed:
      "Doctors assess liver enzymes (ALT, AST), metabolic blood panels (HbA1c, fasting lipids), and rule out viral hepatitis before ordering an abdominal ultrasound and fibrosis scoring (such as FIB-4 or FibroScan).",
    treatmentAndCareOptions:
      "Treatment depends on fibrosis stage and metabolic health. First-line medical management centers on gradual sustainable weight reduction, balanced Mediterranean-style eating, regular aerobic and resistance exercise, alcohol avoidance, and medical control of diabetes or lipids.",
    references: [
      { title: "Non-alcoholic fatty liver disease (NAFLD)", source: "NHS", url: "https://www.nhs.uk/conditions/non-alcoholic-fatty-liver-disease/" },
      { title: "Fatty Liver Disease", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/fattyliverdisease.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "hepatitis-support": {
    whatIs:
      "Hepatitis means inflammation of the liver tissue, most commonly caused by viral infections (Hepatitis A, B, C, or E), alcohol, medications, or autoimmune activity. Acute viral hepatitis can resolve or require medical support, whereas chronic Hepatitis B or C requires specialist monitoring to prevent cirrhosis or liver cancer.",
    causesSummary:
      "Viral transmission, toxins, alcohol, and immune reactions cause liver cell injury; chronic viral strains are major public-health concerns in Pakistan.",
    causesAndRiskFactors: [
      "Contaminated water or food (Hepatitis A and E)",
      "Unscreened blood transfusions, shared needles, unsterilised dental/surgical instruments, or perinatal transmission (Hepatitis B and C)",
      "Autoimmune hepatitis, excessive alcohol, or toxic medication/herbal overload",
    ],
    signsAndSymptoms: [
      "Jaundice (yellow eyes/skin), dark urine, and pale stools",
      "Nausea, loss of appetite, and right upper abdominal discomfort",
      "Pronounced fatigue, fever, or joint aches (many chronic cases have no early symptoms)",
    ],
    urgentCareRedFlags: [
      "Confusion, extreme sleepiness, or slurred speech (acute hepatic encephalopathy emergency)",
      "Vomiting blood, black stools, easy bruising, or bleeding gums",
      "Severe dehydration from persistent vomiting or rapid abdominal fluid swelling",
    ],
    howAssessed:
      "Diagnosis relies on specific blood serology (HBsAg, Anti-HCV, HAV/HEV IgM), quantitative viral PCR, liver function tests, coagulation profile (INR), abdominal ultrasound, and specialist hepatologist review.",
    treatmentAndCareOptions:
      "Care varies strictly by hepatitis type and liver scarring. Hepatitis A/E typically need medical hydration and rest, whereas chronic Hepatitis B and C often require highly effective prescription antiviral medications from a hepatologist (or preventive vaccination for Hepatitis B).",
    references: [
      { title: "Hepatitis B", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/hepatitis-b" },
      { title: "Hepatitis", source: "NHS", url: "https://www.nhs.uk/conditions/hepatitis/" },
      { title: "National Institute of Health Pakistan", source: "NIH Pakistan", url: "https://www.nih.org.pk/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "acidity-gerd": {
    whatIs:
      "Acid reflux and Gastro-oesophageal Reflux Disease (GERD) occur when stomach acid repeatedly flows back up into the food pipe (oesophagus) because the lower oesophageal valve relaxes inappropriately. Occasional heartburn is common, whereas frequent reflux irritates the oesophageal lining and warrants proper care.",
    causesSummary:
      "Mechanical valve relaxation, abdominal pressure, and dietary triggers contribute; structural hiatus hernia may also play a role.",
    causesAndRiskFactors: [
      "Large, late-night, fatty, fried, or heavily spiced meals",
      "Obesity, pregnancy, smoking, caffeine, or carbonated drinks",
      "Hiatus hernia where part of the upper stomach slides above the diaphragm",
      "Delayed stomach emptying or medicines such as NSAID painkillers",
    ],
    signsAndSymptoms: [
      "Burning discomfort behind the breastbone (heartburn) often worse after eating or lying flat",
      "Sour or bitter liquid rising into the throat or mouth",
      "Chronic cough, hoarseness, or frequent throat clearing",
    ],
    urgentCareRedFlags: [
      "Squeezing or crushing chest pain radiating to the jaw, neck, back, or arms with sweating or breathlessness — call emergency services immediately to rule out a heart attack",
      "Food sticking in the throat or difficulty/painful swallowing (dysphagia)",
      "Vomiting blood, coffee-ground vomit, black tarry stools, or unexplained weight loss (urgent endoscopy required to exclude cancer or bleeding ulcer)",
    ],
    howAssessed:
      "A doctor reviews symptom pattern and alarm features. Persistent reflux, dysphagia, or onset after age 50–55 typically prompts upper GI endoscopy, H. pylori testing, or pH monitoring by a gastroenterologist.",
    treatmentAndCareOptions:
      "Treatment depends on severity and endoscopic findings. Standard measures include smaller earlier evening meals, elevating the bed head, smoking cessation, antacids, H2 blockers, or doctor-prescribed proton pump inhibitors (PPIs) to heal oesophageal inflammation.",
    references: [
      { title: "Heartburn and acid reflux", source: "NHS", url: "https://www.nhs.uk/conditions/heartburn-and-acid-reflux/" },
      { title: "GERD", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/gerd.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "peptic-ulcer": {
    whatIs:
      "A peptic ulcer is an open sore that develops in the lining of the stomach (gastric ulcer) or the first portion of the small intestine (duodenal ulcer) when protective mucus is eroded by stomach acid. Medical assessment and confirmed healing are vital because ulcers can bleed or perforate.",
    causesSummary:
      "The vast majority of peptic ulcers are caused by H. pylori infection or regular painkiller use rather than spicy food or stress alone.",
    causesAndRiskFactors: [
      "Helicobacter pylori stomach infection",
      "Regular or high-dose NSAID painkillers and aspirin use",
      "Smoking and alcohol use slowing mucosal healing",
      "Rare hyper-acidic or systemic stress conditions in hospitalized patients",
    ],
    signsAndSymptoms: [
      "Burning or gnawing pain in the upper belly often felt between meals or at night",
      "Temporary pain easing after antacids (sometimes worsening soon after food with stomach ulcers)",
      "Bloating, nausea, or early fullness",
    ],
    urgentCareRedFlags: [
      "Sudden, agonizing, sharp upper abdominal pain spreading across a hard belly — emergency warning of ulcer perforation requiring immediate hospital surgery",
      "Vomiting blood or dark coffee-ground fluid, or passing black tarry stools",
      "Sudden weakness, fainting, chest tightness, or rapid unintended weight loss",
    ],
    howAssessed:
      "Diagnosis is confirmed by upper gastrointestinal endoscopy (with biopsies to rule out stomach cancer and check H. pylori), complemented by stool antigen or breath testing and blood count checks for anaemia.",
    treatmentAndCareOptions:
      "Confirmed peptic ulcers require standard medical therapy—specifically prescription proton pump inhibitors (PPIs) to allow ulcer closure, antibiotic therapy if H. pylori is positive, stopping offending NSAIDs, and follow-up endoscopy for gastric ulcers.",
    references: [
      { title: "Stomach ulcer", source: "NHS", url: "https://www.nhs.uk/conditions/stomach-ulcer/" },
      { title: "Peptic Ulcer", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/pepticulcer.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  ibs: {
    whatIs:
      "Irritable Bowel Syndrome (IBS) is a common functional disorder of the digestive tract characterized by recurrent abdominal pain linked with altered bowel habits—such as diarrhoea, constipation, or both—without visible structural inflammation or bowel damage on scans.",
    causesSummary:
      "The exact cause of IBS is not known; gut-brain communication, altered bowel motility, heightened nerve sensitivity, and prior gut infections interact.",
    causesAndRiskFactors: [
      "Disrupted gut-brain axis signalling and heightened visceral nerve sensitivity",
      "Previous acute gastroenteritis or food poisoning (post-infectious IBS)",
      "Dietary triggers such as fermentable carbohydrates (FODMAPs), dairy, or spicy/fatty meals",
      "Chronic stress, anxiety, or sleep disruption",
    ],
    signsAndSymptoms: [
      "Abdominal cramping or aching often easing after a bowel movement",
      "Recurrent diarrhoea, constipation, or alternating loose and hard stools",
      "Noticeable abdominal bloating, gas, or passage of clear mucus",
    ],
    urgentCareRedFlags: [
      "Visible red blood in stool, rectal bleeding, or unexplained persistent iron-deficiency anaemia — urgent evaluation is essential to exclude inflammatory bowel disease or bowel cancer",
      "Unintended weight loss, persistent fever, or diarrhoea waking you from sleep",
      "New bowel habit change over age 50 or a firm abdominal lump",
    ],
    howAssessed:
      "IBS is diagnosed carefully after excluding coeliac disease, infection, and inflammatory bowel disease using history, blood tests (CBC, CRP, coeliac antibodies), stool calprotectin/ova screening, and colonoscopy when alarm features exist.",
    treatmentAndCareOptions:
      "Care varies depending on whether diarrhoea, constipation, or pain predominates. Evidence-based approaches include targeted dietary guidance (such as supervised low-FODMAP trials), soluble fibre, gut-directed stress management, antispasmodics, or targeted motility medications.",
    references: [
      { title: "Irritable bowel syndrome (IBS)", source: "NHS", url: "https://www.nhs.uk/conditions/irritable-bowel-syndrome-ibs/" },
      { title: "Irritable Bowel Syndrome", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/irritablebowelsyndrome.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  constipation: {
    whatIs:
      "Constipation means having infrequent, difficult, painful, or incomplete bowel movements—generally fewer than three stools per week—or passing hard, dry stools. While often short-lived and diet-related, persistent changes require checking underlying causes.",
    causesSummary:
      "Slow stool transit through the colon can stem from low fluid/fibre, immobility, medications, pelvic floor coordination, or medical illness.",
    causesAndRiskFactors: [
      "Low dietary fibre, insufficient daily water intake, or delaying bathroom urges",
      "Low physical activity, travel, or routine changes",
      "Side-effects from iron tablets, opioid painkillers, calcium channel blockers, or antidepressants",
      "Underactive thyroid, diabetes, pregnancy, or bowel obstruction",
    ],
    signsAndSymptoms: [
      "Hard, dry, lumpy stools requiring straining",
      "Fewer than three bowel movements a week or feeling of blockage/incomplete emptying",
      "Mild lower abdominal bloating or dull cramping",
    ],
    urgentCareRedFlags: [
      "Complete inability to pass stool OR wind (gas) alongside worsening abdominal swelling, severe pain, and vomiting — medical emergency indicating possible bowel obstruction",
      "Blood mixed in stool, black stools, unexplained weight loss, or alternating diarrhoea starting persistently after age 50 (colon cancer screening essential)",
      "Sudden new constipation with lower back numbness or bladder loss (urgent spinal emergency)",
    ],
    howAssessed:
      "A clinician reviews stool frequency, medicines, diet, and red flags, examines the abdomen (and performs rectal examination if indicated), and may order thyroid/calcium blood checks or colonoscopy for persistent unexplained change.",
    treatmentAndCareOptions:
      "Treatment depends on duration and cause. Increasing fluids and dietary fibre, regular movement, upright toilet posture (footstool support), reviewing constipating drugs, and doctor-recommended osmotic or bulk-forming laxatives form standard care.",
    references: [
      { title: "Constipation", source: "NHS", url: "https://www.nhs.uk/conditions/constipation/" },
      { title: "Constipation", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/constipation.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  piles: {
    whatIs:
      "Piles (haemorrhoids) are swollen vascular cushions inside the lower rectum (internal) or under the skin around the anus (external). They are extremely common and frequently linked with straining, though rectal bleeding should always be verified medically rather than assumed to be piles alone.",
    causesSummary:
      "Increased pressure inside lower pelvic and rectal blood vessels causes cushions to stretch and swell.",
    causesAndRiskFactors: [
      "Chronic constipation and straining during bowel movements",
      "Prolonged sitting on the toilet or heavy lifting",
      "Pregnancy and childbirth increasing pelvic venous pressure",
      "Low-fibre diet, chronic diarrhoea, or advancing age weakening supportive tissue",
    ],
    signsAndSymptoms: [
      "Bright red blood noticed on toilet paper or dripping into the bowl after stool",
      "A soft lump felt around the anus or tissue that prolapses after straining",
      "Anal itching, mucus discharge, or mild aching soreness",
    ],
    urgentCareRedFlags: [
      "Profuse continuous rectal bleeding, blood clots, dizziness, or fainting — go to an emergency room immediately",
      "Persistent dark blood mixed inside stools, change in bowel habit, or unexplained weight loss (urgent assessment/colonoscopy essential to exclude bowel cancer)",
      "Sudden rock-hard, purple, agonizing external swelling with fever",
    ],
    howAssessed:
      "A doctor takes a bleeding and bowel history and performs a gentle external anal and digital rectal or proctoscopic exam. Colonoscopy is arranged when bleeding patterns or age warrant ruling out polyps or colorectal disease.",
    treatmentAndCareOptions:
      "Grade and symptom severity guide care. Stool-softening fibre and fluids, warm sitz baths, avoiding straining, short-term medicated topical creams, or outpatient surgical procedures (rubber band ligation, sclerotherapy, or haemorrhoidectomy) are standard medical treatments.",
    references: [
      { title: "Piles (haemorrhoids)", source: "NHS", url: "https://www.nhs.uk/conditions/piles-haemorrhoids/" },
      { title: "Hemorrhoids", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/hemorrhoids.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "anal-fissure": {
    whatIs:
      "An anal fissure is a small linear tear in the delicate mucosal skin lining the opening of the anal canal. Passing hard stools commonly injures this sensitive tissue, triggering painful muscle spasms that can keep the tear from healing comfortably.",
    causesSummary:
      "Mechanical mucosal tearing during stool passage—combined with tight sphincter spasm limiting blood flow—causes most fissures.",
    causesAndRiskFactors: [
      "Passing unusually large, hard, or dry stools",
      "Frequent episodes of acute diarrhoea irritating the anal lining",
      "Childbirth trauma or heightened resting anal sphincter muscle tone",
      "Underlying inflammatory bowel conditions in recurrent atypical fissures",
    ],
    signsAndSymptoms: [
      "Sharp tearing pain during stool passage followed by deep burning lasting minutes to hours",
      "Thin streaks of bright red blood on tissue paper or stool surface",
      "Small sentinel skin tag or fear of passing bowel motions",
    ],
    urgentCareRedFlags: [
      "Throbbing, hot perianal lump with fever and chills (possible abscess requiring urgent surgical drainage)",
      "Heavy rectal bleeding, dark blood mixed with stool, or unexplained weight loss",
      "Inability to pass urine due to severe pelvic spasm",
    ],
    howAssessed:
      "Diagnosis is typically made by gentle visual inspection of the anal margin without painful instrumentation. Chronic or atypically located fissures may prompt specialist colorectal referral for anoscope exam under comfort measures.",
    treatmentAndCareOptions:
      "Most acute fissures heal within weeks once stools stay soft via high-fibre foods, ample water, gentle osmotic stool softeners, and warm sitz baths. Chronic fissures may need doctor-prescribed sphincter-relaxing ointments or specialist surgical evaluation.",
    references: [
      { title: "Anal fissure", source: "NHS", url: "https://www.nhs.uk/conditions/anal-fissure/" },
      { title: "Digestive Care", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/constipation.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "fistula-support": {
    whatIs:
      "An anal fistula is a small abnormal tunnel that forms under the skin connecting the inner anal canal (often an infected anal gland) to a tiny opening near the perianal skin. It commonly follows a drained perianal abscess and causes recurring fluid or pus discharge.",
    causesSummary:
      "Most anal fistulas originate from localized infection in anal crypt glands; a smaller fraction relate to inflammatory bowel disease or prior surgery.",
    causesAndRiskFactors: [
      "Previous perianal abscess draining spontaneously or surgically",
      "Crohn's disease or chronic intestinal inflammation",
      "Prior perianal trauma, infection, or radiation",
    ],
    signsAndSymptoms: [
      "Persistent or intermittent watery, bloody, or pus-like discharge staining underwear",
      "Skin irritation, itching, or recurring tender swelling near the anus",
      "Throbbing pain that temporarily eases whenever fluid drains",
    ],
    urgentCareRedFlags: [
      "Spreading hot, red, exquisitely painful swelling near the anus with high fever, shaking chills, or severe weakness — medical emergency (abscess/sepsis risk needing urgent hospital surgical drainage)",
      "Difficulty passing urine or severe progressive abdominal pain",
      "Sudden bleeding from the tract",
    ],
    howAssessed:
      "A colorectal surgeon performs careful perianal examination, probing/imaging such as endoanal ultrasound or pelvic MRI fistulogram to map whether the tract passes through sphincter muscles, and screens for Crohn's disease when complex.",
    treatmentAndCareOptions:
      "Unlike simple fissures, established anal fistulas rarely close permanently without colorectal surgical guidance. Depending on tract anatomy, specialists recommend fistulotomy, seton drainage, LIFT, or sphincter-preserving procedures alongside clean sitz-bath hygiene.",
    references: [
      { title: "Anal fistula", source: "NHS", url: "https://www.nhs.uk/conditions/anal-fistula/" },
      { title: "Skin & Tissue Care", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/skinconditions.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "gallbladder-stone-support": {
    whatIs:
      "Gallstones (cholelithiasis) are hardened deposits of cholesterol or bile pigment that form inside the gallbladder, a small pouch beneath the liver storing bile. Many silent gallstones cause no symptoms, while stones blocking bile ducts trigger severe colic pain and inflammation.",
    causesSummary:
      "Stones form when cholesterol or bilirubin becomes overly concentrated in bile or when the gallbladder empties sluggishly; exact triggers vary.",
    causesAndRiskFactors: [
      "Cholesterol supersaturation in bile",
      "Overweight, rapid weight loss, or crash dieting",
      "Female sex, pregnancy, oestrogen therapy, or family history of gallstones",
      "Increasing age (over 40) or diabetes",
    ],
    signsAndSymptoms: [
      "Silent in most individuals until a duct becomes temporarily blocked",
      "Sudden intense gripping pain under the right ribs or centre upper belly spreading to the back or right shoulder",
      "Nausea, vomiting, or heaviness after fatty meals",
    ],
    urgentCareRedFlags: [
      "Severe upper abdominal pain lasting longer than 4 to 6 hours paired with high fever and shivering (acute cholecystitis emergency)",
      "Yellowing of skin or whites of eyes (jaundice), tea-dark urine, and pale stools",
      "Severe pain radiating straight through to the back with intractable vomiting (possible acute pancreatitis emergency)",
    ],
    howAssessed:
      "An abdominal ultrasound is the primary diagnostic test, supported by liver enzymes, bilirubin, amylase/lipase, white blood cell count, and sometimes MRCP imaging if a stone is suspected in the common bile duct.",
    treatmentAndCareOptions:
      "Asymptomatic stones usually need only watchful monitoring and balanced low-fat nutrition. Once gallstones cause repeated biliary colic, cholecystitis, or duct blockage, standard curative surgical care is laparoscopic cholecystectomy (gallbladder removal) by a surgeon.",
    references: [
      { title: "Gallstones", source: "NHS", url: "https://www.nhs.uk/conditions/gallstones/" },
      { title: "Gallstones", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/gallstones.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "kidney-stone-support": {
    whatIs:
      "Kidney stones (renal calculi) are hard mineral and salt crystals—commonly calcium oxalate or uric acid—that form inside the kidneys when urine becomes concentrated. Small stones may pass out silently, whereas moving stones can obstruct urine flow and trigger intense flank colic.",
    causesSummary:
      "Low fluid intake and urinary crystal saturation drive stone formation alongside dietary, genetic, and metabolic contributors.",
    causesAndRiskFactors: [
      "Inadequate daily water intake (chronic dehydration in hot climates)",
      "Family or personal history of prior kidney stones",
      "High urinary calcium, oxalate, sodium, or uric acid levels (including gout)",
      "Recurrent urinary infections, digestive bypass conditions, or certain supplements",
    ],
    signsAndSymptoms: [
      "Sharp cramping pain in the side and lower back shifting toward the lower groin",
      "Pink, red, or brown urine (blood from lining irritation)",
      "Urgent, frequent, or burning urination with nausea",
    ],
    urgentCareRedFlags: [
      "Severe flank pain accompanied by fever, shaking chills, or confusion — life-threatening infected obstructed kidney requiring emergency hospital drainage and IV antibiotics",
      "Complete inability to pass urine or severe pain in someone with only one functioning kidney",
      "Uncontrollable vomiting preventing fluid intake or heavy visible blood clots in urine",
    ],
    howAssessed:
      "Clinicians perform urinalysis, blood kidney function (creatinine/eGFR, electrolytes, uric acid), and imaging—usually renal ultrasound or non-contrast CT KUB scan—to check stone size, position, and kidney swelling (hydronephrosis).",
    treatmentAndCareOptions:
      "Care depends heavily on stone size, location, pain control, and kidney function. Small stones (<5 mm) often pass with prescribed medical pain relief, alpha-blocker relaxation, and fluids; larger or obstructing stones require urological procedures like shockwave lithotripsy (ESWL) or ureteroscopy.",
    references: [
      { title: "Kidney stones", source: "NHS", url: "https://www.nhs.uk/conditions/kidney-stones/" },
      { title: "Kidney Stones", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/kidneystones.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  asthma: {
    whatIs:
      "Asthma is a chronic inflammatory condition of the lung airways (bronchi) causing them to become swollen, narrowed, and overly sensitive to triggers. During flare-ups, airway muscles tighten and produce excess mucus, causing wheezing, chest tightness, and shortness of breath.",
    causesSummary:
      "The exact cause of asthma is not fully understood; inherited allergic tendency and environmental airway exposures combine.",
    causesAndRiskFactors: [
      "Family history of asthma, eczema, or allergic rhinitis (atopy)",
      "Airborne allergens including house dust mites, pollen, pet dander, and mould",
      "Air pollution, biomass smoke, tobacco smoke, and cold dry air",
      "Respiratory viral infections, vigorous exercise, or workplace dust/fumes",
    ],
    signsAndSymptoms: [
      "Whistling wheeze when breathing out, especially early morning or at night",
      "Persistent dry or mucus-producing cough and chest tightness",
      "Shortness of breath triggered by exercise, cold air, or allergen exposure",
    ],
    urgentCareRedFlags: [
      "Severe difficulty breathing, inability to speak in full sentences, blue or grey lips/nails, or silent chest — call emergency services or go to hospital ER immediately",
      "Reliever (blue) inhaler failing to ease breathlessness or needed more frequently than every 4 hours",
      "Extreme drowsiness, fast heartbeat, or sinking skin between ribs when breathing",
    ],
    howAssessed:
      "A physician or pulmonologist reviews trigger patterns and performs lung function measurements—specifically spirometry with bronchodilator reversibility, FeNO breath testing, and peak expiratory flow tracking.",
    treatmentAndCareOptions:
      "Asthma is effectively controlled with an individualized written Asthma Action Plan. Standard medical care combines daily inhaled corticosteroid (ICS) preventer inhalers to calm airway inflammation alongside fast-acting rescue bronchodilator inhalers for sudden symptoms.",
    references: [
      { title: "Asthma", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/asthma" },
      { title: "Asthma", source: "NHS", url: "https://www.nhs.uk/conditions/asthma/" },
      { title: "About Asthma", source: "CDC", url: "https://www.cdc.gov/asthma/about/index.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  bronchitis: {
    whatIs:
      "Bronchitis is inflammation of the bronchial tubes that carry air into and out of the lungs, causing coughing and increased mucus production. Acute bronchitis usually follows a viral cold and improves over two to three weeks, whereas chronic bronchitis involves persistent cough lasting at least three months across two years.",
    causesSummary:
      "Acute cases are mostly viral infections; chronic bronchitis typically stems from long-term tobacco smoke or air pollution exposure.",
    causesAndRiskFactors: [
      "Respiratory viruses (influenza, RSV, coronaviruses, rhinovirus) in acute bronchitis",
      "Active or passive cigarette/huqqa smoking and indoor biomass smoke",
      "Dust, chemical fumes, and heavy urban air pollution",
      "Underlying asthma, weak immunity, or acid reflux irritating airways",
    ],
    signsAndSymptoms: [
      "Nagging cough producing clear, white, yellow, or green phlegm",
      "Chest soreness, mild wheezing, or shortness of breath on exertion",
      "Low-grade fever, body aches, or fatigue during acute infection",
    ],
    urgentCareRedFlags: [
      "Coughing up fresh blood or blood-streaked mucus — urgent evaluation is essential to rule out tuberculosis, pneumonia, or lung cancer",
      "Severe breathlessness, chest pain, high persistent fever, or oxygen saturation dropping below 92%",
      "Confusion, blue lips, or cough lasting longer than 3 weeks in a smoker or older adult",
    ],
    howAssessed:
      "A doctor listens to lung sounds via stethoscope, checks temperature and pulse oximetry, and orders a chest X-ray, sputum testing (important for TB screening where relevant), or spirometry if cough persists beyond 3 weeks.",
    treatmentAndCareOptions:
      "Most viral acute bronchitis improves with rest, fluids, and symptom support without antibiotics. Confirmed bacterial infections, chronic bronchitis (part of COPD), or persistent wheezing require targeted medical inhalers, antibiotics only when clearly indicated, and complete smoking cessation.",
    references: [
      { title: "Bronchitis", source: "NHS", url: "https://www.nhs.uk/conditions/bronchitis/" },
      { title: "Acute Bronchitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/acutebronchitis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "copd-support": {
    whatIs:
      "Chronic Obstructive Pulmonary Disease (COPD) is a progressive lung condition combining chronic bronchitis and emphysema that causes persistent airflow blockage and breathing difficulty. While lung damage cannot be reversed, early diagnosis, smoke avoidance, and medical treatment slow progression and improve daily life.",
    causesSummary:
      "Long-term airway inhalation injury—chiefly tobacco smoke and cooking biomass smoke—accounts for most cases globally.",
    causesAndRiskFactors: [
      "Long-term tobacco smoking or secondhand smoke exposure",
      "Indoor air pollution from wood, dung, or biomass cooking stoves and occupational dust",
      "Rare inherited alpha-1 antitrypsin protein deficiency",
      "History of severe childhood respiratory infections or poorly controlled chronic asthma",
    ],
    signsAndSymptoms: [
      "Increasing breathlessness initially during stairs or brisk walking, later even at rest",
      "Persistent daily cough with phlegm production ('smoker's cough')",
      "Wheezing, chest tightness, and frequent winter chest infections",
    ],
    urgentCareRedFlags: [
      "Severe acute shortness of breath at rest, inability to speak, drowsiness, or bluish lips — call emergency hospital services immediately",
      "Sudden swelling of ankles, chest pain, or coughing up blood",
      "Marked spike in sputum volume/thickness with high fever requiring urgent exacerbation antibiotics and steroids",
    ],
    howAssessed:
      "Definitive diagnosis requires post-bronchodilator spirometry showing persistent airflow obstruction (FEV1/FVC < 0.70), paired with chest imaging, pulse oximetry or arterial blood gases, and cardiac screening.",
    treatmentAndCareOptions:
      "Treatment depends on obstruction severity and flare history. Key medical care includes absolute smoking cessation, long-acting bronchodilator and inhaled steroid therapies, pneumococcal/flu vaccines, pulmonary rehabilitation exercises, and supervised home oxygen for low resting saturation.",
    references: [
      { title: "Chronic obstructive pulmonary disease (COPD)", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/chronic-obstructive-pulmonary-disease-(copd)" },
      { title: "COPD", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/copd.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "allergic-rhinitis": {
    whatIs:
      "Allergic rhinitis (commonly called hay fever when seasonal) is inflammation inside the nasal passages triggered when the immune system overreacts to harmless airborne particles. It produces repetitive sneezing, nasal itching, congestion, and watery discharge, either seasonally or year-round.",
    causesSummary:
      "Sensitised IgE antibodies release histamine and inflammatory mediators upon airborne allergen contact.",
    causesAndRiskFactors: [
      "Tree, grass, or weed pollens (common seasonally in Lahore and across Pakistan)",
      "Indoor allergens such as house dust mites, cockroach particles, mould spores, and pet dander",
      "Family history of allergic rhinitis, asthma, or atopic eczema",
    ],
    signsAndSymptoms: [
      "Fits of repeated sneezing, especially on waking",
      "Clear watery nasal discharge or alternating stuffiness",
      "Itchy nose, throat palate, inner ears, and red watery eyes",
    ],
    urgentCareRedFlags: [
      "New onset wheezing, chest tightness, or difficulty breathing (screening for coexisting asthma)",
      "One-sided nasal blockage with bloody discharge or facial numbness (specialist ENT evaluation to exclude tumour or polyp pathology)",
      "Painful swelling around the eye, double vision, or high fever",
    ],
    howAssessed:
      "Diagnosis is usually clinical based on allergen exposure pattern and pale swollen nasal mucosa on examination. Allergists or ENT doctors may perform skin-prick testing or specific IgE blood tests when triggers remain unclear.",
    treatmentAndCareOptions:
      "Allergen avoidance measures (dust-mite covers, nasal saline rinses, pollen masks) help alongside targeted medical care such as non-drowsy oral antihistamines, intranasal corticosteroid sprays, or specialist allergen immunotherapy.",
    references: [
      { title: "Allergic rhinitis", source: "NHS", url: "https://www.nhs.uk/conditions/allergic-rhinitis/" },
      { title: "Allergy", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/allergy.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  sinusitis: {
    whatIs:
      "Sinusitis is swelling and inflammation of the air-filled cavities around the nose, cheeks, and forehead. Most acute sinus episodes develop after viral colds and clear within two to three weeks, whereas chronic sinusitis causes nasal blockage and facial pressure lasting 12 weeks or longer.",
    causesSummary:
      "Viral infections, allergies, and structural blockage of sinus drainage openings prevent mucus from clearing properly.",
    causesAndRiskFactors: [
      "Common cold or viral upper respiratory tract infections",
      "Allergic rhinitis swelling nasal passages",
      "Nasal polyps, deviated nasal septum, smoking, or dental root infections",
    ],
    signsAndSymptoms: [
      "Throbbing pressure or pain over the forehead, cheeks, or between the eyes, worse when bending down",
      "Blocked nose with reduced sense of smell",
      "Thick yellow-green nasal mucus or throat drainage",
    ],
    urgentCareRedFlags: [
      "Redness, swelling, or bulging around an eyelid/eye socket, blurred or double vision, or painful eye movements — seek immediate emergency care (orbital cellulitis warning)",
      "Severe headache with high fever, stiff neck, confusion, or sensitivity to light (meningitis warning)",
      "Persistent one-sided blood-stained nasal discharge or facial numbness",
    ],
    howAssessed:
      "A clinician reviews symptom duration and examines nasal passages. Persistent chronic sinusitis (>12 weeks) or recurrent episodes are referred to an ENT specialist for nasal endoscopy and CT sinus imaging.",
    treatmentAndCareOptions:
      "Acute viral sinusitis typically responds to saline nasal rinses, steam humidification, and simple pain relief. Chronic or severe bacterial cases may require prescribed intranasal steroid sprays, targeted antibiotics when bacterial infection is confirmed, or functional endoscopic sinus surgery (FESS).",
    references: [
      { title: "Sinusitis (sinus infection)", source: "NHS", url: "https://www.nhs.uk/conditions/sinusitis-sinus-infection/" },
      { title: "Sinusitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/sinusitis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  tonsillitis: {
    whatIs:
      "Tonsillitis is inflammation of the two oval lymph glands (palatine tonsils) at the back of the throat, usually triggered by a viral infection or less commonly Group A streptococcal bacteria. It occurs frequently in school-aged children and young adults.",
    causesSummary:
      "Most episodes are viral (such as adenovirus or influenza); bacterial strep throat accounts for a smaller share requiring targeted care.",
    causesAndRiskFactors: [
      "Viral respiratory infections spread through coughs, sneezes, or close contact",
      "Streptococcus pyogenes bacterial throat infection",
      "School, nursery, or crowded indoor exposure",
    ],
    signsAndSymptoms: [
      "Sore throat and painful swallowing",
      "Swollen, red tonsils sometimes coated with white or yellow spots",
      "Fever, tender swollen neck glands, earache, or muffled voice",
    ],
    urgentCareRedFlags: [
      "Difficulty breathing, noisy stridor, drooling, or inability to swallow liquids",
      "Severe one-sided throat pain with inability to open the mouth fully (trismus) or 'hot potato' voice — emergency peritonsillar abscess (quinsy) warning",
      "High fever, neck stiffness, extreme lethargy, or widespread rash",
    ],
    howAssessed:
      "A clinician inspects the throat, checks temperature and lymph nodes, applies clinical scoring (such as Centor/FeverPAIN), and may take a rapid strep test or throat swab to distinguish bacterial from viral infection.",
    treatmentAndCareOptions:
      "Viral tonsillitis resolves with hydration, rest, and doctor-approved pain/fever relief. Confirmed bacterial streptococcal tonsillitis requires a full course of prescribed antibiotics to prevent complications like rheumatic fever, while severe recurrent cases may be evaluated by ENT for tonsillectomy.",
    references: [
      { title: "Tonsillitis", source: "NHS", url: "https://www.nhs.uk/conditions/tonsillitis/" },
      { title: "Tonsillitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/tonsillitis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "ulcerative-colitis-support": {
    whatIs:
      "Ulcerative colitis (UC) is a chronic inflammatory bowel disease (IBD) causing continuous mucosal inflammation and tiny ulcers along the inner lining of the colon and rectum, alternating between flares and remission.",
    causesSummary:
      "An abnormal immune response to gut microbiota in genetically susceptible individuals drives chronic colonic inflammation.",
    causesAndRiskFactors: [
      "Genetic susceptibility and dysregulated mucosal immune signalling",
      "Gut microbiome alterations and prior gastrointestinal infections",
      "Stress and NSAID painkillers triggering symptom flares",
    ],
    signsAndSymptoms: [
      "Recurring loose stools often containing blood or mucus",
      "Urgent need to pass stool (tenesmus) and lower abdominal cramping",
      "Fatigue, reduced appetite, unintended weight loss, and iron-deficiency anaemia",
    ],
    urgentCareRedFlags: [
      "More than 6 bloody stools per day, high fever, rapid heart rate, or severe abdominal distension (severe acute colitis — go to Hospital ER immediately!)",
      "Never stop prescribed mesalamine, biologics, or steroids without your gastroenterologist's supervision",
      "Signs of severe dehydration, fainting, or persistent rectal bleeding",
    ],
    howAssessed:
      "Gastroenterologists confirm UC using colonoscopy with mucosal biopsies, stool calprotectin, blood inflammatory markers (CRP/ESR), CBC for anaemia, and stool cultures to exclude infections.",
    treatmentAndCareOptions:
      "Standard medical therapy (5-ASAs/mesalamine, corticosteroids for flares, immunomodulators, or biologics) controls mucosal inflammation. Homeopathic consultations with Dr. Noor ul Qamar offer supportive symptom and stress care alongside specialist treatment.",
    references: [
      { title: "Ulcerative colitis", source: "NHS", url: "https://www.nhs.uk/conditions/ulcerative-colitis/" },
      { title: "Ulcerative Colitis", source: "NIDDK (NIH)", url: "https://www.niddk.nih.gov/health-information/digestive-diseases/ulcerative-colitis" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "celiac-disease-support": {
    whatIs:
      "Celiac disease is an autoimmune digestive disorder in which eating gluten (a protein found in wheat, barley, and rye) triggers an immune attack that damages the tiny absorptive villi lining the small intestine.",
    causesSummary:
      "Gluten peptides provoke an autoimmune reaction in genetically predisposed people carrying HLA-DQ2 or HLA-DQ8 genes.",
    causesAndRiskFactors: [
      "Autoimmune response to dietary gluten in wheat, barley, and rye",
      "Family history of celiac disease or Type 1 diabetes / autoimmune thyroiditis",
    ],
    signsAndSymptoms: [
      "Chronic diarrhoea, pale foul-smelling stools, abdominal bloating, and gas",
      "Fatigue, iron-deficiency anaemia, and vitamin D/B12 deficiencies",
      "Poor growth or delayed puberty in children",
      "Itchy blistering rash (dermatitis herpetiformis) in some individuals",
    ],
    urgentCareRedFlags: [
      "Severe refractory diarrhoea, marked weight loss, or persistent vomiting",
      "Do NOT reintroduce wheat/gluten — strict lifelong gluten avoidance is the only proven protection against intestinal villous damage",
      "Severe anaemia, bone fractures, or growth faltering in children",
    ],
    howAssessed:
      "Diagnosis requires serological blood tests (tTG-IgA, total IgA) while consuming gluten, often confirmed by upper endoscopy with duodenal biopsy.",
    treatmentAndCareOptions:
      "A strict, lifelong 100% gluten-free diet is the cornerstone treatment allowing intestinal villi to heal. Individualised homeopathic consultations with Dr. Noor ul Qamar support residual digestive sensitivity and nutritional vitality.",
    references: [
      { title: "Coeliac disease", source: "NHS", url: "https://www.nhs.uk/conditions/coeliac-disease/" },
      { title: "Celiac Disease", source: "NIDDK (NIH)", url: "https://www.niddk.nih.gov/health-information/digestive-diseases/celiac-disease" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "mouth-ulcers": {
    whatIs:
      "Aphthous mouth ulcers (canker sores) are small, shallow, painful round or oval sores that develop on the soft tissues inside the mouth—such as the inner cheeks, lips, gums, or tongue—and are not contagious.",
    causesSummary:
      "Minor mucosal injury, local immune overreaction, nutritional deficits, and stress trigger transient tissue breakdown.",
    causesAndRiskFactors: [
      "Accidental cheek biting, sharp tooth edges, or braces irritation",
      "Deficiencies in vitamin B12, iron, folic acid, or zinc",
      "Stress, sleep deprivation, and acidic/spicy foods",
      "Sodium lauryl sulphate (SLS) in toothpastes or underlying celiac/IBD",
    ],
    signsAndSymptoms: [
      "Round or oval white/yellow-centred sores with a bright red border",
      "Tingling or burning sensation before the sore opens",
      "Sharp stinging pain when speaking, chewing, or drinking acidic liquids",
    ],
    urgentCareRedFlags: [
      "Any single mouth ulcer lasting longer than 3 weeks without healing (urgent dental/ENT check required to rule out oral cancer)",
      "High fever, widespread blistering across lips/eyes/genitals, or inability to swallow fluids",
      "Recurrent deep ulcers paired with genital ulcers or eye inflammation (possible Behcet's disease)",
    ],
    howAssessed:
      "A doctor or dentist inspects the ulcer margins and healing timeline, ordering CBC, ferritin, B12, and folate tests for chronic recurrence and biopsying any sore persisting beyond 3 weeks.",
    treatmentAndCareOptions:
      "Most minor ulcers heal in 7–14 days with salt-water rinses, SLS-free toothpaste, and soothing topical gels. Individualised homeopathic consultations with Dr. Noor ul Qamar address recurrence and digestive/nutritional balance.",
    references: [
      { title: "Mouth ulcers", source: "NHS", url: "https://www.nhs.uk/conditions/mouth-ulcers/" },
      { title: "Canker Sores", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/cankersores.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "diverticulitis-support": {
    whatIs:
      "Diverticulosis is the presence of small bulging pouches (diverticula) in the muscular wall of the large intestine; diverticulitis occurs when one or more of these pouches become inflamed or infected.",
    causesSummary:
      "Chronic high colonic pressure from low-fibre diets and constipation contributes to pouch formation and bacterial trapping.",
    causesAndRiskFactors: [
      "Low dietary fibre, chronic constipation, and ageing",
      "Sedentary lifestyle, obesity, and smoking",
      "Frequent NSAID or steroid use increasing complication risk",
    ],
    signsAndSymptoms: [
      "Persistent pain usually in the lower left side of the abdomen",
      "Fever, nausea, bloating, and sudden change in bowel habits (constipation or diarrhoea)",
      "Mild tenderness and cramping in uncomplicated diverticular disease",
    ],
    urgentCareRedFlags: [
      "Sudden severe left lower abdominal pain with fever, chills, vomiting, or rigid abdomen (acute diverticulitis/perforation — Hospital ER immediately!)",
      "Bright red rectal bleeding or inability to pass gas or stool",
    ],
    howAssessed:
      "Clinicians evaluate acute pain with blood counts (WBC/CRP) and abdominal CT scan; colonoscopy is performed several weeks after recovery to rule out other colonic pathology.",
    treatmentAndCareOptions:
      "Acute diverticulitis requires physician-guided bowel rest, clear liquids, and antibiotics when indicated, followed by high-fibre nutrition in remission. Individualised homeopathic consultations with Dr. Noor ul Qamar support bowel comfort in remission.",
    references: [
      { title: "Diverticular disease and diverticulitis", source: "NHS", url: "https://www.nhs.uk/conditions/diverticular-disease-and-diverticulitis/" },
      { title: "Diverticular Disease", source: "NIDDK (NIH)", url: "https://www.niddk.nih.gov/health-information/digestive-diseases/diverticular-disease" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "adenoids-support": {
    whatIs:
      "Adenoids are a patch of lymphatic immune tissue high behind the nose and roof of the mouth. In children, frequent infections or allergies can cause them to swell (adenoid hypertrophy), partially blocking nasal airflow and Eustachian tube drainage.",
    causesSummary:
      "Repeated viral or bacterial upper-respiratory exposure and allergic inflammation enlarge adenoid lymphoid tissue.",
    causesAndRiskFactors: [
      "Recurrent childhood colds, sinus infections, and throat infections",
      "Allergic rhinitis and environmental dust/smoke exposure",
      "Normal early-childhood immune hypertrophy (peaking ages 3–7 before shrinking)",
    ],
    signsAndSymptoms: [
      "Chronic nasal blockage forcing habitual mouth breathing",
      "Noisy breathing, snoring, or dry cracked lips upon waking",
      "Hyponasal ('blocked-nose') voice quality",
      "Recurrent ear infections or muffled hearing from Eustachian tube blockage",
    ],
    urgentCareRedFlags: [
      "Pauses in breathing during sleep (obstructive sleep apnoea), gasping, or daytime extreme sleepiness",
      "Failure to thrive, severe swallowing difficulty, or recurrent ear infections threatening hearing",
      "High fever with neck stiffness or severe breathing distress",
    ],
    howAssessed:
      "An ENT specialist or paediatrician checks nasal airflow, throat, and eardrums, sometimes using lateral neck X-ray or flexible nasendoscopy and sleep assessment if apnoea is suspected.",
    treatmentAndCareOptions:
      "Medical management includes nasal saline, intranasal corticosteroid sprays, treating allergies, or adenoidectomy when sleep apnoea or chronic glue ear persists. Homeopathic consultations with Dr. Noor ul Qamar support upper-respiratory resilience.",
    references: [
      { title: "Adenoids and adenoidectomy", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/003011.htm" },
      { title: "Enlarged adenoids", source: "Mayo Clinic", url: "https://www.mayoclinic.org/diseases-conditions/enlarged-adenoids/symptoms-causes/syc-20350592" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "nasal-polyps-support": {
    whatIs:
      "Nasal polyps are soft, painless, benign teardrops of swollen mucous membrane lining the nasal passages and paranasal sinuses, most often linked to chronic eosinophilic or allergic sinus inflammation.",
    causesSummary:
      "Long-standing mucosal inflammation causes fluid accumulation and painless tissue outgrowths inside the sinuses.",
    causesAndRiskFactors: [
      "Chronic rhinosinusitis, asthma, and allergic fungal sinus sensitivity",
      "Aspirin-exacerbated respiratory disease (AERD)",
      "Genetic susceptibility and environmental irritant exposure",
    ],
    signsAndSymptoms: [
      "Persistent nasal stuffiness and mouth breathing",
      "Diminished or absent sense of smell and dull taste",
      "Runny nose, thick post-nasal drip, and facial/forehead pressure",
      "Snoring and sleep disturbance",
    ],
    urgentCareRedFlags: [
      "One-sided nasal blockage with blood-stained discharge, facial numbness, or double vision (requires urgent ENT endoscopy/CT)",
      "Severe sudden headache, high fever, or swelling around an eye",
      "Asthma attacks triggered by aspirin/NSAIDs (Samter's triad — avoid NSAIDs and alert your physician)",
    ],
    howAssessed:
      "An ENT specialist diagnoses nasal polyps via anterior rhinoscopy or nasal endoscopy and orders a sinus CT scan to map sinus involvement and exclude unilateral masses.",
    treatmentAndCareOptions:
      "First-line medical care uses saline nasal rinses, intranasal corticosteroid sprays, short oral steroid courses, or targeted biologics/endoscopic surgery. Homeopathic consultations with Dr. Noor ul Qamar support mucosal allergy balance.",
    references: [
      { title: "Nasal polyps", source: "NHS", url: "https://www.nhs.uk/conditions/nasal-polyps/" },
      { title: "Nasal Polyps", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/nasalpolyps.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "deviated-nasal-septum-support": {
    whatIs:
      "A deviated nasal septum occurs when the thin wall of cartilage and bone separating the left and right nostrils is shifted off-centre, narrowing one nasal passage and sometimes predisposing to turbinate swelling and sinus congestion.",
    causesSummary:
      "Septal deviation may be present from birth or follow a childhood or adult nasal impact.",
    causesAndRiskFactors: [
      "Congenital developmental asymmetry",
      "Prior nose injury from sports, falls, or accidents",
      "Overlapping allergic rhinitis swelling the nasal turbinates and worsening blockage",
    ],
    signsAndSymptoms: [
      "Narrowed airflow through one nostril, worse during colds or allergies",
      "Noisy breathing during sleep, snoring, or dry morning throat",
      "Recurrent sinus pressure or occasional crusting and minor nosebleeds",
    ],
    urgentCareRedFlags: [
      "Severe facial trauma, sudden bridge deformity, or septal haematoma after injury",
      "Frequent heavy unexplained nosebleeds or unilateral foul/bloody discharge",
      "Severe obstructive sleep apnoea",
    ],
    howAssessed:
      "An ENT clinician inspects the internal nasal septum with a speculum or endoscope to separate fixed structural deviation from reversible mucosal swelling.",
    treatmentAndCareOptions:
      "Mild symptoms are managed by treating mucosal swelling (saline rinses, allergy control); severe fixed obstruction is corrected surgically via septoplasty. Homeopathic consultations with Dr. Noor ul Qamar address coexisting allergic congestion.",
    references: [
      { title: "Deviated septum", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001600.htm" },
      { title: "Deviated septum", source: "Mayo Clinic", url: "https://www.mayoclinic.org/diseases-conditions/deviated-septum/symptoms-causes/syc-20351710" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "allergic-pharyngitis-throat-care": {
    whatIs:
      "Allergic pharyngitis is chronic irritation and inflammation of the back of the throat (pharynx) triggered by inhaled allergens or post-nasal mucus drip rather than an acute bacterial infection.",
    causesSummary:
      "Airborne dust, pollen, cold dry air, or silent acid reflux repeatedly irritate delicate throat mucosa.",
    causesAndRiskFactors: [
      "Allergic rhinitis causing chronic post-nasal drip down the throat",
      "Dust mites, smoke, air-conditioning dryness, and seasonal pollen",
      "Laryngopharyngeal acid reflux (silent reflux) or voice strain",
    ],
    signsAndSymptoms: [
      "Scratchy, dry, or tickling sensation in the throat",
      "Frequent throat clearing and dry hacking cough worse in the morning or night",
      "Mild soreness without high fever or swollen pus-covered tonsils",
    ],
    urgentCareRedFlags: [
      "High fever, white pus spots on tonsils, swollen tender neck glands, or severe pain swallowing (needs strep throat evaluation)",
      "Drooling, muffled 'hot-potato' voice, or difficulty breathing/opening the mouth (peritonsillar abscess/epiglottitis — ER immediately!)",
      "Hoarseness lasting longer than 3 weeks in an adult",
    ],
    howAssessed:
      "A clinician examines the throat and nasal passages to check for post-nasal cobblestoning and rule out bacterial strep pharyngitis (using rapid strep/culture if fever or exudates are present).",
    treatmentAndCareOptions:
      "Care targets the underlying nasal drip or reflux trigger with saline rinses, allergen reduction, warm gargles, and antihistamines when needed. Homeopathic consultations with Dr. Noor ul Qamar support upper-airway allergy resilience.",
    references: [
      { title: "Sore throat", source: "NHS", url: "https://www.nhs.uk/conditions/sore-throat/" },
      { title: "Pharyngitis - sore throat", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/000655.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
};
