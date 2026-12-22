export interface KnowledgeDoc {
  id: string;
  title: string;
  category: string;
  language: 'en' | 'kn' | 'bilingual';
  text: string;
}

export const PUBLIC_AGRI_KNOWLEDGE: KnowledgeDoc[] = [
  {
    id: 'kb-paddy-01',
    title: 'Paddy (Rice) Cultivation & Nutrient Management — Karnataka',
    category: 'Crops',
    language: 'en',
    text: 'Paddy (Oryza sativa) thrives in clay loam and alluvial soils with pH 5.5 to 6.8, temperatures 22°C to 34°C, and rainfall above 1000 mm or assured canal/borewell irrigation. Recommended Karnataka NPK split for irrigated paddy is roughly 100:50:50 kg/ha (adjust using Soil Health Card). Apply phosphorus and potassium as basal dose before puddling, and apply nitrogen in three splits: basal, active tillering (25–30 days after transplanting), and panicle initiation (50–55 days). Maintain 2–5 cm water depth during vegetative growth; adopt Alternate Wetting and Drying (AWD) to save water and reduce methane emissions. Key pests: Stem borer, Brown Plant Hopper (BPH). Key diseases: Blast (Magnaporthe oryzae) and Bacterial Leaf Blight. Treat seeds before sowing and avoid excessive nitrogen which attracts BPH.',
  },
  {
    id: 'kb-ragi-01',
    title: 'Ragi (Finger Millet) Dryland Guide — Southern Karnataka',
    category: 'Crops',
    language: 'bilingual',
    text: 'Ragi (Finger Millet / ರಾಗಿ) is a resilient drought-tolerant staple across Bengaluru Rural, Tumakuru, Hassan, Mandya, Kolar, and Ramanagara. Ideal soil: red sandy loam to clay loam, pH 5.5 to 7.5, temperature 20°C to 32°C, rainfall 500 to 900 mm. Standard nutrient guide: 50:40:25 kg/ha NPK for rainfed or 100:50:50 kg/ha for irrigated crops with 7.5–10 tonnes/ha Farmyard Manure (FYM). Kannada summary: ರಾಗಿ ಮಳೆಯಾಶ್ರಿತ ಕೆಂಪು ಮಣ್ಣಿನಲ್ಲಿ ಉತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ. ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಬೀಜೋಪಚಾರ ಮಾಡಿ ಮತ್ತು ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಬಳಸಿ. ಬ್ಲಾಸ್ಟ್ ರೋಗ (ಬೆಂಕಿ ರೋಗ) ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರದ ಸಲಹೆ ಪಡೆಯಿರಿ.',
  },
  {
    id: 'kb-soil-ph-01',
    title: 'Soil pH Management, Lime & Gypsum Correction',
    category: 'Soil',
    language: 'en',
    text: 'Soil pH controls nutrient availability. Acidic soils (pH below 5.5, common in Malnad and Coastal Karnataka) reduce phosphorus, calcium, and magnesium uptake; apply agricultural lime based on Soil Health Card buffer-pH recommendation, incorporated 3–4 weeks before sowing. Alkaline/sodic soils (pH above 8.0, common in North Karnataka black cotton soil pockets) lock up iron, zinc, and phosphorus; apply gypsum with green manuring (dhaincha/sunhemp) and organic compost to improve drainage and soil structure. Neutral soils (pH 6.2 to 7.5) give optimal availability of N, P, K, and micronutrients.',
  },
  {
    id: 'kb-drip-01',
    title: 'Drip Irrigation & Fertigation Best Practices',
    category: 'Irrigation',
    language: 'en',
    text: 'Drip irrigation delivers water directly to the crop root zone, reducing evaporation losses by 30–50% compared to flood irrigation and suppressing inter-row weed growth. Check lateral pipes and emitters weekly for clogging; flush sub-mains every 15 days and clean disc/sand filters regularly. Fertigation (applying water-soluble fertilizers like Urea, MAP 12:61:0, SOP 0:0:50 via venturi injector) improves nutrient use efficiency. Run plain water for 15 minutes before and 15 minutes after injecting fertilizers to flush salts from emitters. Irrigate early morning or late evening to minimize evaporation.',
  },
  {
    id: 'kb-tomato-01',
    title: 'Tomato Late Blight, Early Blight & Leaf Curl Management',
    category: 'Pests & Diseases',
    language: 'bilingual',
    text: 'Tomato (Solanum lycopersicum) prefers well-drained red/loamy soil (pH 6.0–7.0) and temperatures 20°C–28°C. Early blight shows concentric dark brown rings on older leaves. Late blight causes water-soaked patches on leaves and stems during cool humid weather. Tomato Leaf Curl Virus (ToLCV) is spread by whiteflies—use yellow sticky traps (15–20 per acre), insect-proof nylon netting in nurseries, and remove infected plants early. Avoid overhead sprinkling during evening hours. Kannada summary: ಟೊಮೆಟೊ ಎಲೆ ಮುರುಟು ರೋಗವು ಬಿಳಿನೊಣದಿಂದ ಹರಡುತ್ತದೆ. ನರ್ಸರಿಯಲ್ಲಿ ಕೀಟ ನಿರೋಧಕ ಜಾಲರಿ ಬಳಸಿ ಮತ್ತು ಹಳದಿ ಅಂಟು ಬಲೆಗಳನ್ನು ಅಳವಡಿಸಿ. ಕಡಿಮೆ ಆರ್ದ್ರತೆ ಮತ್ತು ಉತ್ತಮ ಗಾಳಿಯ ಸಂಚಾರಕ್ಕಾಗಿ ಗಿಡಗಳ ನಡುವೆ ಸರಿಯಾದ ಅಂತರ ಕಾಯ್ದುಕೊಳ್ಳಿ.',
  },
  {
    id: 'kb-maize-01',
    title: 'Maize Cultivation & Fall Armyworm IPM',
    category: 'Pests & Diseases',
    language: 'en',
    text: 'Maize (Zea mays) grows well in deep fertile loamy soils (pH 5.8–7.2), rainfall 500–900 mm, and temperatures 21°C–30°C. Fall Armyworm (Spodoptera frugiperda) damages whorls of young plants showing ragged shot-holes and sawdust-like frass. Integrated Pest Management (IPM): install pheromone traps (4–5 per acre) to monitor moths, intercrop with pulses, apply neem-based formulations (azadirachtin 1500 ppm) into whorls during early infestation, and release egg parasitoids (Trichogramma) or biocontrol agents (Metarhizium/Beauveria). Escalate to recommended whorl-application treatments only per KVK/RSK guidelines.',
  },
  {
    id: 'kb-tur-01',
    title: 'Tur Dal (Red Gram / Pigeon Pea) Guide — Kalaburagi & North Karnataka',
    category: 'Crops',
    language: 'en',
    text: 'Tur Dal / Red Gram (Toor / ತೊಗರಿ) is a major pulse crop suited to deep black and red loamy soils (pH 6.0–7.5), temperatures 22°C–34°C, and moderate rainfall (600–900 mm). As a legume, it fixes atmospheric nitrogen; treat seeds with Rhizobium and Phosphate Solubilizing Bacteria (PSB) plus Trichoderma viride to reduce wilt incidence. Key stresses: waterlogging (ensure proper field drainage), Fusarium wilt (practice crop rotation with jowar/bajra and use resistant varieties), and pod borer (Helicoverpa armigera)—monitor with pheromone traps and apply HaNPV or neem seed kernel extract (NSKE 5%) at early podding.',
  },
  {
    id: 'kb-organic-01',
    title: 'Organic Farming: Composting, Jeevamrutha & Panchagavya',
    category: 'Organic Farming',
    language: 'bilingual',
    text: 'Building soil organic carbon improves moisture retention and microbial diversity. Combine well-decomposed Farmyard Manure (FYM), vermicompost, and green manure crops (sunhemp, dhaincha, cowpea) incorporated before flowering. Bio-inputs like Jeevamrutha (made from indigenous cow dung, cow urine, jaggery, pulse flour, and live bund soil fermented for 48 hours) support beneficial soil microbes when applied with irrigation water. Kannada summary: ಸಾವಯವ ಕೃಷಿಯಲ್ಲಿ ಮಣ್ಣಿನ ಸಾವಯವ ಇಂಗಾಲವನ್ನು ಹೆಚ್ಚಿಸಲು ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ, ಎರೆಹುಳು ಗೊಬ್ಬರ ಮತ್ತು ಜೀವಾಮೃತ ಬಳಸಿ. ಬೆಳೆ ಪರಿವರ್ತನೆ ಮತ್ತು ಹಸಿರೆಲೆ ಗೊಬ್ಬರದಿಂದ ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಹಾಗೂ ನೀರು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುವ ಸಾಮರ್ಥ್ಯ ಹೆಚ್ಚುತ್ತದೆ.',
  },
  {
    id: 'kb-fertilizer-01',
    title: 'Balanced NPK Fertilization & Micronutrient Deficiency Signs',
    category: 'Fertilizers',
    language: 'en',
    text: 'Always base fertilizer doses on a recent Soil Health Card test rather than applying blanket Urea. Nitrogen (N) deficiency causes pale yellowing starting from older lower leaves. Phosphorus (P) deficiency causes stunted growth and purplish tint on older leaves. Potassium (K) deficiency shows scorching/yellowing along leaf margins of older leaves. Zinc (Zn) deficiency causes interveinal chlorosis and shortened internodes in young leaves (common in alkaline soils and paddy). Iron (Fe) deficiency turns young leaves yellow while veins stay green. Apply fertilizers near the active root zone in moist soil, never on dry hot soil surfaces.',
  },
  {
    id: 'kb-sugarcane-01',
    title: 'Sugarcane Management & Trash Mulching',
    category: 'Crops',
    language: 'en',
    text: 'Sugarcane requires deep well-drained clay loam or black soil (pH 6.0–7.5), temperatures 24°C–35°C, and reliable irrigation across 10–14 months. Practice trash mulching in alternate furrows after harvest instead of burning cane trash to conserve 20–30% soil moisture, suppress weeds, and add organic carbon. Use paired-row planting for efficient subsurface or surface drip irrigation. Monitor for Early Shoot Borer and Red Rot; use disease-free healthy setts treated before planting.',
  },
  {
    id: 'kb-groundnut-01',
    title: 'Groundnut Cultivation, Gypsum & Tikka Leaf Spot',
    category: 'Crops',
    language: 'en',
    text: 'Groundnut grows best in well-drained sandy loam or red loam soils (pH 6.0–7.0) where pegs can penetrate easily. Apply gypsum (about 400–500 kg/ha as per soil guidance) at the flowering/pegging stage (35–40 days after sowing) to provide calcium and sulfur critical for uniform pod filling and higher oil content. Avoid deep inter-cultivation after pegging begins. Watch for Tikka leaf spot (circular dark spots with yellow halo) and collar rot; seed treatment with Trichoderma viride helps reduce soil-borne fungal infections.',
  },
  {
    id: 'kb-kannada-general-01',
    title: 'ಬೀಜೋಪಚಾರ, ನೀರಾವರಿ ಮತ್ತು ಸಮಗ್ರ ಕೀಟ ನಿರ್ವಹಣೆ (Kannada Guide)',
    category: 'General',
    language: 'kn',
    text: 'ಯಾವುದೇ ಬೆಳೆಯನ್ನು ಬಿತ್ತುವ ಮೊದಲು ಬೀಜೋಪಚಾರ ಮಾಡುವುದರಿಂದ ಮಣ್ಣಿನಿಂದ ಬರುವ ಶಿಲೀಂಧ್ರ ರೋಗಗಳನ್ನು ತಡೆಯಬಹುದು. ದ್ವಿದಳ ಧಾನ್ಯಗಳಿಗೆ ರೈಜೋಬಿಯಂ ಮತ್ತು ಟ್ರೈಕೋಡರ್ಮಾ ಬಳಸಿ. ಹನಿ ನೀರಾವರಿಯಿಂದ ಶೇಕಡಾ 30 ರಿಂದ 50 ರಷ್ಟು ನೀರನ್ನು ಉಳಿಸಬಹುದು. ಬೆಳೆಗಳಿಗೆ ಸಮತೋಲಿತ ಸಾರಜನಕ (N), ರಂಜಕ (P) ಮತ್ತು ಪೊಟ್ಯಾಸಿಯಮ್ (K) ಗೊಬ್ಬರಗಳನ್ನು ಮಣ್ಣು ಪರೀಕ್ಷೆ ವರದಿಯ ಆಧಾರದ ಮೇಲೆ ನೀಡಬೇಕು. ಕೀಟನಾಶಕಗಳ ಬಳಕೆಗೂ ಮುನ್ನ ಜೈವಿಕ ನಿಯಂತ್ರಣ ವಿಧಾನಗಳನ್ನು (ಬೇವಿನ ಎಣ್ಣೆ, ಹಳದಿ ಅಂಟು ಬಲೆಗಳು, ಮೋಹಕ ಬಲೆಗಳು) ಅಳವಡಿಸಿ ಮತ್ತು ಹೆಚ್ಚಿನ ಮಾರ್ಗದರ್ಶನಕ್ಕೆ ಸಮೀಪದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಸಂಪರ್ಕಿಸಿ.',
  },
];
