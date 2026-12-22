export type SoilType =
  | 'Red Loam'
  | 'Black Cotton'
  | 'Alluvial'
  | 'Clay Loam'
  | 'Sandy Loam'
  | 'Laterite';

export interface CropInput {
  nitrogen: number; // kg/ha
  phosphorus: number; // kg/ha
  potassium: number; // kg/ha
  ph: number;
  rainfall: number; // mm per season/year
  temperature: number; // Celsius
  soilType: SoilType;
}

interface CropProfile {
  name: string;
  kannadaName: string;
  season: string;
  n: [number, number];
  p: [number, number];
  k: [number, number];
  ph: [number, number];
  rainfall: [number, number];
  temp: [number, number];
  soils: SoilType[];
  cultivation: string;
  irrigation: string;
  fertilizer: string;
  sourceNote: string;
}

const CROP_PROFILES: CropProfile[] = [
  {
    name: 'Paddy (Rice)',
    kannadaName: 'ಭತ್ತ',
    season: 'Kharif / Summer (Irrigated)',
    n: [80, 140],
    p: [35, 65],
    k: [35, 65],
    ph: [5.5, 6.8],
    rainfall: [1000, 2200],
    temp: [22, 34],
    soils: ['Clay Loam', 'Alluvial', 'Black Cotton'],
    cultivation:
      'Raise healthy nursery seedlings and transplant at 20–25 days with 20×10 cm spacing. Practice timely weeding at 20 and 40 days after transplanting.',
    irrigation:
      'Maintain 2–5 cm standing water during active vegetative growth. Use Alternate Wetting and Drying (AWD) to save water; drain 10 days before harvest.',
    fertilizer:
      'Typical basal + split schedule (~100:50:50 kg/ha NPK adjusted to Soil Health Card). Apply N in three splits: basal, tillering, and panicle initiation.',
    sourceNote: 'ICAR / UAS Bengaluru Package of Practices reference range.',
  },
  {
    name: 'Ragi (Finger Millet)',
    kannadaName: 'ರಾಗಿ',
    season: 'Kharif (Rainfed / Protective Irrigation)',
    n: [40, 100],
    p: [25, 55],
    k: [20, 45],
    ph: [5.2, 7.5],
    rainfall: [450, 950],
    temp: [19, 32],
    soils: ['Red Loam', 'Sandy Loam', 'Clay Loam'],
    cultivation:
      'Prepare fine tilth and sow or transplant with 22.5×10 cm spacing. Ideal dryland staple across southern Karnataka; treat seeds before sowing to prevent blast.',
    irrigation:
      'Rainfed crop in most tracts. Provide 1–2 protective irrigations at flowering and grain-filling stages if dry spells exceed 15 days.',
    fertilizer:
      'Apply 7.5–10 t/ha FYM before sowing plus ~50:40:25 kg/ha NPK (rainfed) or higher for irrigated hybrids per Soil Health Card.',
    sourceNote: 'UAS Bengaluru Dryland Agronomy reference range.',
  },
  {
    name: 'Maize',
    kannadaName: 'ಮೆಕ್ಕೆ ಜೋಳ',
    season: 'Kharif / Rabi',
    n: [90, 160],
    p: [40, 75],
    k: [30, 60],
    ph: [5.8, 7.4],
    rainfall: [500, 1000],
    temp: [20, 32],
    soils: ['Red Loam', 'Black Cotton', 'Alluvial', 'Clay Loam'],
    cultivation:
      'Sow on ridges and furrows at 60×20 cm spacing. Scout young whorls weekly for Fall Armyworm damage and deploy pheromone traps.',
    irrigation:
      'Critical moisture stages are knee-high, tasseling, silking, and grain filling. Avoid waterlogging at all stages.',
    fertilizer:
      'Split nitrogen application: 1/3 basal, 1/3 at knee-high (30 DAS), and 1/3 at tasseling (45–50 DAS) alongside zinc sulfate if deficient.',
    sourceNote: 'ICAR-IIMR Maize agronomy reference range.',
  },
  {
    name: 'Tur Dal (Red Gram)',
    kannadaName: 'ತೊಗರಿ',
    season: 'Kharif',
    n: [15, 40],
    p: [35, 65],
    k: [20, 45],
    ph: [6.0, 7.8],
    rainfall: [550, 950],
    temp: [22, 35],
    soils: ['Black Cotton', 'Red Loam', 'Clay Loam'],
    cultivation:
      'Legume suited to North Karnataka tracts. Treat seeds with Rhizobium, PSB, and Trichoderma viride. Rotate with cereals to suppress Fusarium wilt.',
    irrigation:
      'Largely rainfed; provide life-saving irrigation at branching and pod development during prolonged dry spells. Ensure surface drainage.',
    fertilizer:
      'Low nitrogen requirement (~25 kg/ha starter dose) since roots fix nitrogen. Focus on balanced phosphorus (50 kg/ha) and sulfur.',
    sourceNote: 'UAS Raichur / ICAR pulse reference range.',
  },
  {
    name: 'Groundnut',
    kannadaName: 'ಕಡಲೆಕಾಯಿ / ಶೇಂಗಾ',
    season: 'Kharif / Rabi-Summer',
    n: [15, 40],
    p: [35, 70],
    k: [30, 60],
    ph: [5.8, 7.2],
    rainfall: [450, 900],
    temp: [22, 33],
    soils: ['Sandy Loam', 'Red Loam', 'Alluvial'],
    cultivation:
      'Requires loose, friable soil for easy peg penetration. Apply gypsum at flowering/pegging stage (35–40 DAS) and avoid deep digging after pegging.',
    irrigation:
      'Moderate moisture required at flowering, pegging, and pod filling. Avoid excess water near harvest to prevent pod rotting and aflatoxin risk.',
    fertilizer:
      'Typical starter guide ~25:50:25 kg/ha NPK plus 400–500 kg/ha gypsum at pegging to improve kernel filling and oil quality.',
    sourceNote: 'ICAR Directorate of Groundnut Research reference range.',
  },
  {
    name: 'Sugarcane',
    kannadaName: 'ಕಬ್ಬು',
    season: 'Annual (10–14 months)',
    n: [160, 260],
    p: [60, 100],
    k: [80, 140],
    ph: [6.0, 7.6],
    rainfall: [1000, 1800],
    temp: [24, 36],
    soils: ['Black Cotton', 'Clay Loam', 'Alluvial', 'Red Loam'],
    cultivation:
      'Plant healthy disease-free setts in paired rows (120/60 cm) to support drip lines. Retain harvest trash as mulch between furrows.',
    irrigation:
      'High water demand; drip fertigation cuts water use significantly during germination, tillering, and grand growth phases.',
    fertilizer:
      'High nutrient feeder (~250:100:125 kg/ha NPK in split doses with FYM/pressmud compost based on Soil Health Card).',
    sourceNote: 'ICAR-SBI / Mandya sugarcane research reference range.',
  },
  {
    name: 'Cotton',
    kannadaName: 'ಹತ್ತಿ',
    season: 'Kharif',
    n: [60, 120],
    p: [35, 65],
    k: [35, 70],
    ph: [6.0, 8.2],
    rainfall: [500, 1000],
    temp: [24, 36],
    soils: ['Black Cotton', 'Clay Loam', 'Red Loam'],
    cultivation:
      'Performs strongly in deep moisture-retentive black cotton soils. Monitor regularly for sucking pests and pink bollworm using pheromone traps.',
    irrigation:
      'Avoid standing water. Critical irrigation stages are square formation, flowering, and boll development.',
    fertilizer:
      'Apply phosphorus and potash basally; split nitrogen in 2–3 doses based on soil depth and hybrid maturity.',
    sourceNote: 'ICAR-CICR cotton agronomy reference range.',
  },
  {
    name: 'Tomato',
    kannadaName: 'ಟೊಮೆಟೊ',
    season: 'Kharif / Rabi / Summer',
    n: [80, 140],
    p: [50, 90],
    k: [60, 120],
    ph: [6.0, 7.0],
    rainfall: [450, 900],
    temp: [18, 29],
    soils: ['Red Loam', 'Sandy Loam', 'Clay Loam'],
    cultivation:
      'Raise virus-free seedlings inside insect-proof net houses. Stake indeterminate hybrids and maintain airflow to lower late blight pressure.',
    irrigation:
      'Drip irrigation with plastic mulch reduces weed pressure and foliar fungal diseases compared to overhead irrigation.',
    fertilizer:
      'Combine well-rotted FYM with balanced NPK plus calcium and boron sprays at flowering to prevent blossom-end rot.',
    sourceNote: 'ICAR-IIHR Bengaluru horticulture reference range.',
  },
  {
    name: 'Onion',
    kannadaName: 'ಈರುಳ್ಳಿ',
    season: 'Kharif / Late Kharif / Rabi',
    n: [70, 120],
    p: [40, 70],
    k: [45, 90],
    ph: [6.0, 7.5],
    rainfall: [400, 750],
    temp: [18, 30],
    soils: ['Sandy Loam', 'Red Loam', 'Black Cotton', 'Alluvial'],
    cultivation:
      'Shallow-rooted bulb crop needing loose, well-drained soil. Transplant 45-day seedlings at 15×10 cm spacing on raised beds.',
    irrigation:
      'Light frequent irrigation via drip or sprinkler; stop irrigation 10–15 days prior to harvest to improve bulb curing and storage life.',
    fertilizer:
      'Balanced NPK with sulfur (~30–40 kg/ha) improves bulb pungency and storability; avoid late nitrogen excess.',
    sourceNote: 'ICAR-DOGR onion agronomy reference range.',
  },
  {
    name: 'Jowar (Sorghum)',
    kannadaName: 'ಜೋಳ',
    season: 'Kharif / Rabi',
    n: [45, 90],
    p: [25, 50],
    k: [20, 45],
    ph: [6.0, 8.2],
    rainfall: [350, 750],
    temp: [22, 36],
    soils: ['Black Cotton', 'Red Loam', 'Sandy Loam'],
    cultivation:
      'Drought-hardy cereal ideal for semi-arid northern Karnataka districts. Practice timely inter-cultivation to conserve receding soil moisture.',
    irrigation:
      'Often grown on residual moisture in Rabi. Critical irrigation stages: primordial initiation, flowering, and grain filling.',
    fertilizer:
      'Basal application of ~50–65 kg/ha N and 25–40 kg/ha P with compost improves dryland yields.',
    sourceNote: 'ICAR-IIMR dryland sorghum reference range.',
  },
  {
    name: 'Sunflower',
    kannadaName: 'ಸೂರ್ಯಕಾಂತಿ',
    season: 'Kharif / Rabi / Summer',
    n: [45, 90],
    p: [35, 70],
    k: [30, 60],
    ph: [6.0, 8.0],
    rainfall: [400, 800],
    temp: [20, 32],
    soils: ['Black Cotton', 'Red Loam', 'Alluvial'],
    cultivation:
      'Deep taproot crop suitable for moderate water regions. Protect pollinators (bees) during flowering by avoiding broad-spectrum midday sprays.',
    irrigation:
      'Critical moisture stages are bud initiation, flowering (head formation), and seed filling.',
    fertilizer:
      'Include boron (1–2 kg/ha soil or foliar per test) and sulfur alongside NPK for uniform seed setting and oil percentage.',
    sourceNote: 'ICAR-IIOR sunflower reference range.',
  },
  {
    name: 'Coffee (Arabica / Robusta)',
    kannadaName: 'ಕಾಫಿ',
    season: 'Perennial Plantation',
    n: [70, 140],
    p: [35, 70],
    k: [70, 130],
    ph: [5.5, 6.5],
    rainfall: [1500, 2800],
    temp: [15, 27],
    soils: ['Laterite', 'Red Loam', 'Clay Loam'],
    cultivation:
      'Thrives under filtered shade trees in Western Ghats highlands (Chikkamagaluru, Kodagu, Hassan). Maintain drainage channels and prune after harvest.',
    irrigation:
      'Timely blossom and backing showers via overhead sprinklers during dry spring support uniform flowering.',
    fertilizer:
      'Apply agricultural lime periodically if pH falls below 5.5, alongside organic compost and split NPK before and after monsoon.',
    sourceNote: 'Coffee Board of India agronomy reference range.',
  },
  {
    name: 'Arecanut',
    kannadaName: 'ಅಡಿಕೆ',
    season: 'Perennial Plantation',
    n: [80, 140],
    p: [30, 60],
    k: [100, 160],
    ph: [5.2, 6.8],
    rainfall: [1500, 3200],
    temp: [18, 34],
    soils: ['Laterite', 'Clay Loam', 'Red Loam'],
    cultivation:
      'High-rainfall plantation crop suited to Malnad and coastal Karnataka. Maintain good sub-soil drainage and intercrop with pepper, banana, or cocoa.',
    irrigation:
      'Regular drip irrigation during dry months (November–May) sustains nut set and palm vigor.',
    fertilizer:
      'Apply organic green leaf manure + vermicompost with split NPK (~100:40:140 g/palm/year base guidance, adjusted by age & soil test).',
    sourceNote: 'ICAR-CPCRI plantation reference range.',
  },
  {
    name: 'Chilli',
    kannadaName: 'ಮೆಣಸಿನಕಾಯಿ',
    season: 'Kharif / Rabi',
    n: [75, 130],
    p: [40, 75],
    k: [45, 90],
    ph: [5.8, 7.2],
    rainfall: [500, 950],
    temp: [20, 33],
    soils: ['Black Cotton', 'Red Loam', 'Sandy Loam', 'Clay Loam'],
    cultivation:
      'Popular across Haveri, Dharwad, Gadag, and Ballari (Byadgi/Guntur types). Manage thrips and mites early with sticky traps and neem-based IPM.',
    irrigation:
      'Moderate moisture at flowering and fruit set; avoid waterlogging to prevent wilt and root rot.',
    fertilizer:
      'Apply FYM basally with balanced NPK; split nitrogen and potash after transplanting for continuous bearing.',
    sourceNote: 'UHS Bagalkot / ICAR spice agronomy reference range.',
  },
];

function rangeScore(value: number, [min, max]: [number, number], tolerance: number): number {
  if (value >= min && value <= max) return 1.0;
  const dist = value < min ? min - value : value - max;
  return Math.max(0, 1 - dist / tolerance);
}

export interface CropRecommendationResult {
  crop: string;
  kannadaName: string;
  season: string;
  suitabilityPercent: number;
  factorScores: {
    soilTypeMatch: boolean;
    nitrogenScore: number;
    phosphorusScore: number;
    potassiumScore: number;
    phScore: number;
    rainfallScore: number;
    temperatureScore: number;
  };
  explanation: string;
  cultivation: string;
  irrigation: string;
  fertilizer: string;
  sourceNote: string;
}

export function recommendCrops(input: CropInput): {
  methodology: string;
  disclaimer: string;
  recommendations: CropRecommendationResult[];
} {
  const scored = CROP_PROFILES.map((profile) => {
    const soilMatch = profile.soils.includes(input.soilType);
    const nScore = rangeScore(input.nitrogen, profile.n, 60);
    const pScore = rangeScore(input.phosphorus, profile.p, 35);
    const kScore = rangeScore(input.potassium, profile.k, 45);
    const phScore = rangeScore(input.ph, profile.ph, 1.5);
    const rainScore = rangeScore(input.rainfall, profile.rainfall, 500);
    const tempScore = rangeScore(input.temperature, profile.temp, 9);

    const weighted =
      (soilMatch ? 1 : 0.35) * 0.22 +
      nScore * 0.12 +
      pScore * 0.1 +
      kScore * 0.1 +
      phScore * 0.16 +
      rainScore * 0.16 +
      tempScore * 0.14;

    const suitabilityPercent = Math.round(Math.min(99, Math.max(15, weighted * 100)));

    const strengths: string[] = [];
    const adjustments: string[] = [];

    if (soilMatch) strengths.push(`${input.soilType} soil matches well`);
    else adjustments.push(`prefers ${profile.soils.join(', ')} soils`);

    if (phScore >= 0.85) strengths.push(`soil pH (${input.ph}) is in the ideal range`);
    else adjustments.push(`target pH is ${profile.ph[0]}–${profile.ph[1]}`);

    if (rainScore >= 0.85) strengths.push(`rainfall (${input.rainfall} mm) aligns closely`);
    else adjustments.push(`typical moisture need is ${profile.rainfall[0]}–${profile.rainfall[1]} mm`);

    if (tempScore >= 0.85) strengths.push(`temperature (${input.temperature}°C) is favorable`);
    else adjustments.push(`optimal temperature is ${profile.temp[0]}–${profile.temp[1]}°C`);

    if (nScore < 0.7) {
      adjustments.push(
        input.nitrogen < profile.n[0]
          ? `nitrogen may need supplementation toward ${profile.n[0]}–${profile.n[1]} kg/ha`
          : `nitrogen is above typical range; avoid excess urea`
      );
    }

    const explanation = [
      strengths.length > 0 ? `Strong match: ${strengths.join('; ')}.` : '',
      adjustments.length > 0 ? `Consider: ${adjustments.join('; ')}.` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return {
      crop: profile.name,
      kannadaName: profile.kannadaName,
      season: profile.season,
      suitabilityPercent,
      factorScores: {
        soilTypeMatch: soilMatch,
        nitrogenScore: Math.round(nScore * 100),
        phosphorusScore: Math.round(pScore * 100),
        potassiumScore: Math.round(kScore * 100),
        phScore: Math.round(phScore * 100),
        rainfallScore: Math.round(rainScore * 100),
        temperatureScore: Math.round(tempScore * 100),
      },
      explanation,
      cultivation: profile.cultivation,
      irrigation: profile.irrigation,
      fertilizer: profile.fertilizer,
      sourceNote: profile.sourceNote,
    };
  });

  scored.sort((a, b) => b.suitabilityPercent - a.suitabilityPercent);

  return {
    methodology:
      'Transparent Agronomic Suitability Rule Engine (weighted interval matching over ICAR & Karnataka agricultural university reference ranges for soil type, pH, rainfall, temperature, and NPK). This does not use an unverified black-box ML claim.',
    disclaimer:
      'Always validate final seed selection and fertilizer dosage with your Soil Health Card and local Raitha Samparka Kendra (RSK) or Krishi Vigyan Kendra (KVK).',
    recommendations: scored.slice(0, 4),
  };
}
