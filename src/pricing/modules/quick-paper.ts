import {
  PAGE_02_PAPER_STOCK,
  PAPER_SHEET_OPTIONS,
} from '../bigprint/bigprintData';
import {
  applyVatAndMargin,
  calcCreasingCost,
  calcCuttingCost,
  calcDigitalPrintCost,
  calcLaminationCost,
  calcMountingCost,
  calcPaperKtsDiecutCost,
  calcTagHolePunchCost,
  calcVariableDataCost,
  computeBigprintLayout,
  getPaperSheetPrice,
  getSheetToA4Factor,
  type LaminationMode,
  type MarginConfig,
  type MountingType,
  type VariableDataType,
} from '../bigprint/bigprintHelpers';
import type { PricingContext, QuoteAlternative, QuoteResult } from '../types';

export interface QuickPaperInput {
  quantity: number;
  widthCm: number;
  heightCm: number;
  materialId: string;
  sideCount: 1 | 2;
  sheetSize?: string; // 'auto' | key from PAPER_SHEET_OPTIONS
  laminationMode?: LaminationMode;
  laminationSides?: 1 | 2;
  finishingMethod?: 'none' | 'cut' | 'kts_diecut';
  handLineScore?: boolean;
  weedSmallLabel?: boolean;
  holePunch?: 'none' | 'thuong' | 'boi';
  creasingLines?: number;
  mountingType?: MountingType;
  mountingPerforationPasses?: number;
  variableDataType?: VariableDataType;
  variableDataOwnCut?: boolean;
  marginConfig?: MarginConfig;
  // Legacy optional fields kept for call compatibility
  laminate?: boolean;
  cut?: boolean;
  drill?: boolean;
  finishingType?: string;
}

const LEGACY_PAPER_MAP: Record<string, string> = {
  'C300 thường': 'C300',
  'C300 pindo': 'C300',
  'C350 pindo': 'C300',
  'I300': 'IVORY300',
  'I250': 'IVORY250',
  'I210': 'IVORY250',
};

function resolvePaperMeta(materialId: string) {
  const normalized = LEGACY_PAPER_MAP[materialId] || materialId;
  const found = PAGE_02_PAPER_STOCK.find(
    p => p.id.toLowerCase() === normalized.toLowerCase() || p.name.toLowerCase() === normalized.toLowerCase()
  );
  if (!found) {
    throw new Error(`Không tìm thấy loại giấy Bigprint: ${materialId}`);
  }
  return found;
}

function evaluateSheet(
  input: QuickPaperInput,
  paper: ReturnType<typeof resolvePaperMeta>,
  sheetOpt: (typeof PAPER_SHEET_OPTIONS)[number],
  marginConfig: MarginConfig
): { alternative: QuoteAlternative; warnings: string[]; vatAmount: number; costTotalIncVat: number; costUnitIncVat: number; marginRate: number } | null {
  const layout = computeBigprintLayout(sheetOpt.w, sheetOpt.h, input.widthCm, input.heightCm);
  if (!layout) return null;

  const warnings: string[] = [];
  const sheets = Math.ceil(input.quantity / layout.itemsPerSheet);
  const a4Factor = getSheetToA4Factor(sheetOpt.w, sheetOpt.h, false, sheetOpt.key);
  const totalA4Pages = sheets * a4Factor * input.sideCount;

  // Paper cost + mounting extra paper layers if applicable
  const mountingType: MountingType = input.mountingType || 'none';
  let paperMultiplier = 1;
  if (mountingType === '2_manh_roi') paperMultiplier = 2;
  else if (mountingType === 'boi_3_lop') paperMultiplier = 1.5;

  const sheetUnitPrice = getPaperSheetPrice(paper.id, sheetOpt.w, sheetOpt.h);
  const basePaperCost = Math.round(sheets * sheetUnitPrice);
  const extraMountPaperCost = Math.round(sheets * (paperMultiplier - 1) * sheetUnitPrice);

  // Digital print cost (non-progressive)
  const printInfo = calcDigitalPrintCost(totalA4Pages, 'giay_decal_giay', warnings);

  // Lamination
  const lamMode: LaminationMode =
    input.laminationMode ?? (input.laminate ? 'thermal_matte' : 'none');
  const lamSides: 1 | 2 = input.laminationSides ?? input.sideCount;
  const lamInfo = calcLaminationCost({
    mode: lamMode,
    sideCount: lamSides,
    sheets,
    sheetW: sheetOpt.w,
    sheetH: sheetOpt.h,
    sheetKey: sheetOpt.key,
    isDecal: false,
    warnings,
  });

  // Finishing: Cut vs KTS Diecut vs None
  let finishingMethod: 'none' | 'cut' | 'kts_diecut' = input.finishingMethod || 'cut';
  if (!input.finishingMethod && input.finishingType) {
    if (input.finishingType === 'laser_diecut' || input.finishingType === 'mold_diecut') {
      finishingMethod = 'kts_diecut';
    } else if (input.finishingType === 'cut' || input.cut) {
      finishingMethod = 'cut';
    }
  }

  let cutInfo = { total: 0, tayCount: 0, sheetsPerTay: 300 };
  let ktsDiecutInfo = { total: 0, unitPerSheet: 0, weedCost: 0 };

  if (finishingMethod === 'cut') {
    cutInfo = calcCuttingCost({
      isDecal: false,
      sheets,
      materialCutKey: paper.cutSheetsPerTayKey,
      itemW: input.widthCm,
      itemH: input.heightCm,
      sheetW: sheetOpt.w,
      sheetH: sheetOpt.h,
      handLineScore: input.handLineScore,
      warnings,
    });
  } else if (finishingMethod === 'kts_diecut') {
    ktsDiecutInfo = calcPaperKtsDiecutCost({
      sheets,
      sheetW: sheetOpt.w,
      sheetH: sheetOpt.h,
      itemW: input.widthCm,
      itemH: input.heightCm,
      gsm: paper.gsm,
      weedSmallLabel: input.weedSmallLabel,
      warnings,
    });
  }

  // Hole punch (Tr.11)
  const holeMode = input.holePunch ?? (input.drill ? 'thuong' : 'none');
  const holeInfo =
    holeMode !== 'none'
      ? calcTagHolePunchCost(input.quantity, holeMode === 'boi')
      : { total: 0, unitPrice: 0, minJob: 0 };

  // Creasing / Perforation (Tr.15)
  const creaseLines = Number(input.creasingLines) || 0;
  const creaseInfo =
    creaseLines > 0
      ? calcCreasingCost({
          sheets,
          sheetW: sheetOpt.w,
          sheetH: sheetOpt.h,
          gsm: paper.gsm,
          creaseLines,
          warnings,
        })
      : { total: 0, unitPerSheet: 0 };

  // Mounting (Tr.17)
  const mountInfo = calcMountingCost({
    type: mountingType,
    sheets,
    sheetW: sheetOpt.w,
    sheetH: sheetOpt.h,
    perforationPasses: input.mountingPerforationPasses || 0,
  });

  // Variable data (Tr.16)
  const varDataCost = calcVariableDataCost(
    input.quantity,
    input.variableDataType || 'none',
    Boolean(input.variableDataOwnCut),
    warnings
  );

  // Card visit preset advisory
  const minD = Math.min(input.widthCm, input.heightCm);
  const maxD = Math.max(input.widthCm, input.heightCm);
  if (Math.abs(minD - 5.4) < 0.05 && Math.abs(maxD - 9.0) < 0.05 && paper.id === 'C300') {
    warnings.push(
      'Lưu ý gói Card Visit C300 cán mờ chuẩn Bigprint: giá trọn gói tham khảo 50.000đ/hộp 100 cái (bo góc +7.000đ/hộp).'
    );
  }

  const costExVat =
    basePaperCost +
    extraMountPaperCost +
    printInfo.total +
    lamInfo.total +
    cutInfo.total +
    ktsDiecutInfo.total +
    holeInfo.total +
    creaseInfo.total +
    mountInfo.total +
    varDataCost;

  const financials = applyVatAndMargin(costExVat, input.quantity, marginConfig);

  const methodLabel = `${sheetOpt.key} cm (${layout.itemsPerSheet} con/tờ)`;
  const breakdown: Record<string, number | string | boolean | null> = {
    vat_lieu: paper.name,
    kho_to_in: `${sheetOpt.key} cm`,
    so_con_tren_to: layout.itemsPerSheet,
    huong_binh: layout.orientation === 'normal' ? 'Thẳng (0°)' : 'Xoay ngang (90°)',
    so_to_in: sheets,
    he_so_trang_A4: a4Factor,
    tong_trang_A4: Number(totalA4Pages.toFixed(2)),
    moc_gia_in: `${printInfo.tierLabel} (${printInfo.unitPrice.toLocaleString('vi-VN')}đ/tr.A4)`,
    phi_giay: basePaperCost,
    phi_in_nhanh: printInfo.total,
    phi_can_mang: lamInfo.total,
    chi_tiet_can_mang: lamInfo.note,
    phi_xen: cutInfo.total,
    so_tay_xen: cutInfo.tayCount,
    phi_be_kts: ktsDiecutInfo.total,
    phi_duc_lo: holeInfo.total,
    phi_can_gan: creaseInfo.total,
    phi_boi: mountInfo.total,
    phi_giay_boi_them: extraMountPaperCost,
    phi_du_lieu_bien_doi: varDataCost,
    gia_von_chua_vat: financials.costTotal,
    vat_8_phan_tram: financials.vatAmount,
    gia_von_co_vat: financials.costTotalIncVat,
    gia_ban_du_kien: financials.sellTotal,
  };

  return {
    alternative: {
      method: methodLabel,
      costTotal: financials.costTotal,
      costUnit: financials.costUnit,
      sellUnit: financials.sellUnit,
      sellTotal: financials.sellTotal,
      breakdown,
    },
    warnings,
    vatAmount: financials.vatAmount,
    costTotalIncVat: financials.costTotalIncVat,
    costUnitIncVat: financials.costUnitIncVat,
    marginRate: financials.marginRate,
  };
}

export function calculateQuickPaper(input: QuickPaperInput, _ctx?: PricingContext): QuoteResult {
  if (input.quantity <= 0) throw new Error('Số lượng phải lớn hơn 0');
  if (input.widthCm <= 0 || input.heightCm <= 0) throw new Error('Kích thước phải lớn hơn 0');

  const paper = resolvePaperMeta(input.materialId);
  const marginConfig: MarginConfig = input.marginConfig || { mode: 'margin_35' };

  let candidateSheets = PAPER_SHEET_OPTIONS.slice();
  if (input.sheetSize && input.sheetSize !== 'auto') {
    const manual = PAPER_SHEET_OPTIONS.find(s => s.key === input.sheetSize);
    if (!manual) throw new Error(`Không tìm thấy khổ giấy: ${input.sheetSize}`);
    candidateSheets = [manual];
  } else {
    // Prefer standard sheets <= 32x48 when item fits, only expand to long sheets if needed
    const standardOnly = PAPER_SHEET_OPTIONS.filter(s => Math.max(s.w, s.h) <= 48);
    const fitsStandard = standardOnly.some(
      s => computeBigprintLayout(s.w, s.h, input.widthCm, input.heightCm) !== null
    );
    if (fitsStandard) {
      candidateSheets = standardOnly;
    }
  }

  const evaluated = candidateSheets
    .map(s => evaluateSheet(input, paper, s, marginConfig))
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (evaluated.length === 0) {
    throw new Error(
      `Kích thước ${input.widthCm}×${input.heightCm} cm (đã trừ lề biên 1.5 cm) không xếp vừa khổ máy in nhanh tối đa 33×130 cm`
    );
  }

  evaluated.sort((a, b) => a.alternative.costTotal - b.alternative.costTotal);
  const best = evaluated[0];

  return {
    productType: 'quick_paper',
    selectedMethod: best.alternative.method,
    costTotal: best.alternative.costTotal,
    costUnit: best.alternative.costUnit,
    vatAmount: best.vatAmount,
    costTotalIncVat: best.costTotalIncVat,
    costUnitIncVat: best.costUnitIncVat,
    sellUnit: best.alternative.sellUnit,
    sellTotal: best.alternative.sellTotal,
    marginRate: best.marginRate,
    warnings: best.warnings,
    breakdown: best.alternative.breakdown,
    alternatives: evaluated.map(e => e.alternative),
  };
}
