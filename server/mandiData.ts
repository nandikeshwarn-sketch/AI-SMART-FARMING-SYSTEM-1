export const KARNATAKA_DISTRICTS = [
  'Bagalkot',
  'Ballari',
  'Belagavi',
  'Bengaluru',
  'Bengaluru Rural',
  'Bidar',
  'Chamarajanagar',
  'Chikkaballapur',
  'Chikkamagaluru',
  'Chitradurga',
  'Dakshina Kannada',
  'Davanagere',
  'Dharwad',
  'Gadag',
  'Hassan',
  'Haveri',
  'Kalaburagi',
  'Kodagu',
  'Kolar',
  'Koppal',
  'Mandya',
  'Mysuru',
  'Raichur',
  'Ramanagara',
  'Shivamogga',
  'Tumakuru',
  'Udupi',
  'Uttara Kannada',
  'Vijayapura',
  'Yadgir',
];

export const INDIAN_STATES = [
  'Karnataka',
  'Andhra Pradesh',
  'Kerala',
  'Maharashtra',
  'Tamil Nadu',
  'Telangana',
  'Gujarat',
  'Madhya Pradesh',
  'Punjab',
  'Rajasthan',
  'Uttar Pradesh',
];

export const COMMON_COMMODITIES = [
  'Arecanut',
  'Banana',
  'Bengal Gram (Gram)',
  'Black Pepper',
  'Chilli',
  'Coconut',
  'Coffee',
  'Cotton',
  'Garlic',
  'Ginger',
  'Groundnut',
  'Jowar(Sorghum)',
  'Maize',
  'Onion',
  'Paddy(Dhan)(Common)',
  'Potato',
  'Ragi (Finger Millet)',
  'Rice',
  'Soyabean',
  'Sunflower',
  'Tomato',
  'Turmeric',
  'Arhar (Tur/Red Gram)',
];

export interface MandiRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
}

export async function fetchAgmarknetPrices(params: {
  state: string;
  district?: string;
  market?: string;
  commodity?: string;
  apiKey: string;
}): Promise<{
  configured: boolean;
  records: MandiRecord[];
  source: string;
  updatedAt: string;
  error?: string;
}> {
  if (!params.apiKey) {
    return {
      configured: false,
      records: [],
      source: 'Agmarknet / data.gov.in Open Government Data API',
      updatedAt: new Date().toISOString(),
      error:
        'Live Agmarknet prices require a DATA_GOV_API_KEY configured on the server. Static or fabricated prices are not shown.',
    };
  }

  const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
  url.searchParams.set('api-key', params.apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '100');
  if (params.state) url.searchParams.set('filters[state]', params.state);
  if (params.district) url.searchParams.set('filters[district]', params.district);
  if (params.market) url.searchParams.set('filters[market]', params.market);
  if (params.commodity) url.searchParams.set('filters[commodity]', params.commodity);

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Agmarknet API returned HTTP ${response.status}. Check DATA_GOV_API_KEY or retry later.`);
  }

  const payload = (await response.json()) as {
    records?: Array<Record<string, string>>;
    updated_date?: string;
    message?: string;
  };

  const records: MandiRecord[] = (payload.records || []).map((r) => ({
    state: r.state || '',
    district: r.district || '',
    market: r.market || '',
    commodity: r.commodity || '',
    variety: r.variety || '',
    grade: r.grade || '',
    arrivalDate: r.arrival_date || '',
    minPrice: r.min_price ? Number(r.min_price) : null,
    maxPrice: r.max_price ? Number(r.max_price) : null,
    modalPrice: r.modal_price ? Number(r.modal_price) : null,
  }));

  return {
    configured: true,
    records,
    source: 'Agmarknet via data.gov.in Open Government Data API',
    updatedAt: payload.updated_date || new Date().toISOString(),
  };
}
