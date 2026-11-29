import { ConditionOverview, LAST_MEDICALLY_REVIEWED } from "./condition-overviews";

export const OVERVIEWS_SKIN_WOMEN: Record<string, ConditionOverview> = {
  "hair-loss": {
    whatIs:
      "Hair loss (alopecia) refers to increased shedding or visible thinning of hair from the scalp or other areas of the body. Losing roughly 50 to 100 hairs daily is part of the normal renewal cycle, but persistent shedding, widening partings, or patchy loss signals an underlying disruption in hair follicle cycling.",
    causesSummary:
      "Hair shedding can stem from hereditary traits, nutritional deficits, illness, or hormonal shifts; in some chronic cases, multiple triggers overlap.",
    causesAndRiskFactors: [
      "Genetic predisposition (androgenetic pattern thinning)",
      "Physiological stress, high fever, childbirth, or major surgery triggering telogen effluvium",
      "Nutritional deficiencies such as low iron (ferritin), protein, zinc, or vitamin D",
      "Endocrine conditions including thyroid disorders or polycystic ovary syndrome (PCOS)",
      "Autoimmune follicle inflammation, scalp fungal infections, or tight hairstyles causing traction",
    ],
    signsAndSymptoms: [
      "Gradual thinning across the crown or widening of the central hair parting",
      "Increased hair strands noticed on pillows, brushes, or shower drains",
      "Receding hairline or thinning at the temples",
      "Smooth circular patches of bare skin or localized scaling and itching",
    ],
    urgentCareRedFlags: [
      "Painful, swollen, pus-filled, or rapidly spreading boggy scalp lesions indicating severe bacterial or kerion fungal infection",
      "Sudden diffuse hair shedding paired with severe unexplained fatigue, weight loss, swollen lymph nodes, or systemic rash",
      "Scarring hair loss with tight shiny scalp skin, which requires urgent dermatology evaluation to limit irreversible follicle loss",
    ],
    howAssessed:
      "A doctor or dermatologist reviews your medical history, medicines, and family pattern, examines the scalp and hair shafts (often with dermoscopy or a pull test), and may order blood tests including complete blood count, serum ferritin, thyroid function (TSH), and vitamin levels.",
    treatmentAndCareOptions:
      "Management depends on the specific type and underlying cause identified during clinical assessment. Standard medical options may include correcting iron or thyroid deficiencies, treating scalp infections, or evidence-based dermatological therapies such as topical minoxidil or anti-androgen therapy prescribed by a dermatologist.",
    references: [
      { title: "Hair loss", source: "NHS", url: "https://www.nhs.uk/conditions/hair-loss/" },
      { title: "Hair Loss", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/hairloss.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "alopecia-areata": {
    whatIs:
      "Alopecia areata is an autoimmune condition in which the body's immune system mistakenly targets active hair follicles, causing hair to fall out in smooth, round patches. Although most common on the scalp, it can also affect eyebrows, eyelashes, beard areas, or body hair without scarring the underlying skin.",
    causesSummary:
      "The exact trigger that initiates the immune attack is not fully known, though genetics and environmental factors are thought to combine.",
    causesAndRiskFactors: [
      "Autoimmune inflammation around the hair bulb",
      "Family history of alopecia areata (seen in roughly 1 in 5 affected individuals)",
      "Personal or family history of other autoimmune conditions such as thyroid disease, vitiligo, or atopic eczema",
      "Significant viral illness or acute physiological stress acting as a potential precipitant",
    ],
    signsAndSymptoms: [
      "Smooth, round or oval coin-sized bald patches appearing fairly suddenly",
      "Short broken 'exclamation mark' hairs along the margin of active patches",
      "Mild tingling, itching, or tenderness just before hair sheds",
      "Shallow pitting or ridging on fingernails in some patients",
    ],
    urgentCareRedFlags: [
      "Skin redness, warmth, pus, or crusts inside a bald patch suggesting secondary bacterial infection or fungal kerion",
      "Rapid hair loss across the entire scalp or body paired with fever, unexplained weight loss, joint swelling, or profound fatigue requiring specialist autoimmune screening",
    ],
    howAssessed:
      "Diagnosis is usually clinical, based on inspecting the smooth non-scarred patches and examining hair borders via trichoscopy (dermoscopy). Blood tests may check thyroid antibodies or iron stores, and a scalp biopsy is occasionally done to exclude scarring conditions.",
    treatmentAndCareOptions:
      "Because alopecia areata varies greatly—and some limited patches regrow spontaneously—treatment depends on age, patch extent, and duration. Dermatologists may offer corticosteroid injections or creams, topical immunotherapy, or systemic immune-modulating therapies for extensive disease.",
    references: [
      { title: "Alopecia Areata", source: "NIAMS (NIH)", url: "https://www.niams.nih.gov/health-topics/alopecia-areata" },
      { title: "Hair loss", source: "NHS", url: "https://www.nhs.uk/conditions/hair-loss/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "dandruff-scalp-concerns": {
    whatIs:
      "Dandruff and scalp seborrhoeic concerns involve accelerated shedding of dead skin cells from the scalp, appearing as dry white flakes or oily yellowish scales. While dandruff itself is non-contagious and mild, more pronounced inflammation (seborrhoeic dermatitis) can cause redness, itching, and discomfort.",
    causesSummary:
      "The exact cause is not completely understood, though yeast sensitivity, oil production, and skin barrier factors interact.",
    causesAndRiskFactors: [
      "Overgrowth or heightened skin sensitivity to normal skin yeast (Malassezia)",
      "Increased scalp sebum (oil) activity",
      "Cold dry weather, humidity shifts, or irritation from harsh hair-care chemicals",
      "Underlying seborrhoeic dermatitis, scalp psoriasis, or eczema",
    ],
    signsAndSymptoms: [
      "Loose white or yellowish flakes on the scalp, hair shafts, and shoulders",
      "Scalp itching, tightness, or mild greasy patches",
      "Red, slightly tender skin along the hairline, behind ears, or eyebrows",
    ],
    urgentCareRedFlags: [
      "Spreading facial redness, swelling near the eyes, honey-coloured oozing crusts, or pus",
      "Fever, painful swollen neck lymph nodes, or severe burning skin infection requiring prompt antibiotic or dermatological care",
      "Thick, raised, bleeding plaques or persistent scaly spots that do not respond to routine care (to exclude scalp psoriasis or skin cancer warning signs)",
    ],
    howAssessed:
      "A clinician evaluates flake texture, scalp redness, and distribution across eyebrows, ear folds, or skin creases to differentiate simple dandruff from scalp psoriasis, tinea capitis (ringworm), or contact dermatitis.",
    treatmentAndCareOptions:
      "Care depends on severity and whether inflammation is present. Medicated anti-dandruff shampoos containing ketoconazole, selenium sulfide, zinc pyrithione, or salicylic acid are standard medical options, while severe flares may require short-term dermatologist-prescribed anti-inflammatory lotions.",
    references: [
      { title: "Dandruff", source: "NHS", url: "https://www.nhs.uk/conditions/dandruff/" },
      { title: "Skin Conditions", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/skinconditions.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  acne: {
    whatIs:
      "Acne (acne vulgaris) is a common skin condition that happens when hair follicles become clogged with excess oil (sebum) and dead skin cells. It causes whiteheads, blackheads, inflamed papules, pustules, or deeper nodules on the face, chest, shoulders, and upper back.",
    causesSummary:
      "Acne is driven by hormones, oil glands, bacteria, and follicular keratin; individual severity depends on genetics and trigger exposure.",
    causesAndRiskFactors: [
      "Androgen hormone fluctuations during puberty, menstruation, or PCOS",
      "Excess sebum output and proliferation of Cutibacterium acnes within blocked pores",
      "Genetic predisposition if parents had moderate or severe acne",
      "Comedogenic cosmetics, friction from helmets/masks, or certain medications (such as corticosteroids)",
    ],
    signsAndSymptoms: [
      "Open comedones (blackheads) and closed comedones (whiteheads)",
      "Red tender bumps (papules) and pus-filled pimples (pustules)",
      "Deep painful nodules or cysts that can leave dark marks or depressed scars",
    ],
    urgentCareRedFlags: [
      "Rapidly spreading facial redness, intense heat, fever, or eyelid/orbital swelling indicating severe cellulitis or soft-tissue infection",
      "Sudden severe ulcerating acne with high fever and joint aches (acne fulminans requires urgent specialist care)",
      "Severe psychological distress, social withdrawal, or any thoughts of self-harm",
    ],
    howAssessed:
      "A GP or dermatologist inspects lesion types, severity, scarring risk, and distribution. In women with irregular periods, excess facial hair, or adult-onset jawline acne, blood hormone tests and pelvic ultrasound may be arranged to screen for PCOS.",
    treatmentAndCareOptions:
      "Treatment depends on whether lesions are comedonal, inflammatory, hormonal, or scarring. Standard evidence-based care ranges from topical retinoids and benzoyl peroxide to prescribed oral antibiotics, hormonal therapies, or specialist-monitored isotretinoin for severe nodulocystic acne.",
    references: [
      { title: "Acne", source: "NHS", url: "https://www.nhs.uk/conditions/acne/" },
      { title: "Acne", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/acne.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  eczema: {
    whatIs:
      "Eczema (most commonly atopic dermatitis) is a chronic inflammatory skin condition that weakens the skin's protective moisture barrier, leaving skin dry, red, intensely itchy, and prone to cracking. It frequently begins in childhood but can start or persist into adulthood.",
    causesSummary:
      "The exact cause is not fully understood; it results from an interplay of inherited skin-barrier vulnerability, immune over-reactivity, and environmental triggers.",
    causesAndRiskFactors: [
      "Genetic variations affecting skin-barrier proteins (such as filaggrin)",
      "Personal or family history of asthma, hay fever, or atopic allergies",
      "External irritants including harsh soaps, detergents, wool, dust mites, sweat, and dry winter air",
      "Emotional stress or secondary skin bacterial colonization flaring inflammation",
    ],
    signsAndSymptoms: [
      "Dry, rough, flaky, or cracked patches of skin that itch intensely, especially at night",
      "Red, purple, or darkened inflamed skin in elbow creases, behind knees, neck, wrists, or hands",
      "Weeping fluid, crusting, or thickened leathery skin from repeated scratching",
    ],
    urgentCareRedFlags: [
      "Clusters of painful blisters with fever and rapidly worsening sores (eczema herpeticum is a medical emergency)",
      "Yellowish honey-coloured crusts, oozing pus, spreading warmth, red streaks, or chills indicating severe secondary bacterial infection",
      "Widespread redness covering most of the body causing shivering or fluid loss",
    ],
    howAssessed:
      "Diagnosis is generally clinical based on skin appearance, itch patterns, and personal or family atopic history. Patch testing or allergy evaluation may be advised by a dermatologist if allergic contact dermatitis is suspected.",
    treatmentAndCareOptions:
      "Management varies with flare intensity and affected area. Daily fragrance-free emollients restore moisture barrier function, while medically prescribed topical corticosteroids, calcineurin inhibitors, targeted antihistamines, or specialist therapies control active inflammation and infection.",
    references: [
      { title: "Atopic eczema", source: "NHS", url: "https://www.nhs.uk/conditions/atopic-eczema/" },
      { title: "Eczema", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/eczema.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  psoriasis: {
    whatIs:
      "Psoriasis is a chronic immune-mediated inflammatory condition in which skin cells multiply far faster than normal, building up into raised, thickened plaques covered with silvery-white scales. It most often appears on elbows, knees, scalp, and the lower back, and can also involve joints or nails.",
    causesSummary:
      "The exact cause is unknown, though T-cell immune dysregulation, inherited genetic susceptibility, and trigger exposures drive flares.",
    causesAndRiskFactors: [
      "Immune-system signalling causing accelerated skin-cell turnover",
      "Family history of psoriasis",
      "Infections (such as streptococcal throat infection), skin injury (Koebner effect), or certain medicines",
      "Smoking, obesity, alcohol use, and high psychological stress worsening flares",
    ],
    signsAndSymptoms: [
      "Well-defined raised pink, red, or darker hyperpigmented plaques with silvery scales",
      "Itching, soreness, or painful fissures over joints",
      "Nail pitting, discoloration, or separation from the nail bed",
      "Joint swelling or morning stiffness in individuals developing psoriatic arthritis",
    ],
    urgentCareRedFlags: [
      "Widespread fiery redness peeling across most of the body (erythrodermic psoriasis) with chills or dehydration — seek emergency hospital care",
      "Sudden eruption of sterile pus-filled blisters with high fever and malaise (generalized pustular psoriasis)",
      "Sudden severe hot joint swelling or chest pain requiring urgent assessment",
    ],
    howAssessed:
      "A dermatologist typically diagnoses psoriasis clinically by examining plaque distribution and nails, and screens for joint involvement (psoriatic arthritis). A small skin biopsy is rarely needed unless diagnosis is uncertain.",
    treatmentAndCareOptions:
      "Care depends on body surface area covered, joint involvement, and symptom severity. Standard medical treatments include prescription topical vitamin D analogues and corticosteroids, phototherapy (UVB), oral systemic medications, or targeted biologic therapies supervised by a dermatologist or rheumatologist.",
    references: [
      { title: "Psoriasis", source: "NHS", url: "https://www.nhs.uk/conditions/psoriasis/" },
      { title: "Psoriasis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/psoriasis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "skin-allergy": {
    whatIs:
      "Skin allergies occur when the immune system reacts defensively to substances, temperature changes, infections, or internal histamine release, producing raised itchy hives (urticaria) or eczematous contact rashes. Acute reactions fade within hours to days, whereas chronic hives persist beyond six weeks.",
    causesSummary:
      "While contact allergies have clear external triggers, the exact cause of chronic spontaneous urticaria is often unidentified.",
    causesAndRiskFactors: [
      "Direct contact allergens (nickel, fragrances, dyes, preservatives, latex)",
      "Food, medication, or insect-sting histamine triggers",
      "Physical stimuli such as cold air, heat, pressure, sweat, or sunlight",
      "Viral infections, stress, or autoimmune urticaria reactivity",
    ],
    signsAndSymptoms: [
      "Raised, red, or skin-toned welts (wheals) that itch intensely and change shape or location",
      "Localized redness, tiny blisters, or burning after touching an irritant",
      "Deeper swelling around eyelids or lips (angioedema)",
    ],
    urgentCareRedFlags: [
      "Swelling of the tongue, lips, or throat, wheezing, hoarse voice, difficulty breathing, or dizziness — signs of anaphylaxis; seek emergency medical care immediately",
      "Widespread skin blistering, peeling, mouth sores, and high fever after starting a medicine (possible Stevens-Johnson syndrome emergency)",
      "Spreading hot, painful skin swelling with fever indicating serious skin infection",
    ],
    howAssessed:
      "A clinician reviews exposure timing, new medicines, foods, and symptom duration. Dermatologists may perform patch testing for suspected contact allergens or baseline blood screening for chronic urticaria.",
    treatmentAndCareOptions:
      "Treatment depends on trigger identification and reaction severity. Trigger avoidance, cool compresses, non-sedating oral antihistamines, or prescribed topical steroids manage most cases, whereas severe allergic swelling requires emergency epinephrine and hospital observation.",
    references: [
      { title: "Hives (urticaria)", source: "NHS", url: "https://www.nhs.uk/conditions/hives/" },
      { title: "Allergy", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/allergy.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "lichen-planus": {
    whatIs:
      "Lichen planus is a non-contagious inflammatory condition affecting the skin, inside of the mouth, nails, or scalp. On the skin it forms flat-topped, shiny, purplish itchy bumps, while in the mouth it often appears as delicate lacy white streaks or tender sore patches.",
    causesSummary:
      "The exact cause is not known; it appears to involve an abnormal cell-mediated immune response to skin or mucosal tissues.",
    causesAndRiskFactors: [
      "Immune-system inflammation targeting skin and mucous membranes",
      "Rarely triggered by certain medications (such as specific blood pressure, arthritis, or antimalarial drugs)",
      "Contact sensitivity to dental filling metals in localized oral cases",
      "Association in some populations with hepatitis C infection",
    ],
    signsAndSymptoms: [
      "Intensely itchy, flat-topped purplish papules commonly on inner wrists, ankles, or lower back",
      "Fine white lacy lines on the inner cheeks or gums, or painful mouth soreness with spicy foods",
      "Nail thinning, longitudinal ridges, or patchy scalp scarring",
    ],
    urgentCareRedFlags: [
      "Non-healing, firm, raised, or bleeding oral ulcers or white/red mouth patches lasting over 2 weeks — urgent dental/ENT assessment is essential to exclude oral cancer",
      "Painful widespread mouth erosions preventing swallowing of water or food",
      "Rapidly scarring scalp hair loss or pus-filled secondary skin infection",
    ],
    howAssessed:
      "Diagnosis is usually clinical by examining typical purplish skin bumps or oral patterns. Dermatologists or dentists may take a small biopsy to confirm diagnosis and order hepatitis C or allergy checks when indicated.",
    treatmentAndCareOptions:
      "Because mild skin cases often settle within months to two years while oral forms persist longer, care focuses on comfort and monitoring. Standard treatment includes prescription corticosteroid creams, oral rinses, light therapy, or specialist-monitored oral medications alongside regular oral cancer surveillance.",
    references: [
      { title: "Lichen planus", source: "NHS", url: "https://www.nhs.uk/conditions/lichen-planus/" },
      { title: "Skin Conditions", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/skinconditions.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  vitiligo: {
    whatIs:
      "Vitiligo is a long-term skin condition in which patches of skin lose their natural pigment (melanin), turning pale pink or milky white. It develops when pigment-producing cells (melanocytes) stop functioning or are destroyed, and is completely non-infectious.",
    causesSummary:
      "The exact cause of non-segmental vitiligo is not fully understood, though autoimmune activity against melanocytes plays the primary role.",
    causesAndRiskFactors: [
      "Autoimmune destruction of pigment cells in non-segmental vitiligo",
      "Inherited genetic susceptibility or family history",
      "Personal or family association with thyroid disorders, type 1 diabetes, or alopecia areata",
      "Localized triggers such as skin cuts, severe sunburn, or chemical irritation (Koebner phenomenon)",
    ],
    signsAndSymptoms: [
      "Smooth, sharply bordered milky-white patches on the hands, face, around eyes/mouth, or skin folds",
      "Premature whitening of hair strands, eyebrows, or eyelashes in affected areas",
      "Heightened sunburn sensitivity over depigmented patches",
    ],
    urgentCareRedFlags: [
      "Severe sunburn with extensive blistering, fever, or chills over pale patches",
      "New, bleeding, raised, crusted, or rapidly changing lesions on sun-exposed skin requiring urgent cancer screening",
      "Associated severe fatigue, unintended weight shifts, or neck swelling needing thyroid testing",
    ],
    howAssessed:
      "A doctor or dermatologist examines the skin under natural lighting and often a Wood's UV lamp. Blood tests are commonly ordered to check thyroid function, blood counts, and vitamin B12.",
    treatmentAndCareOptions:
      "Treatment depends on patch location, activity, and patient preferences, as full repigmentation is not always achievable. Standard options include daily broad-spectrum sunscreen, prescription topical corticosteroids or calcineurin inhibitors, targeted phototherapy (narrowband UVB), and dermatologist guidance.",
    references: [
      { title: "Vitiligo", source: "NHS", url: "https://www.nhs.uk/conditions/vitiligo/" },
      { title: "Vitiligo", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/vitiligo.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "hyperpigmentation-melasma": {
    whatIs:
      "Hyperpigmentation is a broad term for darker patches of skin caused by excess melanin production, while melasma specifically describes symmetrical brown or greyish-brown facial patches. Although harmless physically, melasma is often chronic and recurs easily with sunlight or hormonal changes.",
    causesSummary:
      "Melanin overproduction stems from ultraviolet/visible light exposure, hormones, or prior skin inflammation; exact individual susceptibility varies.",
    causesAndRiskFactors: [
      "Ultraviolet (UV) and visible light exposure stimulating facial melanocytes",
      "Hormonal shifts during pregnancy (chloasma) or with hormonal contraceptives",
      "Post-inflammatory darkening following acne, eczema, burns, or harsh chemical peels",
      "Genetic skin-type susceptibility and certain photosensitising drugs",
    ],
    signsAndSymptoms: [
      "Even, symmetrical brownish patches across cheeks, forehead, upper lip, nose bridge, or chin",
      "Localized dark marks left behind after healed pimples or rashes",
      "Darkening during sunny summer months or heat exposure",
    ],
    urgentCareRedFlags: [
      "Any dark spot or mole showing Asymmetry, irregular Borders, multiple Colors, Diameter over 6 mm, or rapid Evolution (ABCDE melanoma warning signs) — urgent dermatology check required",
      "Dark, velvety skin thickening in neck or armpit folds with sudden weight changes or thirst (medical evaluation for insulin resistance or rare malignancy)",
      "Spreading severe irritation, blistering, or skin thinning from unregulated steroid/bleaching creams",
    ],
    howAssessed:
      "A dermatologist performs a focused skin examination (often using dermoscopy or a Wood's light to judge pigment depth) and reviews sun habits, hormone history, thyroid health, and prior topical creams.",
    treatmentAndCareOptions:
      "Treatment depends on pigment depth (epidermal vs. dermal) and underlying triggers. Strict daily broad-spectrum sunscreen (including tinted iron-oxide protection), gentle skincare, and dermatologist-guided topical agents like azelaic acid or regulated depigmenting regimens help prevent rebound darkening.",
    references: [
      { title: "Skin Pigmentation Disorders", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/skinpigmentationdisorders.html" },
      { title: "Skin Conditions", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/skinconditions.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "sun-allergy": {
    whatIs:
      "Sun allergy—most commonly polymorphous light eruption (PMLE)—is an itchy rash triggered when sensitized skin reacts abnormally to ultraviolet (UV) sunlight. It usually appears hours to a couple of days after initial spring or summer sun exposure on previously covered areas.",
    causesSummary:
      "The exact immune mechanism behind PMLE is not completely clear, though UV-induced skin immune sensitivity and photo-reactive substances contribute.",
    causesAndRiskFactors: [
      "Sudden intense UV light exposure after winter months or indoors",
      "Higher prevalence in younger women and individuals sensitive to UVA/UVB wavelengths",
      "Photosensitising oral medicines (such as certain antibiotics, thiazide diuretics, or retinoids)",
      "Contact reactions with certain perfumes, botanical oils, or chemical sunscreens under sunlight",
    ],
    signsAndSymptoms: [
      "Clusters of small red bumps, raised itchy patches, or tiny blisters on the forearms, V of neck, chest, or legs",
      "Prickling or burning discomfort starting hours after outdoor sun exposure",
      "Gradual fading within 7 to 14 days if protected from further sunlight",
    ],
    urgentCareRedFlags: [
      "Extensive painful skin blistering, high fever, chills, nausea, or faintness after sun exposure",
      "Facial butterfly rash across cheeks and nose paired with joint pain, mouth ulcers, or high fever (urgent medical screening for lupus erythematosus)",
      "Pus, honey-crusted oozing, or spreading red warmth suggesting skin infection",
    ],
    howAssessed:
      "A clinician reviews timing relative to sun exposure and checks current medications. Dermatologists may occasionally perform phototesting or order blood autoantibody screening (such as ANA) to rule out photosensitive autoimmune conditions.",
    treatmentAndCareOptions:
      "Care depends on flare severity and frequency. Preventive high-SPF broad-spectrum sunscreen, protective clothing, cool soothing compresses, antihistamines, or dermatologist-prescribed topical corticosteroids and desensitising light therapy are standard medical approaches.",
    references: [
      { title: "Polymorphic light eruption", source: "NHS", url: "https://www.nhs.uk/conditions/polymorphic-light-eruption/" },
      { title: "Allergy", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/allergy.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  pcos: {
    whatIs:
      "Polycystic Ovary Syndrome (PCOS) is a common hormonal condition affecting women of reproductive age, characterized by irregular ovulation, elevated androgen activity, and often numerous small fluid-filled follicles visible along the ovarian rim on ultrasound. It affects reproductive rhythm as well as metabolic health.",
    causesSummary:
      "The exact cause of PCOS is not known, though genetics, insulin resistance, and low-grade hormonal dysregulation closely interact.",
    causesAndRiskFactors: [
      "Insulin resistance raising circulating insulin and stimulating ovarian androgen output",
      "Hereditary predisposition (common among mothers and sisters)",
      "Altered luteinising hormone (LH) to follicle-stimulating hormone (FSH) signalling",
      "Weight gain exacerbating hormonal and metabolic symptoms (though lean PCOS also occurs)",
    ],
    signsAndSymptoms: [
      "Infrequent, delayed, unpredictable, or absent menstrual periods",
      "Excess facial or body hair growth (hirsutism), persistent adult acne, or scalp thinning",
      "Difficulty conceiving due to irregular ovulation",
      "Weight gain, fatigue, or velvety dark skin patches around the neck or underarms",
    ],
    urgentCareRedFlags: [
      "Sudden, severe one-sided lower abdominal pain with nausea or vomiting (possible ovarian cyst rupture or ovarian torsion — seek emergency hospital care)",
      "Extremely heavy menstrual bleeding soaking through pads every hour for over 2 hours, or dizziness and fainting",
      "Positive pregnancy test combined with sharp one-sided pelvic pain or spotting (rule out ectopic pregnancy immediately)",
    ],
    howAssessed:
      "Diagnosis follows recognised criteria (such as Rotterdam criteria, excluding mimics like thyroid disease or high prolactin) through menstrual history, physical exam, blood hormone and glucose/HbA1c testing, and a pelvic ultrasound performed by a doctor or gynaecologist.",
    treatmentAndCareOptions:
      "Management depends on your goals—whether cycle protection, symptom relief, metabolic health, or pregnancy. Evidence-based care includes balanced nutrition and regular physical activity, targeted insulin-sensitising or cycle-regulating medicines, and fertility specialist care when trying to conceive.",
    references: [
      { title: "Polycystic ovary syndrome (PCOS)", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome" },
      { title: "Polycystic ovary syndrome (PCOS)", source: "NHS", url: "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "irregular-periods": {
    whatIs:
      "Irregular periods occur when menstrual cycle length, duration, or flow volume becomes consistently unpredictable—outside typical adult cycle ranges of roughly 21 to 35 days. Occasional cycle variation is normal around puberty or perimenopause, but persistent irregularity merits medical assessment.",
    causesSummary:
      "Causes range from temporary lifestyle shifts and pregnancy to hormonal conditions; sometimes no structural abnormality is found.",
    causesAndRiskFactors: [
      "Pregnancy, breastfeeding, adolescence, or approaching menopause (perimenopause)",
      "Polycystic ovary syndrome (PCOS), thyroid disorders, or elevated prolactin",
      "Marked psychological stress, rapid weight loss, excessive endurance exercise, or eating disorders",
      "Uterine polyps, fibroids, pelvic infection, or hormonal contraceptive changes",
    ],
    signsAndSymptoms: [
      "Cycles shorter than 21 days, longer than 35 days, or skipped months",
      "Markedly lighter spotting or unusually heavy, prolonged bleeding with clots",
      "Bleeding between periods or after intercourse",
      "Varying premenstrual cramps, breast tenderness, or mood shifts",
    ],
    urgentCareRedFlags: [
      "Any vaginal bleeding after menopause (12+ months without periods) or persistent intermenstrual bleeding — prompt gynaecology assessment is vital to exclude womb or cervical cancer",
      "Pregnancy test positive with severe pelvic pain, shoulder tip pain, or dizziness (emergency ectopic pregnancy warning)",
      "Flooding menstrual bleeding causing pallor, shortness of breath, palpitations, or fainting",
    ],
    howAssessed:
      "A doctor takes a cycle and medication history, rules out pregnancy first, performs pelvic examination if indicated, and arranges blood tests (thyroid panel, prolactin, FSH/LH, blood count) and pelvic ultrasound.",
    treatmentAndCareOptions:
      "Treatment depends entirely on the diagnosed cause—from reassuring observation during normal life transitions to treating thyroid imbalance, iron deficiency, or polycystic ovaries with appropriate medical or gynaecological care.",
    references: [
      { title: "Irregular periods", source: "NHS", url: "https://www.nhs.uk/conditions/irregular-periods/" },
      { title: "Menstruation", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/menstruation.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "uterine-fibroids": {
    whatIs:
      "Uterine fibroids (leiomyomas) are non-cancerous smooth-muscle growths that develop inside or along the wall of the uterus. Many small fibroids cause no symptoms and are discovered incidentally, whereas larger or cavity-distorting fibroids can trigger heavy periods and pelvic pressure.",
    causesSummary:
      "The exact cause is not known, though reproductive hormones (oestrogen and progesterone) and genetic factors influence growth.",
    causesAndRiskFactors: [
      "Hormonal responsiveness to oestrogen and progesterone during reproductive years",
      "Family history of uterine fibroids",
      "Increasing age through the 30s and 40s up to menopause",
      "Earlier onset of menstruation and higher body weight",
    ],
    signsAndSymptoms: [
      "Heavy, prolonged menstrual periods with clots (risking iron-deficiency anaemia)",
      "Dull lower abdominal fullness, bloating, or pelvic aching",
      "Frequent urination, urinary urgency, or constipation from pressure on nearby organs",
      "Difficulty conceiving or pregnancy complications depending on fibroid location",
    ],
    urgentCareRedFlags: [
      "Sudden, severe pelvic pain with fever and vomiting (possible fibroid degeneration or torsion)",
      "Soaking through sanitary protection hourly, dizziness, chest tightness, or fainting from acute blood loss",
      "Rapidly growing uterine mass after menopause or post-menopausal bleeding (urgent gynaecological assessment required to rule out uterine cancer/sarcoma)",
    ],
    howAssessed:
      "A gynaecologist evaluates pelvic symptoms, performs an abdominal or pelvic examination, confirms fibroid size, number, and position via pelvic ultrasound (or pelvic MRI when detailed mapping is needed), and checks haemoglobin/ferritin levels.",
    treatmentAndCareOptions:
      "Small symptom-free fibroids often need only periodic monitoring. Symptomatic treatment depends on fibroid size, anaemia, and fertility plans, and may involve iron therapy, non-hormonal or hormonal medications to curb bleeding, uterine artery embolisation, or surgical removal (myomectomy/hysterectomy) by a specialist.",
    references: [
      { title: "Fibroids", source: "NHS", url: "https://www.nhs.uk/conditions/fibroids/" },
      { title: "Uterine Fibroids", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/uterinefibroids.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "endometriosis-support": {
    whatIs:
      "Endometriosis is a chronic inflammatory gynaecological condition where tissue similar to the lining of the uterus grows outside the uterine cavity—most commonly on the ovaries, fallopian tubes, or pelvic lining. It responds to monthly hormones, causing cyclical inflammation, scarring, and persistent pelvic pain.",
    causesSummary:
      "The exact cause of endometriosis is not fully understood, and several biological mechanisms—immune, hormonal, and genetic—likely interact.",
    causesAndRiskFactors: [
      "Genetic susceptibility (higher risk if a mother or sister is affected)",
      "Altered pelvic immune clearance and local inflammatory oestrogen signalling",
      "Retrograde menstrual flow carrying endometrial-like cells into the pelvis",
      "Early age at first period or short, heavy menstrual cycles",
    ],
    signsAndSymptoms: [
      "Severe lower abdominal or lower back menstrual pain often interfering with daily activities",
      "Deep pelvic pain during or after intercourse",
      "Painful bowel movements or urination particularly around periods",
      "Chronic fatigue, bloating, and difficulty conceiving",
    ],
    urgentCareRedFlags: [
      "Sudden, agonizing abdominal or pelvic pain with fever, vomiting, or fainting (possible ruptured endometrioma cyst or ovarian torsion — seek immediate emergency care)",
      "Severe inability to pass gas or stool with persistent vomiting",
      "Positive pregnancy test with unilateral sharp pain or vaginal bleeding",
    ],
    howAssessed:
      "Evaluation begins with a detailed gynaecological pain and fertility history, pelvic examination, and specialized pelvic ultrasound or MRI to look for ovarian endometriomas or deep nodules. Definitive diagnosis may require diagnostic laparoscopy by a gynaecological surgeon.",
    treatmentAndCareOptions:
      "Treatment is tailored to pain severity, organ involvement, and pregnancy plans. Conventional medical options include targeted pain relief, hormonal suppression under gynaecological care, specialist pelvic physiotherapy, excision laparoscopy, or assisted fertility support when indicated.",
    references: [
      { title: "Endometriosis", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/endometriosis" },
      { title: "Endometriosis", source: "NHS", url: "https://www.nhs.uk/conditions/endometriosis/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "female-infertility-support": {
    whatIs:
      "Infertility is medically defined as being unable to conceive after 12 months or more of regular, unprotected intercourse (or 6 months if the woman is aged 35 or older). It reflects an underlying medical, ovulatory, tubal, uterine, or male-factor barrier that benefits from prompt joint investigation.",
    causesSummary:
      "Both female and male factors contribute roughly equally, and in a proportion of couples no clear medical cause is found even after full testing.",
    causesAndRiskFactors: [
      "Ovulatory disorders such as PCOS, thyroid disease, high prolactin, or diminished ovarian reserve",
      "Blocked or scarred fallopian tubes from prior pelvic infections or endometriosis",
      "Uterine fibroids, polyps, congenital septum, or intrauterine adhesions",
      "Advancing maternal age, smoking, marked underweight or obesity, and coexisting male semen factor",
    ],
    signsAndSymptoms: [
      "Absence of pregnancy after 12 months of regular unprotected intercourse (or 6 months over age 35)",
      "Irregular, absent, or severely painful periods",
      "Signs of hormonal shift such as excess facial hair or milky nipple discharge",
    ],
    urgentCareRedFlags: [
      "Positive pregnancy test with sharp one-sided pelvic pain, dizziness, or vaginal spotting — go to an emergency department immediately to rule out ectopic pregnancy",
      "Acute fever, foul vaginal discharge, and severe lower abdominal pain (urgent antibiotic care for pelvic infection to protect tubal health)",
      "Heavy pregnancy bleeding or passing tissue",
    ],
    howAssessed:
      "Both partners require systematic fertility assessment by a clinician or reproductive specialist: ovulation tracking and mid-luteal progesterone, hormone panels (FSH, LH, TSH, prolactin, AMH), pelvic ultrasound, hysterosalpingography (HSG) for tubal patency, and a semen analysis for the male partner.",
    treatmentAndCareOptions:
      "Care depends on the diagnosed barrier and maternal age. Standard medical options range from ovulation induction, correcting thyroid/prolactin levels, and laparoscopic/hysteroscopic repair to intrauterine insemination (IUI) or IVF guided by a fertility specialist.",
    references: [
      { title: "Infertility", source: "WHO", url: "https://www.who.int/news-room/fact-sheets/detail/infertility" },
      { title: "Infertility", source: "NHS", url: "https://www.nhs.uk/conditions/infertility/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "thyroid-fertility-support": {
    whatIs:
      "Thyroid hormones regulate metabolism, energy, and the delicate signalling between the brain and ovaries needed for predictable ovulation and early pregnancy support. Even mild underactive thyroid function (subclinical hypothyroidism) or thyroid autoimmunity can disrupt menstrual regularity and fertility.",
    causesSummary:
      "Most adult cases arise from autoimmune thyroid inflammation (Hashimoto's thyroiditis), iodine imbalance, or prior thyroid treatment.",
    causesAndRiskFactors: [
      "Autoimmune Hashimoto's thyroiditis (elevated anti-TPO antibodies)",
      "Personal or family history of thyroid disease or autoimmune conditions",
      "Previous thyroid surgery, radioactive iodine, or iodine deficiency",
      "Postpartum thyroid inflammation",
    ],
    signsAndSymptoms: [
      "Persistent fatigue, cold sensitivity, and sluggish concentration",
      "Irregular, heavy, or delayed menstrual cycles",
      "Unexplained weight gain, dry skin, constipation, or hair thinning",
    ],
    urgentCareRedFlags: [
      "Positive pregnancy test requiring urgent medical review of thyroid dosage — uncontrolled thyroid disease increases miscarriage and pregnancy risks",
      "Rapidly enlarging hard neck lump, persistent hoarse voice, or difficulty swallowing/breathing (urgent thyroid ultrasound/biopsy needed)",
      "Extreme drowsiness, confusion, very slow heart rate, or chest pain",
    ],
    howAssessed:
      "Assessment requires blood tests measuring TSH, free T4 (and free T3 where indicated), plus thyroid peroxidase (TPO) antibodies, alongside a neck physical exam and thyroid ultrasound if enlargement or nodules are felt.",
    treatmentAndCareOptions:
      "Treatment depends on TSH degree, pregnancy intent, and symptoms. Standard evidence-based care—especially when trying to conceive or during pregnancy—relies on accurately titrated thyroid hormone replacement (levothyroxine) managed by an endocrinologist or obstetrician.",
    references: [
      { title: "Underactive thyroid (hypothyroidism)", source: "NHS", url: "https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/" },
      { title: "Hypothyroidism", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/hypothyroidism.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "unexplained-infertility-support": {
    whatIs:
      "Unexplained infertility is diagnosed when standard fertility investigations—confirming regular ovulation, open fallopian tubes, normal uterine anatomy, and normal semen parameters—reveal no identifiable barrier, yet conception has not occurred after at least 12 months.",
    causesSummary:
      "By definition, the exact cause is not detectable with routine clinical tests and may involve subtle egg, sperm, fertilisation, or implantation factors.",
    causesAndRiskFactors: [
      "Subtle age-related egg quality changes",
      "Mild, unrecognised endometriosis or subclinical immune/implantation variation",
      "Microscopic sperm-egg fertilisation barriers not seen on standard semen counts",
      "High chronic distress, sleep disruption, or lifestyle factors affecting general vitality",
    ],
    signsAndSymptoms: [
      "Inability to conceive after 12 months despite regular cycles and normal initial workup",
      "Significant emotional strain, anxiety, or relationship fatigue around monthly cycles",
    ],
    urgentCareRedFlags: [
      "Positive pregnancy test paired with sharp one-sided lower belly pain, faintness, or vaginal bleeding (emergency ectopic pregnancy rule-out)",
      "Development of severe new pelvic pain, fever, or unexpected bleeding",
      "Severe depression or thoughts of self-harm stemming from fertility distress — seek urgent mental health support",
    ],
    howAssessed:
      "Unexplained infertility is a diagnosis of exclusion made only after a reproductive doctor completes ovulation confirmation, HSG tubal patency check, pelvic imaging, and standard semen analysis.",
    treatmentAndCareOptions:
      "Management depends on maternal age and how long the couple has been trying. Specialist fertility clinics commonly guide expectant timed conception, lifestyle optimisation, ovulation enhancement with intrauterine insemination (IUI), or in vitro fertilisation (IVF).",
    references: [
      { title: "Infertility", source: "WHO", url: "https://www.who.int/health-topics/infertility" },
      { title: "Infertility", source: "NHS", url: "https://www.nhs.uk/conditions/infertility/" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "recurrent-miscarriage-support": {
    whatIs:
      "Recurrent miscarriage is generally defined as the loss of two or three consecutive pregnancies before the baby reaches viability (usually under 20–24 weeks). Although deeply distressing, thorough medical investigation identifies treatable contributors in many couples, and many go on to have healthy pregnancies.",
    causesSummary:
      "In roughly half of couples experiencing recurrent loss, routine investigations do not find a single clear medical cause.",
    causesAndRiskFactors: [
      "Chromosomal abnormalities in the embryo or balanced parental chromosomal translocations",
      "Antiphospholipid syndrome (APS) or blood-clotting immune disorders",
      "Uterine shape variations (such as septate uterus), fibroids, or cervical weakness",
      "Uncontrolled thyroid disease, poorly controlled diabetes, advancing parental age, or smoking",
    ],
    signsAndSymptoms: [
      "Vaginal spotting, bright red bleeding, or passing clots during pregnancy",
      "Strong cramping lower abdominal pain or lower backache in pregnancy",
      "Sudden disappearance of early pregnancy symptoms or abnormal ultrasound findings",
    ],
    urgentCareRedFlags: [
      "Any vaginal bleeding, clots, or cramping pain during pregnancy requires urgent maternity or emergency hospital assessment",
      "Severe unilateral pain, shoulder tip pain, dizziness, or fainting (life-threatening ectopic pregnancy emergency)",
      "High fever, shivering, foul-smelling vaginal discharge, or heavy soaking bleeding after pregnancy loss (urgent hospital care for infection/haemorrhage)",
    ],
    howAssessed:
      "A recurrent miscarriage clinic or obstetric specialist conducts targeted investigations: antiphospholipid antibody blood tests, parental karyotyping where indicated, thyroid and HbA1c panels, and 3D pelvic ultrasound or hysteroscopy.",
    treatmentAndCareOptions:
      "Treatment targets any identified factor—such as specialist blood-thinning regimens for confirmed APS, thyroid stabilisation, diabetic control, or hysteroscopic uterine septum correction—combined with early reassuring antenatal scans and dedicated emotional support.",
    references: [
      { title: "Miscarriage", source: "NHS", url: "https://www.nhs.uk/conditions/miscarriage/" },
      { title: "Miscarriage", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/miscarriage.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "warts": {
    whatIs:
      "Warts (verrucae) are benign, localised skin growths caused by infection of the top skin layer with human papillomavirus (HPV). They commonly appear on the hands, fingers, knees, and soles of the feet as rough, flesh-coloured, or grainy bumps.",
    causesSummary:
      "HPV enters through tiny breaks or softened areas in the skin barrier and stimulates excess keratin growth.",
    causesAndRiskFactors: [
      "Direct skin-to-skin contact or shared surfaces such as damp locker-room floors and towels",
      "Micro-cuts, nail biting, or dry cracked skin allowing viral entry",
      "Reduced local cell-mediated immunity or high stress allowing persistent viral survival",
      "Auto-inoculation from scratching or shaving over an existing wart",
    ],
    signsAndSymptoms: [
      "Small, fleshy, grainy, or rough-surfaced bumps on hands, fingers, or feet",
      "Pinpoint black dots inside the lesion representing clotted tiny blood vessels",
      "Inward-growing thickened callus-like patches on the soles causing pain while standing",
      "Clusters of smooth, flat-topped papules on the face or shins",
    ],
    urgentCareRedFlags: [
      "Rapidly bleeding, ulcerated, darkly pigmented, or irregularly changing skin growths",
      "Warts in patients with diabetes, peripheral neuropathy, or poor foot circulation",
      "Genital or perianal lesions requiring specialist STI/dermatological confirmation",
    ],
    howAssessed:
      "A clinician diagnoses warts primarily through visual inspection and dermoscopy, distinguishing plantar warts from corns or calluses and checking for atypical pigmented features that warrant biopsy.",
    treatmentAndCareOptions:
      "Conventional options include salicylic acid preparations, liquid nitrogen cryotherapy, or minor procedural removal. Individualised homeopathic consultations with Dr. Noor ul Qamar aim to support systemic immune clearance alongside proper hygiene.",
    references: [
      { title: "Warts and verrucas", source: "NHS", url: "https://www.nhs.uk/conditions/warts-and-verrucas/" },
      { title: "Warts", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/warts.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "fungal-infection-ringworm": {
    whatIs:
      "Superficial fungal skin infections (dermatophytosis or tinea) occur when dermatophyte fungi grow in the outer keratin layer of the skin, scalp, or nails. On the body, this classically forms ring-shaped, scaly, itchy patches known as ringworm.",
    causesSummary:
      "Fungal spores thrive in warm, moist skin folds and spread easily via direct contact or contaminated textiles.",
    causesAndRiskFactors: [
      "Warm, humid weather, heavy perspiration, and tight non-breathable synthetic clothing",
      "Prior misuse of topical corticosteroid creams creating steroid-modified tinea",
      "Sharing damp towels, footwear, razors, or gym mats",
      "Elevated blood sugar or reduced skin barrier resilience",
    ],
    signsAndSymptoms: [
      "Ring-shaped or annular red/brown patches with raised scaly active borders",
      "Intense itching, burning, or stinging that worsens with heat and sweating",
      "Peeling, cracking, or soggy white skin between the toes",
      "Satellite bumps or spreading plaques when irritated by scratching",
    ],
    urgentCareRedFlags: [
      "Spreading warmth, pus, red streaks, or fever indicating secondary bacterial cellulitis",
      "Deep boggy scalp swelling (kerion) or hair loss in children",
      "Widespread fungal infection in immunocompromised or diabetic individuals",
    ],
    howAssessed:
      "Clinicians evaluate the characteristic border and distribution of the rash, perform KOH skin scraping microscopy or fungal culture when atypical, and screen for diabetes in recurrent cases.",
    treatmentAndCareOptions:
      "Standard medical care uses targeted topical or oral antifungal agents while strictly avoiding steroid creams. Individualised homeopathic consultations with Dr. Noor ul Qamar support skin recovery and address recurrent susceptibility.",
    references: [
      { title: "Ringworm", source: "NHS", url: "https://www.nhs.uk/conditions/ringworm/" },
      { title: "Fungal Infections", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/fungalinfections.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "urticaria-hives": {
    whatIs:
      "Urticaria (hives) is a vascular skin reaction characterised by raised, intensely itchy wheals caused by histamine release from mast cells in the upper dermis. Acute urticaria resolves within six weeks, whereas chronic urticaria persists beyond six weeks.",
    causesSummary:
      "Histamine and inflammatory mediators widen tiny skin blood vessels, causing fluid leakage and transient swelling.",
    causesAndRiskFactors: [
      "Food triggers, viral infections, insect stings, or medication reactions (acute hives)",
      "Physical stimuli such as cold, heat, sunlight, exercise, or firm pressure (dermographism)",
      "Autoimmune thyroid antibodies or spontaneous mast-cell activation in chronic cases",
      "Acute psychological stress exacerbating neuro-immune histamine release",
    ],
    signsAndSymptoms: [
      "Raised pink, red, or pale plaques (wheals) surrounded by flare redness",
      "Intense itching or prickling sensation often worse in the evening",
      "Individual welts fading within 24 hours without scarring while new ones appear elsewhere",
      "Occasional deeper soft-tissue swelling around eyelids or lips (angioedema)",
    ],
    urgentCareRedFlags: [
      "Swelling of the lips, tongue, eyelids, or throat (angioedema) with voice hoarseness",
      "Difficulty breathing, wheezing, dizziness, or drop in blood pressure (anaphylaxis — call emergency services immediately)",
      "Hives lasting over 24 hours in one fixed spot leaving bruising or fever",
    ],
    howAssessed:
      "Assessment relies on wheal duration, trigger history, physical challenge tests when indicated, and targeted blood work (CBC, CRP, TSH) to rule out systemic autoimmune or infectious drivers.",
    treatmentAndCareOptions:
      "First-line medical care uses non-sedating antihistamines, trigger avoidance, and specialist biologic therapy for refractory chronic hives. Individualised homeopathic consultations with Dr. Noor ul Qamar complement trigger management safely.",
    references: [
      { title: "Hives (urticaria)", source: "NHS", url: "https://www.nhs.uk/conditions/hives/" },
      { title: "Hives", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/hives.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "rosacea": {
    whatIs:
      "Rosacea is a chronic inflammatory facial skin condition causing recurrent flushing, persistent central facial redness, visible tiny blood vessels (telangiectasias), and sometimes small inflammatory bumps or ocular irritation.",
    causesSummary:
      "Neurovascular dysregulation, heightened innate immune reactivity, and skin barrier sensitivity combine with environmental triggers.",
    causesAndRiskFactors: [
      "Genetic predisposition and fair or vascular-reactive skin types",
      "UV sun exposure, hot beverages, spicy foods, and extreme weather shifts",
      "Microscopic Demodex mites triggering heightened inflammatory signalling",
      "Past overuse of topical facial steroids causing rebound redness",
    ],
    signsAndSymptoms: [
      "Easy blushing or prolonged redness across the central cheeks and nose",
      "Small red papules or pustules without comedones (blackheads)",
      "Fine spider-like visible blood vessels on cheeks or nasal bridge",
      "Burning, stinging, or dry watery eyes in ocular subtypes",
    ],
    urgentCareRedFlags: [
      "Eye pain, blurred vision, or severe light sensitivity suggesting corneal involvement",
      "Sudden butterfly rash with fever, joint pain, or kidney symptoms requiring lupus exclusion",
      "Rapidly worsening skin swelling or spreading pustular infection",
    ],
    howAssessed:
      "A dermatologist diagnoses rosacea clinically by examining facial distribution, vascular reactivity, and ocular signs while ruling out seborrheic dermatitis, acne vulgaris, or systemic lupus.",
    treatmentAndCareOptions:
      "Medical management includes gentle skincare, broad-spectrum SPF, and prescription topical azelaic acid, metronidazole, or ivermectin. Individualised homeopathic consultations with Dr. Noor ul Qamar support vascular calm and trigger resilience.",
    references: [
      { title: "Rosacea", source: "NHS", url: "https://www.nhs.uk/conditions/rosacea/" },
      { title: "Rosacea", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/rosacea.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "keloids": {
    whatIs:
      "A keloid is an overgrown, firm, smooth scar formed when the skin produces excess collagen during wound healing, extending well beyond the boundaries of the original injury, piercing, burn, or acne lesion.",
    causesSummary:
      "Overactive fibroblast signalling continues depositing dense collagen long after surface skin repair has finished.",
    causesAndRiskFactors: [
      "Genetic predisposition and family history of keloid scarring",
      "Ear piercings, surgical incisions, burns, vaccinations, or deep chest/back acne",
      "High skin tension over the sternum, upper back, shoulders, and jawline",
      "Delayed wound healing or repeated local inflammation",
    ],
    signsAndSymptoms: [
      "Firm, rubbery, shiny raised nodules extending past the original wound edges",
      "Pink, red, or darker hyperpigmented coloration compared to surrounding skin",
      "Persistent itching, tenderness, or burning sensation especially with friction",
      "Gradual enlargement over months before stabilising",
    ],
    urgentCareRedFlags: [
      "Rapidly ulcerating, bleeding, or painful lesion that does not match prior trauma",
      "Signs of active wound infection including pus, spreading redness, or fever",
      "Joint-crossing contracture restricting normal limb or neck movement",
    ],
    howAssessed:
      "Clinicians diagnose keloids visually by observing scar extension beyond the original wound margin, distinguishing them from hypertrophic scars and ruling out rare neoplastic skin growths.",
    treatmentAndCareOptions:
      "Dermatological options include silicone gel sheets, intralesional corticosteroid injections, pressure dressings, or laser therapy. Individualised homeopathic consultations with Dr. Noor ul Qamar focus on symptom comfort and constitutional tendency.",
    references: [
      { title: "Keloid scars", source: "NHS", url: "https://www.nhs.uk/conditions/keloid-scars/" },
      { title: "Keloids", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/000849.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "lipoma": {
    whatIs:
      "A lipoma is a slow-growing, benign, encapsulated cluster of fat cells located just beneath the skin between the dermis and underlying muscle layer. Most lipomas feel soft, rubbery, and easily movable under gentle finger pressure.",
    causesSummary:
      "The exact cause is unclear, though inherited genetic tendencies and minor blunt soft-tissue trauma may play a role.",
    causesAndRiskFactors: [
      "Genetic factors and familial multiple lipomatosis",
      "Most commonly develops in adults aged 40 to 60",
      "Associated inherited syndromes such as Dercum disease or Gardner syndrome in rare cases",
    ],
    signsAndSymptoms: [
      "Soft, doughy, dome-shaped lump under the skin typically 1 to 5 cm wide",
      "Moves slightly beneath the fingers when pressed gently",
      "Usually painless unless pressing on nearby small nerves or joint creases",
      "Stable or very slow growth over months to years",
    ],
    urgentCareRedFlags: [
      "Hard, fixed, rapidly growing lump larger than 5 cm or deep beneath muscle fascia",
      "Persistent throbbing pain, skin ulceration, or unexplained weight loss",
      "Sudden inflammation, redness, or warmth suggesting an infected epidermoid cyst",
    ],
    howAssessed:
      "A doctor performs physical palpation and orders high-resolution soft-tissue ultrasound (or MRI/biopsy if deep, firm, or >5 cm) to rule out liposarcoma or other soft-tissue masses.",
    treatmentAndCareOptions:
      "Harmless asymptomatic lipomas often only require monitoring, while symptomatic or large ones can be surgically excised. Individualised homeopathic consultations with Dr. Noor ul Qamar provide supportive follow-up alongside diagnostic monitoring.",
    references: [
      { title: "Lipoma", source: "NHS", url: "https://www.nhs.uk/conditions/lipoma/" },
      { title: "Lipoma", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/003279.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "molluscum-contagiosum": {
    whatIs:
      "Molluscum contagiosum is a common, mild viral skin infection caused by a poxvirus, producing firm, smooth, pearly dome-shaped papules with a characteristic central dimple (umbilication). It occurs most frequently in children.",
    causesSummary:
      "The virus spreads via direct skin contact, scratching, or damp towels and swimming pool surfaces.",
    causesAndRiskFactors: [
      "Close skin-to-skin contact during play, sports, or bathing",
      "Dry, eczema-prone skin weakening the protective epidermal barrier",
      "Shared towels, bath sponges, clothing, or wrestling mats",
    ],
    signsAndSymptoms: [
      "Small (2 to 5 mm) round, pearly, flesh-coloured or pink bumps",
      "Distinct tiny central dimple or waxy core on the surface",
      "Occasional mild itching or eczema-like redness around resolving bumps",
      "Often clustered in warm creases such as armpits, behind knees, or torso",
    ],
    urgentCareRedFlags: [
      "Redness, swelling, pus, or crusting indicating secondary bacterial infection",
      "Lesions on or near the eyelids causing persistent red eye or blurred vision",
      "Extensive giant lesions in immunocompromised individuals",
    ],
    howAssessed:
      "A physician diagnoses molluscum clinically by its classic pearly umbilicated appearance, using dermoscopy if needed and checking for secondary eczema or bacterial impetigo.",
    treatmentAndCareOptions:
      "In healthy individuals molluscum often clears spontaneously over months; dermatologists advise gentle hygiene and avoiding squeezing. Individualised homeopathic consultations with Dr. Noor ul Qamar offer non-invasive pediatric support.",
    references: [
      { title: "Molluscum contagiosum", source: "NHS", url: "https://www.nhs.uk/conditions/molluscum-contagiosum/" },
      { title: "Molluscum Contagiosum", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/molluscumcontagiosum.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "seborrheic-dermatitis": {
    whatIs:
      "Seborrheic dermatitis is a common chronic inflammatory skin condition affecting oil-rich areas such as the scalp, eyebrows, sides of the nose, ears, beard area, and central chest, causing redness and greasy or dry scales.",
    causesSummary:
      "An exaggerated local skin response to normal Malassezia yeast lipids, sebum composition, and stress drives recurring inflammation.",
    causesAndRiskFactors: [
      "Overgrowth or heightened immune sensitivity to skin-resident Malassezia yeast",
      "Cold dry weather, fatigue, and psychological stress",
      "Oily skin tendency or barrier irritation from harsh alcohol-based products",
      "Genetic predisposition and neurological or immune health factors",
    ],
    signsAndSymptoms: [
      "Red, irritated patches covered with greasy yellowish or white scales",
      "Flaking along scalp margin, eyebrows, eyelashes, beard, and behind ears",
      "Itching or mild burning that intensifies with sweat or stress",
      "In infants, thick painless yellow-brown scalp crusting (cradle cap)",
    ],
    urgentCareRedFlags: [
      "Oozing golden crusts, severe pain, or spreading facial swelling",
      "Thick silvery plaques over elbows/knees suggesting psoriasis overlap",
      "Severe refractory flare accompanied by systemic illness",
    ],
    howAssessed:
      "Clinicians diagnose seborrheic dermatitis by its characteristic distribution across sebaceous areas, differentiating it from scalp psoriasis, atopic eczema, and tinea capitis.",
    treatmentAndCareOptions:
      "Standard dermatology care uses antifungal shampoos (ketoconazole, selenium sulphide, zinc pyrithione) and short-term mild anti-inflammatory lotions. Individualised homeopathic consultations with Dr. Noor ul Qamar support long-term flare control.",
    references: [
      { title: "Seborrhoeic dermatitis", source: "NHS", url: "https://www.nhs.uk/conditions/dandruff/" },
      { title: "Seborrheic Dermatitis", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/seborrheicdermatitis.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "herpes-shingles-support": {
    whatIs:
      "Herpes simplex (commonly causing oral cold sores) and herpes zoster (shingles, caused by reactivation of the chickenpox varicella-zoster virus along a nerve path) are viral conditions characterised by painful blistering rashes and nerve sensitivity.",
    causesSummary:
      "Latent herpesviruses in nerve ganglia can reactivate when immunity dips due to illness, age, UV exposure, or stress.",
    causesAndRiskFactors: [
      "Prior chickenpox infection (for shingles) or HSV exposure (for cold sores)",
      "Ageing, acute psychological stress, fatigue, or intercurrent febrile illness",
      "Sunburn or lip trauma triggering recurrent cold sores",
      "Immunosuppressive treatments or chronic systemic illness",
    ],
    signsAndSymptoms: [
      "Tingling, burning, or heightened skin sensitivity preceding blister appearance",
      "Painful fluid-filled blisters in a one-sided band on the torso/face (shingles) or lip margin (HSV)",
      "Crusting and healing over 2 to 4 weeks",
      "Persistent burning or shooting nerve ache (post-herpetic neuralgia) in some shingles cases",
    ],
    urgentCareRedFlags: [
      "Blistering rash near the eye, forehead, or tip of the nose (urgent ophthalmology & antiviral care needed immediately)",
      "New acute shingles rash within 72 hours (seek prompt physician evaluation for antiviral medicines)",
      "High fever, severe headache, neck stiffness, or widespread lesions in immunocompromised patients",
    ],
    howAssessed:
      "A doctor diagnoses shingles or HSV clinically by the characteristic grouped vesicles and dermatomal nerve pattern, using viral PCR swabs when uncertain and screening eyes urgently if facial nerves are involved.",
    treatmentAndCareOptions:
      "Prompt oral antiviral therapy (such as acyclovir or valacyclovir) within 72 hours is the medical standard for acute shingles, alongside nerve-pain medicines when needed. Individualised homeopathic consultations with Dr. Noor ul Qamar provide supportive recovery care.",
    references: [
      { title: "Shingles", source: "NHS", url: "https://www.nhs.uk/conditions/shingles/" },
      { title: "Shingles", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/shingles.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "foot-corns-calluses": {
    whatIs:
      "Corns and calluses are localised thickenings of the outer skin layer that develop as a protective response against repeated friction or pressure. Calluses are broader diffuse patches, while corns have a harder central conical core that presses into deeper tissue.",
    causesSummary:
      "Repeated mechanical rubbing or uneven weight distribution stimulates protective hyperkeratosis.",
    causesAndRiskFactors: [
      "Tight, narrow, or hard-soled shoes and high heels",
      "Walking barefoot on hard floors or standing for long shifts",
      "Foot biomechanics such as bunions, hammertoes, or high arches",
      "Socks bunching up or going sockless inside shoes",
    ],
    signsAndSymptoms: [
      "Hard, raised circular bump with a dense central core over toe joints or soles (corn)",
      "Broad, yellowish, rough thickened skin under the heel or ball of the foot (callus)",
      "Sharp tenderness when pressing directly or walking in shoes",
      "Dry, flaky, or cracked outer surface",
    ],
    urgentCareRedFlags: [
      "Any foot corn, ulcer, or skin crack in a person with diabetes or poor circulation (see a podiatrist immediately)",
      "Redness, pus, throbbing warmth, or bleeding around the thickened skin",
      "Severe foot deformity causing inability to bear weight",
    ],
    howAssessed:
      "A clinician or podiatrist inspects the location, central core, and skin lines, differentiating corns from plantar warts and checking foot pulses and sensation especially in diabetic patients.",
    treatmentAndCareOptions:
      "Safe care centres on properly fitted footwear, cushioned insoles, warm soaking, and professional podiatry debridement (never self-cutting at home). Individualised homeopathic consultations with Dr. Noor ul Qamar provide gentle supportive care.",
    references: [
      { title: "Corns and calluses", source: "NHS", url: "https://www.nhs.uk/conditions/corns-and-calluses/" },
      { title: "Corns and Calluses", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001232.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "menopause-support": {
    whatIs:
      "Menopause is the natural biological transition marking 12 consecutive months without a menstrual period as ovarian oestrogen and progesterone levels gradually decline, typically between ages 45 and 55.",
    causesSummary:
      "Fluctuating and declining ovarian hormone levels affect thermoregulation, sleep architecture, mood neurotransmitters, and bone turnover.",
    causesAndRiskFactors: [
      "Natural age-related decline in ovarian follicle reserve (perimenopause into menopause)",
      "Surgical menopause following bilateral oophorectomy",
      "Chemotherapy, pelvic radiation, or premature ovarian insufficiency before age 40",
    ],
    signsAndSymptoms: [
      "Hot flashes, facial warmth, and night sweats",
      "Insomnia, early waking, and daytime fatigue",
      "Mood swings, irritability, and difficulty concentrating",
      "Vaginal dryness, urinary urgency, and joint/muscle aching",
    ],
    urgentCareRedFlags: [
      "Any vaginal bleeding occurring 12 months or more after your final period (requires prompt gynaecological evaluation)",
      "Soaking menstrual flooding during perimenopause causing dizziness or severe anaemia",
      "Chest pain, palpitations, or shortness of breath",
    ],
    howAssessed:
      "Clinicians evaluate age, menstrual history, and symptom pattern; FSH/oestradiol or thyroid labs are checked if menopause occurs early (<45) or symptoms overlap with thyroid disease, alongside bone density (DEXA) screening when indicated.",
    treatmentAndCareOptions:
      "Evidence-based options include lifestyle adjustments, Menopausal Hormone Therapy (HRT) when appropriate, or non-hormonal prescribed therapies. Individualised homeopathic consultations with Dr. Noor ul Qamar support symptom comfort alongside preventive bone/heart care.",
    references: [
      { title: "Menopause", source: "NHS", url: "https://www.nhs.uk/conditions/menopause/" },
      { title: "Menopause", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/menopause.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "amenorrhea": {
    whatIs:
      "Amenorrhea is the absence of menstrual bleeding — classified as primary if periods have not started by age 15–16, or secondary when established periods stop for three or more consecutive months outside of pregnancy or menopause.",
    causesSummary:
      "Disruptions along the hypothalamus–pituitary–ovarian–uterine axis interrupt normal ovulation and endometrial shedding.",
    causesAndRiskFactors: [
      "Pregnancy, breastfeeding, or menopause (normal physiological causes)",
      "Polycystic ovary syndrome (PCOS), thyroid disorders, or elevated prolactin",
      "Functional hypothalamic amenorrhea from severe stress, intense exercise, or low body weight",
      "Premature ovarian insufficiency or uterine scarring (Asherman syndrome)",
    ],
    signsAndSymptoms: [
      "Absence of menstrual bleeding for 3+ months",
      "Hot flashes, vaginal dryness, or night sweats if oestrogen is low",
      "Acne, excess facial hair, or weight shift in PCOS-related cases",
      "Headaches, milky breast discharge, or fatigue depending on the underlying cause",
    ],
    urgentCareRedFlags: [
      "Possible pregnancy (always check a urine pregnancy test first for missed periods)",
      "Sudden milky nipple discharge, severe headaches, or vision changes (possible pituitary prolactinoma)",
      "Primary amenorrhea (no period by age 15–16) requiring specialist endocrinology/gynaecology workup",
    ],
    howAssessed:
      "Assessment begins by ruling out pregnancy, followed by blood tests (TSH, prolactin, FSH, LH, oestradiol, androgens) and a pelvic ultrasound to evaluate ovarian follicles and uterine lining thickness.",
    treatmentAndCareOptions:
      "Medical treatment targets the confirmed cause—such as nutritional recovery, thyroid correction, or gynaecological hormone guidance to protect bone density. Individualised homeopathic consultations with Dr. Noor ul Qamar support cycle harmony alongside diagnostics.",
    references: [
      { title: "Stopped or missed periods", source: "NHS", url: "https://www.nhs.uk/conditions/stopped-or-missed-periods/" },
      { title: "Amenorrhea", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/amenorrhea.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "ovarian-cyst-support": {
    whatIs:
      "An ovarian cyst is a fluid-filled sac developing on or inside an ovary. Most are benign functional cysts linked to the monthly ovulation cycle, while others include endometriomas, dermoid cysts, or cystadenomas.",
    causesSummary:
      "Functional cysts occur when a normal ovarian follicle fails to release its egg or reseals after ovulation and collects fluid.",
    causesAndRiskFactors: [
      "Normal ovulatory cycle fluctuations (follicular and corpus luteum cysts)",
      "Hormonal imbalances or fertility medications",
      "Endometriosis (endometriomas) or pelvic infections",
      "Polycystic ovary syndrome (multiple tiny follicles)",
    ],
    signsAndSymptoms: [
      "Often asymptomatic and discovered incidentally on ultrasound",
      "Dull, heavy aching or pressure on one side of the lower pelvis",
      "Bloating, pelvic fullness, or pain during menstruation or intercourse",
      "Urinary frequency or bowel pressure if a cyst is large",
    ],
    urgentCareRedFlags: [
      "Sudden, severe, stabbing lower abdominal pain with nausea, vomiting, or fever (possible ovarian torsion or rupture — go to Hospital ER immediately)",
      "Dizziness, fainting, rapid pulse, or cold sweats suggesting internal bleeding",
      "New ovarian cyst appearing after menopause (requires urgent gynaecological oncology screening)",
    ],
    howAssessed:
      "Pelvic ultrasound (transabdominal or transvaginal) evaluates cyst size, fluid clarity, and walls; pregnancy testing rules out ectopic pregnancy, and CA-125 or MRI is ordered if complex or post-menopausal.",
    treatmentAndCareOptions:
      "Simple small cysts are often monitored with repeat ultrasound; persistent, large, or complex cysts may require laparoscopic surgery. Individualised homeopathic consultations with Dr. Noor ul Qamar support symptom comfort and hormonal rhythm.",
    references: [
      { title: "Ovarian cyst", source: "NHS", url: "https://www.nhs.uk/conditions/ovarian-cyst/" },
      { title: "Ovarian Cysts", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ovariancysts.html" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "fibroadenoma-support": {
    whatIs:
      "A fibroadenoma is a common, benign (non-cancerous) solid breast lump made up of glandular and fibrous connective tissue. Most often seen in women aged 15 to 35, it typically feels smooth, firm, rubbery, and mobile beneath the skin.",
    causesSummary:
      "Fibroadenomas are sensitive to reproductive hormones, often fluctuating slightly with the menstrual cycle or pregnancy.",
    causesAndRiskFactors: [
      "Hormonal sensitivity to oestrogen during reproductive years",
      "Commonly develops in teenagers and women in their 20s and 30s",
      "May enlarge slightly during pregnancy or shrink after menopause",
    ],
    signsAndSymptoms: [
      "Well-defined, round, rubbery, painless lump that moves easily when pressed",
      "Mild aching or tenderness just before menstruation",
      "Single or multiple nodules in one or both breasts",
    ],
    urgentCareRedFlags: [
      "Any new undiagnosed breast lump (must first be evaluated via clinical breast exam, ultrasound/mammogram, or biopsy to rule out malignancy)",
      "Skin dimpling, orange-peel texture, nipple inversion, or bloody nipple discharge",
      "Rapidly enlarging, hard, fixed lump or swollen underarm lymph nodes",
    ],
    howAssessed:
      "Evaluation requires the medical 'triple assessment': clinical breast examination, breast ultrasound (or mammography in women over 35–40), and core needle biopsy/FNAC when needed to confirm benign pathology.",
    treatmentAndCareOptions:
      "Confirmed small, stable fibroadenomas are commonly managed conservatively with periodic ultrasound checks, while large (>3–5 cm) or growing lumps may be excised. Individualised homeopathic consultations with Dr. Noor ul Qamar offer supportive hormonal comfort.",
    references: [
      { title: "Breast lumps", source: "NHS", url: "https://www.nhs.uk/conditions/breast-lump/" },
      { title: "Fibroadenoma of the breast", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/007216.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
  "bartholin-cyst-support": {
    whatIs:
      "A Bartholin cyst forms when the small duct draining one of the paired Bartholin lubricating glands near the vaginal opening becomes blocked, causing fluid to back up into a smooth swelling.",
    causesSummary:
      "Duct narrowing from thick mucus, local friction, or minor inflammation traps gland secretions.",
    causesAndRiskFactors: [
      "Local duct narrowing or mechanical friction",
      "Prior mild inflammation or bacterial contamination leading to duct blockage",
      "Occasionally secondary infection converting a simple cyst into a painful abscess",
    ],
    signsAndSymptoms: [
      "Soft, painless or mildly tender lump on one side of the lower vaginal entrance",
      "Pressure or discomfort when sitting, walking, or during intercourse",
      "Intense throbbing pain, heat, redness, and fever if infected (abscess)",
    ],
    urgentCareRedFlags: [
      "Severe throbbing pain, hot swollen red lump, fever, or pus discharge (Bartholin abscess requiring prompt gynaecological drainage & antibiotics)",
      "Any new Bartholin swelling in a woman over age 40 (needs specialist biopsy to rule out rare gland pathology)",
      "Difficulty walking or urinating due to acute swelling",
    ],
    howAssessed:
      "A gynaecologist inspects the swelling externally, checks for tenderness or abscess signs, swabs any discharge for infection/STIs, and recommends biopsy in women over 40.",
    treatmentAndCareOptions:
      "Small painless cysts often improve with warm sitz baths; larger or infected cysts require medical drainage, antibiotics, or marsupialisation. Individualised homeopathic consultations with Dr. Noor ul Qamar support comfort for mild recurrent cysts.",
    references: [
      { title: "Bartholin's cyst", source: "NHS", url: "https://www.nhs.uk/conditions/bartholins-cyst/" },
      { title: "Bartholin gland cyst", source: "MedlinePlus (NIH)", url: "https://medlineplus.gov/ency/article/001487.htm" },
    ],
    lastReviewed: LAST_MEDICALLY_REVIEWED,
  },
};
