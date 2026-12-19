import type { LangCode } from '../data/langMeta';

export interface RegionDetectionResult {
  lang: LangCode;
  regionLabel: string;
  matched: boolean;
}

interface BoundingBox {
  label: string;
  lang: LangCode;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/**
 * 100% offline approximate state-level latitude/longitude bounding boxes
 * mapped strictly to the 10 supported LoanGuard languages.
 * Ordered more-specific first so coastal/border states resolve accurately.
 * Coordinates are processed purely in memory and never logged, stored, or sent anywhere.
 */
const REGION_BOXES: BoundingBox[] = [
  // Goa (excluded from Karnataka/Maharashtra coastal overlap)
  { label: 'Goa', lang: 'en', minLat: 14.89, maxLat: 15.80, minLng: 73.68, maxLng: 74.35 },

  // Kerala -> Malayalam (ml)
  { label: 'Kerala', lang: 'ml', minLat: 8.17, maxLat: 12.78, minLng: 74.85, maxLng: 76.45 },
  { label: 'Kerala', lang: 'ml', minLat: 8.17, maxLat: 10.60, minLng: 76.45, maxLng: 77.15 },

  // Karnataka -> Kannada (kn) (placed before Tamil Nadu to protect Bengaluru/Mysuru/Mangaluru)
  { label: 'Karnataka', lang: 'kn', minLat: 12.10, maxLat: 15.20, minLng: 74.05, maxLng: 77.82 },
  { label: 'Karnataka', lang: 'kn', minLat: 11.65, maxLat: 12.10, minLng: 76.10, maxLng: 77.25 },
  { label: 'Karnataka', lang: 'kn', minLat: 15.20, maxLat: 18.46, minLng: 74.35, maxLng: 77.55 },

  // Tamil Nadu -> Tamil (ta)
  { label: 'Tamil Nadu', lang: 'ta', minLat: 8.07, maxLat: 13.56, minLng: 76.23, maxLng: 80.35 },

  // Telangana & Andhra Pradesh -> Telugu (te)
  { label: 'Telangana', lang: 'te', minLat: 15.83, maxLat: 19.92, minLng: 77.24, maxLng: 81.32 },
  { label: 'Andhra Pradesh', lang: 'te', minLat: 12.62, maxLat: 19.16, minLng: 76.76, maxLng: 84.78 },

  // Gujarat -> Gujarati (gu) (placed before Maharashtra to protect Surat/Valsad/Vadodara)
  { label: 'Gujarat', lang: 'gu', minLat: 20.40, maxLat: 24.71, minLng: 68.18, maxLng: 74.20 },

  // Maharashtra -> Marathi (mr)
  { label: 'Maharashtra', lang: 'mr', minLat: 15.60, maxLat: 21.80, minLng: 72.65, maxLng: 80.90 },

  // Punjab -> Punjabi (pa)
  { label: 'Punjab', lang: 'pa', minLat: 29.53, maxLat: 32.51, minLng: 73.88, maxLng: 76.94 },

  // West Bengal -> Bengali (bn)
  { label: 'West Bengal', lang: 'bn', minLat: 21.52, maxLat: 27.22, minLng: 85.82, maxLng: 89.88 },

  // Delhi NCR & Hindi-belt states -> Hindi (hi)
  { label: 'Delhi NCR', lang: 'hi', minLat: 28.35, maxLat: 28.92, minLng: 76.80, maxLng: 77.45 },
  { label: 'Uttar Pradesh', lang: 'hi', minLat: 23.87, maxLat: 30.40, minLng: 77.09, maxLng: 84.63 },
  { label: 'Uttarakhand', lang: 'hi', minLat: 28.72, maxLat: 31.46, minLng: 77.57, maxLng: 81.04 },
  { label: 'Himachal Pradesh', lang: 'hi', minLat: 30.38, maxLat: 33.22, minLng: 75.59, maxLng: 79.01 },
  { label: 'Haryana', lang: 'hi', minLat: 27.65, maxLat: 30.93, minLng: 74.46, maxLng: 77.60 },
  { label: 'Rajasthan', lang: 'hi', minLat: 23.06, maxLat: 30.20, minLng: 69.48, maxLng: 77.25 },
  { label: 'Madhya Pradesh', lang: 'hi', minLat: 21.10, maxLat: 26.87, minLng: 74.03, maxLng: 82.81 },
  { label: 'Bihar', lang: 'hi', minLat: 24.28, maxLat: 27.52, minLng: 83.32, maxLng: 88.30 },
  { label: 'Jharkhand', lang: 'hi', minLat: 21.97, maxLat: 25.33, minLng: 83.32, maxLng: 87.95 },
  { label: 'Chhattisgarh', lang: 'hi', minLat: 17.78, maxLat: 24.10, minLng: 80.24, maxLng: 84.40 },
];

export function detectLanguageFromCoords(lat: number, lng: number): RegionDetectionResult {
  for (const box of REGION_BOXES) {
    if (lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng) {
      return {
        lang: box.lang,
        regionLabel: box.label,
        matched: true,
      };
    }
  }

  return {
    lang: 'en',
    regionLabel: 'Default region',
    matched: false,
  };
}
