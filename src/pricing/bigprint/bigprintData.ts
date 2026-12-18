// All 18 pricing tables from Bigprint ("bảng giá tổng hợp.pdf") & bigprint_pricing_spec_for_antigravity.md
// Currency: VND, all raw prices EXCLUDE 8% VAT.

export const BIGPRINT_VAT_RATE = 0.08;
export const BIGPRINT_A4_AREA_CM2 = 623.7; // 21 x 29.7 cm
export const BIGPRINT_LAMINATION_AREA_CM2 = 688; // 21.5 x 32 cm (Tr.10)

export type PrintMaterialGroup =
  | 'giay_decal_giay'
  | 'decal_bac_trong_nhua'
  | 'decal_vo'
  | 'in_phoi_phong_bi';

export interface DigitalPrintTier {
  min: number;
  max: number | null;
  giay_decal_giay: number;
  decal_bac_trong_nhua: number;
  decal_vo: number;
  in_phoi_phong_bi: number;
}

export const PAGE_01_DIGITAL_PRINT_TIERS: DigitalPrintTier[] = [
  { min: 1, max: 50, giay_decal_giay: 2000, decal_bac_trong_nhua: 3000, decal_vo: 4000, in_phoi_phong_bi: 2000 },
  { min: 51, max: 100, giay_decal_giay: 1800, decal_bac_trong_nhua: 2800, decal_vo: 3600, in_phoi_phong_bi: 2000 },
  { min: 101, max: 150, giay_decal_giay: 1700, decal_bac_trong_nhua: 2500, decal_vo: 2600, in_phoi_phong_bi: 1700 },
  { min: 151, max: 200, giay_decal_giay: 1600, decal_bac_trong_nhua: 2300, decal_vo: 2600, in_phoi_phong_bi: 1700 },
  { min: 201, max: 300, giay_decal_giay: 1300, decal_bac_trong_nhua: 2000, decal_vo: 2400, in_phoi_phong_bi: 1600 },
  { min: 301, max: 400, giay_decal_giay: 1200, decal_bac_trong_nhua: 1800, decal_vo: 2300, in_phoi_phong_bi: 1500 },
  { min: 401, max: 500, giay_decal_giay: 1100, decal_bac_trong_nhua: 1650, decal_vo: 2300, in_phoi_phong_bi: 1400 },
  { min: 501, max: 1000, giay_decal_giay: 1000, decal_bac_trong_nhua: 1500, decal_vo: 2100, in_phoi_phong_bi: 1300 },
  { min: 1001, max: 2000, giay_decal_giay: 900, decal_bac_trong_nhua: 1350, decal_vo: 1900, in_phoi_phong_bi: 1200 },
  { min: 2001, max: 6000, giay_decal_giay: 800, decal_bac_trong_nhua: 1200, decal_vo: 1700, in_phoi_phong_bi: 1100 },
  { min: 6001, max: 8000, giay_decal_giay: 780, decal_bac_trong_nhua: 1150, decal_vo: 1700, in_phoi_phong_bi: 1100 },
  { min: 8001, max: 15000, giay_decal_giay: 760, decal_bac_trong_nhua: 1050, decal_vo: 1500, in_phoi_phong_bi: 1000 },
  { min: 15001, max: null, giay_decal_giay: 750, decal_bac_trong_nhua: 1000, decal_vo: 1300, in_phoi_phong_bi: 900 },
];

export const SHEET_TO_A4_FACTORS = [
  { gt: 0, lte: 33, factor: 1.0 },
  { gt: 33, lte: 35, factor: 1.4 },
  { gt: 35, lte: 43, factor: 2.0 },
  { gt: 43, lte: 48, factor: 2.2 },
  { gt: 48, lte: 65, factor: 3.0 },
  { gt: 65, lte: 76, factor: 5.0 },
  { gt: 76, lte: 100, factor: 6.0 },
  { gt: 100, lte: 130, factor: 7.0 },
];

export const DECAL_FUJI_XEROX_SIZES = new Set(['33x39', '32x39', '26.5x48']);

export interface PaperStockItem {
  id: string;
  name: string;
  gsm: number;
  A4: number;
  A3: number;
  cutSheetsPerTayKey?: string;
}

export const PAGE_02_PAPER_STOCK: PaperStockItem[] = [
  { id: 'C100', name: 'Couche 100gsm (C100)', gsm: 100, A4: 250, A3: 500, cutSheetsPerTayKey: 'C100' },
  { id: 'C120', name: 'Couche 120gsm (C120)', gsm: 120, A4: 300, A3: 600, cutSheetsPerTayKey: 'C100' },
  { id: 'C150', name: 'Couche 150gsm (C150)', gsm: 150, A4: 350, A3: 700, cutSheetsPerTayKey: 'C150' },
  { id: 'C200', name: 'Couche 200gsm (C200)', gsm: 200, A4: 450, A3: 900, cutSheetsPerTayKey: 'C200' },
  { id: 'C250', name: 'Couche 250gsm (C250)', gsm: 250, A4: 600, A3: 1200, cutSheetsPerTayKey: 'C250' },
  { id: 'C300', name: 'Couche 300gsm (C300)', gsm: 300, A4: 700, A3: 1400, cutSheetsPerTayKey: 'C300' },
  { id: 'OFF80', name: 'Fort / Offset 80gsm (OFF80)', gsm: 80, A4: 200, A3: 400, cutSheetsPerTayKey: 'C100' },
  { id: 'OFF100', name: 'Fort / Offset 100gsm (OFF100)', gsm: 100, A4: 250, A3: 500, cutSheetsPerTayKey: 'C100' },
  { id: 'OFF120', name: 'Fort / Offset 120gsm (OFF120)', gsm: 120, A4: 300, A3: 600, cutSheetsPerTayKey: 'C150' },
  { id: 'OFF140', name: 'Fort / Offset 140gsm (OFF140)', gsm: 140, A4: 350, A3: 700, cutSheetsPerTayKey: 'C150' },
  { id: 'OFF200', name: 'Fort / Offset 200gsm (OFF200)', gsm: 200, A4: 550, A3: 1100, cutSheetsPerTayKey: 'C200' },
  { id: 'OFF250', name: 'Fort / Offset 250gsm (OFF250)', gsm: 250, A4: 650, A3: 1300, cutSheetsPerTayKey: 'C250' },
  { id: 'IVORY250', name: 'Ivory 250gsm (I250)', gsm: 250, A4: 700, A3: 1400, cutSheetsPerTayKey: 'I250' },
  { id: 'IVORY300', name: 'Ivory 300gsm (I300)', gsm: 300, A4: 850, A3: 1700, cutSheetsPerTayKey: 'I300' },
];

export const PAPER_SHEET_OPTIONS = [
  { key: '21x29.7', label: 'A4 (21 × 29.7 cm)', w: 21, h: 29.7 },
  { key: '21.5x32', label: '21.5 × 32 cm', w: 21.5, h: 32 },
  { key: '29.7x42', label: 'A3 (29.7 × 42 cm)', w: 29.7, h: 42 },
  { key: '32x43', label: '32 × 43 cm', w: 32, h: 43 },
  { key: '32x48', label: '32 × 48 cm', w: 32, h: 48 },
  { key: '33x65', label: '33 × 65 cm (Khổ dài)', w: 33, h: 65 },
  { key: '33x76', label: '33 × 76 cm (Khổ dài)', w: 33, h: 76 },
  { key: '33x100', label: '33 × 100 cm (Khổ dài)', w: 33, h: 100 },
  { key: '33x130', label: '33 × 130 cm (Tối đa)', w: 33, h: 130 },
] as const;

export type DecalTypeId =
  | 'decal_giay_LH'
  | 'decal_giay_oji'
  | 'decal_giay_AMZ_cham_do'
  | 'thiec_guong_trong'
  | 'nhua_pp_amz_cham_ghi'
  | 'bay_mau'
  | 'vo_gion_deo'
  | 'vo_koan_hao';

export interface DecalTypeMeta {
  id: DecalTypeId;
  name: string;
  printGroup: PrintMaterialGroup;
  availableSheets: string[];
  cutKey: string;
}

export const DECAL_TYPES: DecalTypeMeta[] = [
  {
    id: 'decal_giay_LH',
    name: 'Decal giấy LH',
    printGroup: 'giay_decal_giay',
    availableSheets: ['21.5x32', '32x35', '32x39', '26.5x48', '32x43', '32x48'],
    cutKey: 'DC_giay_LH',
  },
  {
    id: 'decal_giay_oji',
    name: 'Decal giấy Oji',
    printGroup: 'giay_decal_giay',
    availableSheets: ['21.5x32', '32x35', '32x39', '26.5x48', '32x43', '32x48'],
    cutKey: 'DC_giay_oji',
  },
  {
    id: 'decal_giay_AMZ_cham_do',
    name: 'Decal giấy AMZ chấm đỏ (chỉ sẵn 32×39)',
    printGroup: 'giay_decal_giay',
    availableSheets: ['32x39', '21.5x32', '32x35', '26.5x48', '32x43', '32x48'],
    cutKey: 'DC_AMZ_co_can',
  },
  {
    id: 'nhua_pp_amz_cham_ghi',
    name: 'Decal nhựa PP / AMZ chấm ghi',
    printGroup: 'decal_bac_trong_nhua',
    availableSheets: ['32x39', '26.5x48'],
    cutKey: 'DC_PP_cham_ghi',
  },
  {
    id: 'thiec_guong_trong',
    name: 'Decal thiếc / gương / trong',
    printGroup: 'decal_bac_trong_nhua',
    availableSheets: ['32x39'],
    cutKey: 'DC_PVC_khamis',
  },
  {
    id: 'bay_mau',
    name: 'Decal 7 màu (Hologram)',
    printGroup: 'decal_bac_trong_nhua',
    availableSheets: ['32x39'],
    cutKey: 'DC_PVC_khamis',
  },
  {
    id: 'vo_gion_deo',
    name: 'Decal vỡ giòn / vỡ dẻo',
    printGroup: 'decal_vo',
    availableSheets: ['26.5x32', '26.5x48'],
    cutKey: 'DC_PVC_khamis',
  },
  {
    id: 'vo_koan_hao',
    name: 'Decal vỡ Koan Hao',
    printGroup: 'decal_vo',
    availableSheets: ['26.5x32'],
    cutKey: 'DC_PVC_khamis',
  },
];

export const DECAL_SHEET_DIMS: Record<string, { w: number; h: number }> = {
  '21.5x32': { w: 21.5, h: 32 },
  '26.5x32': { w: 26.5, h: 32 },
  '32x35': { w: 32, h: 35 },
  '32x39': { w: 32, h: 39 },
  '32x43': { w: 32, h: 43 },
  '32x48': { w: 32, h: 48 },
  '26.5x48': { w: 26.5, h: 48 },
};

export const PAPER_DECAL_STOCK_PRICES: Record<string, number> = {
  '21.5x32': 1000,
  '32x35': 1600,
  '32x39': 1850,
  '32x43': 2000,
  '32x48': 2400,
  '26.5x48': 1850,
};

export const SPECIAL_DECAL_STOCK_TIERS = [
  { min: 1, max: 50, thiec_guong_trong: 3800, nhua_pp_amz_cham_ghi: 3800, bay_mau: 5300, 'vo_gion_deo_26.5x32': 8000, 'vo_gion_deo_26.5x48': 12000, vo_koan_hao: 14000 },
  { min: 51, max: 100, thiec_guong_trong: 3600, nhua_pp_amz_cham_ghi: 3600, bay_mau: 5100, 'vo_gion_deo_26.5x32': 7800, 'vo_gion_deo_26.5x48': 11700, vo_koan_hao: 14000 },
  { min: 101, max: 200, thiec_guong_trong: 3400, nhua_pp_amz_cham_ghi: 3400, bay_mau: 4900, 'vo_gion_deo_26.5x32': 7600, 'vo_gion_deo_26.5x48': 11400, vo_koan_hao: 13800 },
  { min: 201, max: 300, thiec_guong_trong: 3200, nhua_pp_amz_cham_ghi: 3200, bay_mau: 4700, 'vo_gion_deo_26.5x32': 7400, 'vo_gion_deo_26.5x48': 11100, vo_koan_hao: 13600 },
  { min: 301, max: null, thiec_guong_trong: 3000, nhua_pp_amz_cham_ghi: 3000, bay_mau: 4500, 'vo_gion_deo_26.5x32': 7200, 'vo_gion_deo_26.5x48': 11000, vo_koan_hao: 13500 },
];

export type EnvelopeSizeId = 'A6_off120' | 'A5_off120' | 'A4_off140';

export const PAGE_04_ENVELOPE_BLANKS: Record<
  EnvelopeSizeId,
  { name: string; a4FactorPerSide: number; tiers: { min: number; max: number | null; price: number; anomaly?: string }[] }
> = {
  A6_off120: {
    name: 'Phôi phong bì A6 (12×22 cm - giấy OFF120)',
    a4FactorPerSide: 1.0,
    tiers: [
      { min: 1, max: 150, price: 589 },
      { min: 151, max: 300, price: 580 },
      { min: 301, max: null, price: 570 },
    ],
  },
  A5_off120: {
    name: 'Phôi phong bì A5 (16×23 cm - giấy OFF120)',
    a4FactorPerSide: 1.0,
    tiers: [
      { min: 1, max: 100, price: 715, anomaly: 'OVERLAP_AT_100' },
      { min: 100, max: 300, price: 710, anomaly: 'OVERLAP_AT_100' },
      { min: 301, max: null, price: 700 },
    ],
  },
  A4_off140: {
    name: 'Phôi phong bì A4 (25×34 cm - giấy OFF140)',
    a4FactorPerSide: 2.0,
    tiers: [
      { min: 1, max: 50, price: 1690 },
      { min: 51, max: 200, price: 1550 },
      { min: 201, max: null, price: 1450 },
    ],
  },
};

export const PAGE_05_DIECUT_PAPER_KTS_TIERS = [
  { min: 1, max: 5, '32x43': 8000, '32x48': 8000, anomaly: 'OVERLAP_AT_5' },
  { min: 5, max: 10, '32x43': 5000, '32x48': 5000, anomaly: 'OVERLAP_AT_5' },
  { min: 11, max: 20, '32x43': 4000, '32x48': 4200 },
  { min: 21, max: 30, '32x43': 3500, '32x48': 3700 },
  { min: 31, max: 50, '32x43': 3300, '32x48': 3500 },
  { min: 51, max: 100, '32x43': 3000, '32x48': 3200 },
  { min: 101, max: 150, '32x43': 2800, '32x48': 3000 },
  { min: 151, max: null, '32x43': 2500, '32x48': 2800 },
];

export const PAGE_06_DIECUT_DECAL_TABLE1 = [
  { min: 1, max: 300, 'lte_26.5x32': 1500, '32x43': 2000, '32x35': 1650, '26.5x48': 1850 },
  { min: 301, max: 500, 'lte_26.5x32': 1380, '32x43': 1890, '32x35': 1550, '26.5x48': 1750 },
  { min: 501, max: 1000, 'lte_26.5x32': 1280, '32x43': 1850, '32x35': 1520, '26.5x48': 1700 },
  { min: 1001, max: 2000, 'lte_26.5x32': 1180, '32x43': 1780, '32x35': 1480, '26.5x48': 1650 },
  { min: 2001, max: 3000, 'lte_26.5x32': 1080, '32x43': 1680, '32x35': 1380, '26.5x48': 1545 },
  { min: 3001, max: 5000, 'lte_26.5x32': 1000, '32x43': 1580, '32x35': 1300, '26.5x48': 1453 },
  { min: 5001, max: null, 'lte_26.5x32': 800, '32x43': 1500, '32x35': 1200, '26.5x48': 1380 },
];

export const PAGE_07_DIECUT_DECAL_TABLE2 = [
  { min: 1, max: 5, prices: [5000, 5500, 6000, 8000, 8000, 8000, 10000] },
  { min: 6, max: 10, prices: [4000, 4500, 5000, 6500, 7500, 8000, 9000] },
  { min: 11, max: 20, prices: [3500, 4000, 4500, 5000, 7000, 8000, 8000] },
  { min: 21, max: 30, prices: [3000, 3500, 4000, 4500, 5500, 6000, 6500] },
  { min: 31, max: 50, prices: [2800, 3300, 3500, 4000, 4000, 6000, 6500] },
  { min: 51, max: 100, prices: [2600, 2800, 3300, 3500, 4000, 5500, 6000] },
  { min: 101, max: 150, prices: [2500, 2600, 3000, 3300, 3500, 3800, 4000] },
  { min: 151, max: 200, prices: [2500, 2500, 3000, 3300, 3500, 3800, 4000] },
  { min: 201, max: 250, prices: [2500, 2500, 2800, 3300, 3500, 3800, 3800] },
  { min: 251, max: 300, prices: [2300, 2500, 2800, 3000, 3300, 3500, 3800] },
  { min: 301, max: 500, prices: [2200, 2500, 2600, 2800, 3000, 3000, 3500] },
  { min: 501, max: 10000, prices: [2000, 2500, 2500, 2500, 3000, 3000, 3000] },
  { min: 10001, max: null, prices: [1500, 2000, 2500, 2500, 2800, 2800, 3000] },
];

export const PAGE_08_TAPE_GLOSS_TIERS = [
  { min: 1, max: 100, '21.5x32': 1000, '26.5x32': 1200, '26.5x48': 1850, '32x39': 1850, '32x43': 2000, '32x48': 2200 },
  { min: 101, max: 150, '21.5x32': 900, '26.5x32': 1100, '26.5x48': 1670, '32x39': 1670, '32x43': 1800, '32x48': 1980 },
  { min: 151, max: 200, '21.5x32': 850, '26.5x32': 1050, '26.5x48': 1600, '32x39': 1600, '32x43': 1700, '32x48': 1870 },
  { min: 201, max: 300, '21.5x32': 800, '26.5x32': 1000, '26.5x48': 1480, '32x39': 1480, '32x43': 1600, '32x48': 1760 },
  { min: 301, max: 500, '21.5x32': 760, '26.5x32': 950, '26.5x48': 1400, '32x39': 1400, '32x43': 1520, '32x48': 1670 },
  { min: 501, max: 700, '21.5x32': 730, '26.5x32': 900, '26.5x48': 1350, '32x39': 1350, '32x43': 1460, '32x48': 1600 },
  { min: 701, max: 1000, '21.5x32': 700, '26.5x32': 850, '26.5x48': 1300, '32x39': 1300, '32x43': 1400, '32x48': 1550 },
  { min: 1001, max: null, '21.5x32': 680, '26.5x32': 830, '26.5x48': 1250, '32x39': 1250, '32x43': 1360, '32x48': 1500 },
];

export const PAGE_09_TAPE_MATTE_TIERS = [
  { min: 1, max: 100, '21.5x32': 2000, '26.5x32': 2450, '26.5x48': 3700, '32x39': 3600, '32x43': 4000, '32x48': 4450 },
  { min: 101, max: 150, '21.5x32': 1800, '26.5x32': 2200, '26.5x48': 3350, '32x39': 3300, '32x43': 3600, '32x48': 4000 },
  { min: 151, max: 200, '21.5x32': 1700, '26.5x32': 2100, '26.5x48': 3150, '32x39': 3100, '32x43': 3400, '32x48': 3780 },
  { min: 201, max: 300, '21.5x32': 1600, '26.5x32': 1950, '26.5x48': 3000, '32x39': 3000, '32x43': 3200, '32x48': 3580 },
  { min: 301, max: 500, '21.5x32': 1550, '26.5x32': 1900, '26.5x48': 2900, '32x39': 2800, '32x43': 3100, '32x48': 3450 },
  { min: 501, max: 700, '21.5x32': 1500, '26.5x32': 1850, '26.5x48': 2800, '32x39': 2700, '32x43': 3000, '32x48': 3300 },
  { min: 701, max: 1000, '21.5x32': 1450, '26.5x32': 1750, '26.5x48': 2700, '32x39': 2600, '32x43': 2900, '32x48': 3200 },
  { min: 1001, max: 2000, '21.5x32': 1400, '26.5x32': 1700, '26.5x48': 2600, '32x39': 2500, '32x43': 2800, '32x48': 3100 },
  { min: 2001, max: 3000, '21.5x32': 1350, '26.5x32': 1650, '26.5x48': 2500, '32x39': 2450, '32x43': 2700, '32x48': 3000 },
  { min: 3001, max: null, '21.5x32': 1300, '26.5x32': 1600, '26.5x48': 2400, '32x39': 2400, '32x43': 2600, '32x48': 2850 },
];

export const PAGE_11_AND_18_HOLE_PUNCH_TIERS = [
  { min: 1, max: 100, thuong_unit: 100, thuong_min: 8000, boi_unit: 100, boi_min: 8000 },
  { min: 101, max: 200, thuong_unit: 80, thuong_min: 10000, boi_unit: 90, boi_min: 10000 },
  { min: 201, max: 300, thuong_unit: 75, thuong_min: 16000, boi_unit: 85, boi_min: 20000 },
  { min: 301, max: 400, thuong_unit: 70, thuong_min: 23000, boi_unit: 80, boi_min: 25000 },
  { min: 401, max: 500, thuong_unit: 60, thuong_min: 28000, boi_unit: 75, boi_min: 35000 },
  { min: 501, max: 1000, thuong_unit: 40, thuong_min: 30000, boi_unit: 50, boi_min: 38000 },
  { min: 1001, max: 2000, thuong_unit: 30, thuong_min: 40000, boi_unit: 40, boi_min: 50000 },
  { min: 2001, max: 3000, thuong_unit: 25, thuong_min: 60000, boi_unit: 30, boi_min: 80000 },
  { min: 3001, max: 4000, thuong_unit: 20, thuong_min: 75000, boi_unit: 25, boi_min: 90000 },
  { min: 4001, max: 5000, thuong_unit: 18, thuong_min: 80000, boi_unit: 20, boi_min: 100000 },
  { min: 5001, max: 6000, thuong_unit: 15, thuong_min: 90000, boi_unit: 18, boi_min: 100000 },
  { min: 6001, max: 60000, thuong_unit: 10, thuong_min: 90000, boi_unit: 14, boi_min: 110000 },
  { min: 60001, max: null, thuong_unit: 8, thuong_min: 600000, boi_unit: 12, boi_min: 800000 },
];

export const PAGE_12_SHEETS_PER_TAY: Record<string, number> = {
  C100: 900,
  C150: 600,
  C200: 450,
  C250: 350,
  C300: 300,
  C350: 250,
  I230: 300,
  I250: 350,
  I300: 250,
  I300_boi_doi: 100,
  C300_boi_doi: 150,
  I250_boi_doi: 150,
  DC_giay_LH: 200,
  DC_giay_oji: 200,
  DC_PP_cham_ghi: 200,
  DC_AMZ_co_can: 200,
  DC_PVC_khamis: 100,
  DC_AMZ_khong_can: 100,
  DC_kt_1_chieu_lt_5cm: 100,
  DC_vien_manh: 100,
};

export const PAGE_13_GLUE_BINDING_TIERS = [
  { min: 1, max: 1, price: 40000 },
  { min: 2, max: 2, price: 30000 },
  { min: 3, max: 3, price: 25000 },
  { min: 4, max: 6, price: 18000 },
  { min: 7, max: 8, price: 15000 },
  { min: 9, max: 10, price: 10000 },
  { min: 11, max: 20, price: 8000 },
  { min: 21, max: 30, price: 7500 },
  { min: 31, max: 50, price: 7000 },
  { min: 51, max: 70, price: 6500 },
  { min: 71, max: 100, price: 6000 },
  { min: 101, max: 150, price: 5500 },
  { min: 151, max: 200, price: 6000, anomaly: 'PRICE_REVERSAL_HIGHER_THAN_101_150' },
  { min: 201, max: 300, price: 4000 },
  { min: 301, max: 400, price: 3900 },
  { min: 401, max: 500, price: 3800 },
  { min: 501, max: 600, price: 3700 },
  { min: 601, max: 700, price: 3600 },
  { min: 701, max: 800, price: 3500 },
  { min: 801, max: 900, price: 3400 },
  { min: 901, max: null, price: 3300 },
];

export const PAGE_13_STAPLE_BINDING_TIERS = [
  { min: 1, max: 1, price: 15000 },
  { min: 2, max: 3, price: 10000 },
  { min: 4, max: 10, price: 8000 },
  { min: 11, max: 20, price: 6000 },
  { min: 21, max: 40, price: 5500 },
  { min: 41, max: 50, price: 4000 },
  { min: 51, max: 60, price: 3000 },
  { min: 61, max: 100, price: 2800 },
  { min: 101, max: 120, price: 2000 },
  { min: 121, max: 150, price: 1900 },
  { min: 151, max: 200, price: 1800 },
  { min: 201, max: 300, price: 1500 },
  { min: 301, max: 400, price: 1300 },
  { min: 401, max: 500, price: 1000 },
  { min: 501, max: null, price: 900 },
];

export const PAGE_14_SPIRAL_BINDING_TIERS = [
  { min: 1, max: 5, price: 10000 },
  { min: 6, max: 10, price: 9000 },
  { min: 11, max: 50, price: 8000 },
  { min: 51, max: 100, price: 7000, anomaly: 'OVERLAP_AT_100' },
  { min: 100, max: 200, price: 8000, anomaly: 'OVERLAP_AT_100_AND_PRICE_REVERSAL' },
  { min: 301, max: null, price: 5000 },
];

export const PAGE_15_CREASING_TIERS = [
  { min: 1, max: 2, lte_65: 3000, gt_65_80: 10000, gt_80: 15000 },
  { min: 3, max: 5, lte_65: 1800, gt_65_80: 5000, gt_80: 8000 },
  { min: 6, max: 10, lte_65: 1500, gt_65_80: 3000, gt_80: 6000 },
  { min: 11, max: 30, lte_65: 1300, gt_65_80: 2000, gt_80: 4000 },
  { min: 31, max: 50, lte_65: 1000, gt_65_80: 1800, gt_80: 3000 },
  { min: 51, max: 70, lte_65: 850, gt_65_80: 1600, gt_80: 2500 },
  { min: 71, max: 100, lte_65: 700, gt_65_80: 1500, gt_80: 2000 },
  { min: 101, max: 150, lte_65: 650, gt_65_80: 1400, gt_80: 1900 },
  { min: 151, max: 200, lte_65: 600, gt_65_80: 1300, gt_80: 1800 },
  { min: 201, max: 250, lte_65: 550, gt_65_80: 1200, gt_80: 1700 },
  { min: 251, max: 300, lte_65: 500, gt_65_80: 1100, gt_80: 1600 },
  { min: 301, max: 350, lte_65: 450, gt_65_80: 1000, gt_80: 1500 },
  { min: 351, max: 400, lte_65: 400, gt_65_80: 800, gt_80: 1300 },
  { min: 401, max: 500, lte_65: 350, gt_65_80: 800, gt_80: 1250 },
  { min: 501, max: null, lte_65: 300, gt_65_80: 800, gt_80: 1200 },
];

export const PAGE_16_VARIABLE_DATA_TIERS = [
  { min: 1, max: 1000, so_nhay_1: 30000, so_nhay_2: 50000, qr_1: 50000, qr_2: 80000 },
  { min: 1001, max: 5000, so_nhay_1: 60000, so_nhay_2: 100000, qr_1: 100000, qr_2: 130000 },
  { min: 5001, max: 10000, so_nhay_1: 100000, so_nhay_2: 120000, qr_1: 120000, qr_2: 150000 },
  { min: 10001, max: 30000, so_nhay_1: 130000, so_nhay_2: 150000, qr_1: 150000, qr_2: 180000 },
  { min: 30001, max: 50000, so_nhay_1: 250000, so_nhay_2: 300000, qr_1: 300000, qr_2: 350000 },
  { min: 50001, max: 100000, so_nhay_1: 300000, so_nhay_2: 500000, qr_1: 500000, qr_2: 550000 },
];

export const PAGE_17_MOUNTING_DIGITAL_TIERS = [
  { min: 1, max: 10, gap_doi: 20000, boi_3_lop: 25000, '2_manh_roi': 25000 },
  { min: 11, max: 30, gap_doi: 30000, boi_3_lop: 35000, '2_manh_roi': 35000 },
  { min: 31, max: 50, gap_doi: 45000, boi_3_lop: 50000, '2_manh_roi': 50000 },
  { min: 51, max: 100, gap_doi: 70000, boi_3_lop: 80000, '2_manh_roi': 80000 },
  { min: 101, max: 200, gap_doi: 100000, boi_3_lop: 110000, '2_manh_roi': 110000 },
  { min: 201, max: 300, gap_doi: 150000, boi_3_lop: 160000, '2_manh_roi': 160000 },
];
