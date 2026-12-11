export const PAKISTAN_CITY_PRESETS = [
  { name: 'Multan, Punjab', lat: 30.1575, lon: 71.5249, region: 'South Punjab' },
  { name: 'Faisalabad, Punjab', lat: 31.4504, lon: 73.135, region: 'Central Punjab' },
  { name: 'Bahawalpur, Punjab', lat: 29.3956, lon: 71.6836, region: 'South Punjab' },
  { name: 'Lahore, Punjab', lat: 31.5204, lon: 74.3587, region: 'Central Punjab' },
  { name: 'Sahiwal, Punjab', lat: 30.6682, lon: 73.1114, region: 'Central Punjab' },
  { name: 'Rahim Yar Khan, Punjab', lat: 28.4212, lon: 70.2989, region: 'South Punjab' },
  { name: 'Okara, Punjab', lat: 30.8138, lon: 73.4534, region: 'Central Punjab' },
  { name: 'Sargodha, Punjab', lat: 32.0836, lon: 72.6711, region: 'North Punjab' },
  { name: 'Gujranwala, Punjab', lat: 32.1877, lon: 74.1945, region: 'North Punjab' },
  { name: 'Hyderabad, Sindh', lat: 25.396, lon: 68.3578, region: 'Sindh' },
  { name: 'Sukkur, Sindh', lat: 27.7052, lon: 68.8574, region: 'Sindh' },
  { name: 'Peshawar, KP', lat: 34.0151, lon: 71.5249, region: 'KP' },
];

export const CROP_TYPES = [
  'Wheat',
  'Cotton',
  'Rice (Basmati)',
  'Maize (Corn)',
  'Sugarcane',
  'Potato',
  'Mango Orchard',
  'Citrus (Kinnow)',
  'Sunflower',
  'Vegetables',
];

export const GROWTH_STAGES = [
  'Seedling / Emergence',
  'Vegetative / Tillering',
  'Stem Elongation / Booting',
  'Flowering / Heading',
  'Boll / Grain Filling',
  'Maturity / Pre-Harvest',
];

export const COMMON_CHEMICALS = [
  { name: 'Azoxystrobin + Tebuconazole (Fungicide)', activeIngredient: 'Triazole + Strobilurin', defaultDosageMl: 250 },
  { name: 'Propiconazole 25% EC (Fungicide)', activeIngredient: 'Propiconazole (Triazole)', defaultDosageMl: 200 },
  { name: 'Imidacloprid 20% SL (Insecticide)', activeIngredient: 'Imidacloprid (Neonicotinoid)', defaultDosageMl: 150 },
  { name: 'Emamectin Benzoate 1.9% EC (Insecticide)', activeIngredient: 'Emamectin Benzoate (Avermectin)', defaultDosageMl: 200 },
  { name: 'Lambda-Cyhalothrin 2.5% EC (Insecticide)', activeIngredient: 'Lambda-Cyhalothrin (Pyrethroid)', defaultDosageMl: 250 },
  { name: 'Chlorantraniliprole 20% SC (Insecticide)', activeIngredient: 'Chlorantraniliprole (Diamide)', defaultDosageMl: 80 },
  { name: 'Clodinafop-Propargyl 15% WP (Herbicide)', activeIngredient: 'Clodinafop (ACCase Inhibitor)', defaultDosageMl: 160 },
  { name: 'Foliar NPK + Zinc Micronutrient', activeIngredient: 'Chelated Zn + NPK', defaultDosageMl: 300 },
];

export const DAILY_AI_LIMIT = 15;
