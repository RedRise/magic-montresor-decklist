export const SUPPORTED_FORMATS = ['standard', 'modern', 'pauper', 'legacy'] as const;
export type SupportedFormat = typeof SUPPORTED_FORMATS[number];

export const MTGGOLDFISH_FORMAT_SLUGS: Record<SupportedFormat, string> = {
  standard: 'standard',
  modern: 'modern',
  pauper: 'pauper',
  legacy: 'legacy'
};

export const MTGTOP8_FORMAT_CODES: Record<SupportedFormat, string> = {
  standard: 'ST',
  modern: 'MO',
  pauper: 'PAU',
  legacy: 'LE'
};

export const TIER_THRESHOLDS = {
  tier1: 0.05,
  tier2: 0.02
} as const;
