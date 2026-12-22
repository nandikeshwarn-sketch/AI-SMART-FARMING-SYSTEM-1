export interface GovernmentScheme {
  id: string;
  name: string;
  authority: 'Government of India' | 'Government of Karnataka';
  category: 'Income Support' | 'Crop Insurance' | 'Soil & Inputs' | 'Irrigation' | 'Market Access' | 'Credit & Machinery';
  description: string;
  eligibility: string;
  benefits: string;
  applicationProcess: string;
  officialUrl: string;
  verificationStatus: 'Verified official portal' | 'Verify latest circular on portal';
}

export const GOVERNMENT_SCHEMES: GovernmentScheme[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    authority: 'Government of India',
    category: 'Income Support',
    description:
      'Direct income support scheme providing financial assistance to landholding farmer families across India through Direct Benefit Transfer (DBT).',
    eligibility:
      'All landholding farmer families with cultivable land recorded in state land records, subject to statutory exclusion criteria published on the official portal.',
    benefits:
      'Financial benefit of ₹6,000 per year transferred in three equal four-monthly installments of ₹2,000 directly into Aadhaar-seeded bank accounts.',
    applicationProcess:
      'Apply online via the PM-KISAN portal (New Farmer Registration), through Common Service Centres (CSC), or via State Nodal/Agriculture officers with e-KYC and land records.',
    officialUrl: 'https://pmkisan.gov.in/',
    verificationStatus: 'Verified official portal',
  },
  {
    id: 'pmfby',
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    authority: 'Government of India',
    category: 'Crop Insurance',
    description:
      'Government-sponsored crop insurance scheme offering protection against yield losses caused by non-preventable natural risks from pre-sowing to post-harvest.',
    eligibility:
      'Farmers (including sharecroppers and tenant farmers) growing notified crops in notified areas during Kharif or Rabi seasons.',
    benefits:
      'Actuarial risk coverage with capped farmer premium shares: 2% for Kharif food/oilseed crops, 1.5% for Rabi food/oilseed crops, and 5% for annual commercial/horticultural crops (confirm current season notification on portal).',
    applicationProcess:
      'Enroll through the PMFBY portal, participating bank branches, CSCs, or Karnataka Samrakshane portal before seasonal cut-off dates.',
    officialUrl: 'https://pmfby.gov.in/',
    verificationStatus: 'Verified official portal',
  },
  {
    id: 'soil-health-card',
    name: 'Soil Health Card (SHC) Scheme',
    authority: 'Government of India',
    category: 'Soil & Inputs',
    description:
      'Provides farmers with soil nutrient status reports covering macro-nutrients (N, P, K), secondary/micro-nutrients, pH, EC, and organic carbon along with crop-wise fertilizer guidance.',
    eligibility:
      'All farmers can obtain soil testing through state soil testing laboratories, Krishi Vigyan Kendras (KVKs), or Raitha Samparka Kendras (RSKs).',
    benefits:
      'Crop-specific fertilizer recommendations to optimize input costs and protect long-term soil fertility.',
    applicationProcess:
      'Contact the nearest Raitha Samparka Kendra / soil testing lab or view issued cards online at the official Soil Health Card portal.',
    officialUrl: 'https://soilhealth.dac.gov.in/',
    verificationStatus: 'Verified official portal',
  },
  {
    id: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    authority: 'Government of India',
    category: 'Market Access',
    description:
      'Pan-India electronic trading portal networking existing APMC mandis to create a unified national market for agricultural commodities with transparent bidding.',
    eligibility:
      'Farmers registered with e-NAM-integrated APMC mandis can list produce for transparent electronic auction.',
    benefits:
      'Wider buyer reach, transparent digital price discovery, assaying support, and direct bank payment settlement as per mandi norms.',
    applicationProcess:
      'Register online at the official e-NAM portal or at a participating APMC mandi facilitation desk with ID, bank passbook, and mobile number.',
    officialUrl: 'https://www.enam.gov.in/',
    verificationStatus: 'Verified official portal',
  },
  {
    id: 'raitha-mitra',
    name: 'Karnataka Department of Agriculture — Raitha Mitra',
    authority: 'Government of Karnataka',
    category: 'Soil & Inputs',
    description:
      'Official Karnataka state agriculture portal providing access to Raitha Samparka Kendra services, seasonal sowing guidance, seed availability, Krishi Bhagya, and farm mechanization updates.',
    eligibility:
      'Karnataka farmers registered under FRUITS (Farmer Registration and Unified Beneficiary Information System). Check individual scheme circulars for crop/land criteria.',
    benefits:
      'Centralized access to state agriculture advisories, certified seed distribution notices, farm pond/drip notifications, and subsidy updates.',
    applicationProcess:
      'Check active notifications on Raitha Mitra portal and apply via FRUITS ID at your local Raitha Samparka Kendra (RSK).',
    officialUrl: 'https://raitamitra.karnataka.gov.in/',
    verificationStatus: 'Verify latest circular on portal',
  },
  {
    id: 'fruits-karnataka',
    name: 'FRUITS Karnataka (Unified Farmer Registration)',
    authority: 'Government of Karnataka',
    category: 'Income Support',
    description:
      'Single-window digital farmer registry assigning a unique FID (Farmer ID) linking landholding details for state and central agricultural benefit delivery in Karnataka.',
    eligibility:
      'Farmers owning or cultivating agricultural land in Karnataka.',
    benefits:
      'Eliminates repeated document submission across multiple Karnataka agriculture, horticulture, and crop insurance schemes.',
    applicationProcess:
      'Register online through the FRUITS portal or visit the nearest RSK / Nadakacheri / Grama One centre with RTC/Pahani and Aadhaar.',
    officialUrl: 'https://fruits.karnataka.gov.in/',
    verificationStatus: 'Verified official portal',
  },
  {
    id: 'pmksy',
    name: 'PMKSY — Per Drop More Crop (Micro Irrigation)',
    authority: 'Government of India',
    category: 'Irrigation',
    description:
      'Supports water-use efficiency at the farm level through drip and sprinkler micro-irrigation systems.',
    eligibility:
      'Eligible landholding farmers adopting micro-irrigation; subsidy percentages depend on farmer category (Small/Marginal vs. Others) and state top-up guidelines.',
    benefits:
      'Financial assistance toward approved drip and sprinkler irrigation installations. Confirm exact Karnataka subsidy rates on the official portal or district horticulture/agriculture office.',
    applicationProcess:
      'Apply through the state agriculture/horticulture department portal or Raitha Samparka Kendra using FRUITS ID and land documents.',
    officialUrl: 'https://pmksy.gov.in/',
    verificationStatus: 'Verify latest circular on portal',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC)',
    authority: 'Government of India',
    category: 'Credit & Machinery',
    description:
      'Institutional credit facility providing timely short-term working capital loans for crop cultivation, post-harvest expenses, and allied agricultural needs.',
    eligibility:
      'Owner cultivators, tenant farmers, oral lessees, sharecroppers, and Self-Help Groups / Joint Liability Groups engaged in agriculture and allied activities.',
    benefits:
      'Revolving credit limit linked to cropping pattern and scale of finance, with government interest subvention terms updated periodically by RBI/GoI.',
    applicationProcess:
      'Apply at commercial, cooperative, or regional rural banks with land records, crop details, and identity documents, or via the official portal links.',
    officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    verificationStatus: 'Verify latest circular on portal',
  },
];
