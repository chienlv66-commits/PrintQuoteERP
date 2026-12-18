import {
  DECAL_SHEET_DIMS,
  DECAL_TYPES,
  type DecalTypeId,
} from '../bigprint/bigprintData';
import {
  applyVatAndMargin,
  calcCuttingCost,
  calcDecalDiecutCost,
  calcDigitalPrintCost,
  calcLaminationCost,
  calcVariableDataCost,
  computeBigprintLayout,
  getDecalStockCost,
  getSheetToA4Factor,
  type LaminationMode,
  type MarginConfig,
  type VariableDataType,
} from '../bigprint/bigprintHelpers';
import type { PricingContext, QuoteAlternative, QuoteResult } from '../types';

export type DecalQuickInput = {
  quantity: number;
  widthCm: number;
  lengthCm: number; // heightCm
  materialCode: string; // DecalTypeId or legacy 'Decal'
  sideCount?: 1 | 2;
  sheetSize?: string; // 'auto' or specific sheet key
  laminationMode?: LaminationMode;
  finishingType?: 'auto' | 'diecut_curved' | 'diecut_straight' | 'cut' | 'none' | 'square_cut' | 'diecut';
  handLineScore?: boolean;
  variableDataType?: VariableDataType;
  variableDataOwnCut?: boolean;
  marginConfig?: MarginConfig;
  // Legacy flags kept optional
  laminateFlag?: 0 | 1;
  cutFlag?: 0 | 1;
};

function resolveDecalMeta(code: string) {
  const normalized = code === 'Decal' || code === 'DECAL' ? 'decal_giay_LH' : code;
  const found = DECAL_TYPES.find(
    d => d.id === normalized || d.name.toLowerCase() === normalized.toLowerCase()
  );
  if (!found) {
    return DECAL_TYPES[0];
  }
  return found;
}

type DecalFinishingMode = 'diecut_curved' | 'diecut_straight' | 'cut' | 'none';

const FINISHING_LABELS: Record<DecalFinishingMode, string> = {
  diecut_curved: 'Bế đường cong / bo góc',
  diecut_straight: 'Bế kẻ thẳng',
  cut: 'Xén vuông',
  none: 'Chỉ in (không cắt/bế)',
};

function evaluateDecalOption(
  input: DecalQuickInput,
  decalMeta: ReturnType<typeof resolveDecalMeta>,
  sheetKey: string,
  finishMode: DecalFinishingMode,
  marginConfig: MarginConfig
): { alternative: QuoteAlternative; warnings: string[]; vatAmount: number; costTotalIncVat: number; costUnitIncVat: number; marginRate: number } | null {
  const dims = DECAL_SHEET_DIMS[sheetKey];
  if (!dims) return null;

  const layout = computeBigprintLayout(dims.w, dims.h, input.widthCm, input.lengthCm);
  if (!layout) return null;

  const warnings: string[] = [];
  const sideCount: 1 | 2 = input.sideCount ?? 1;
  const sheets = Math.ceil(input.quantity / layout.itemsPerSheet);
  const a4Factor = getSheetToA4Factor(dims.w, dims.h, true, sheetKey);
  const totalA4Pages = sheets * a4Factor * sideCount;

  // 1. Decal material cost
  const stockInfo = getDecalStockCost(decalMeta.id as DecalTypeId, sheetKey, sheets, warnings);

  // 2. Print cost
  const printInfo = calcDigitalPrintCost(totalA4Pages, decalMeta.printGroup, warnings);

  // 3. Lamination (tape gloss/matte by default, or thermal/special if selected)
  const lamMode: LaminationMode =
    input.laminationMode ?? (input.laminateFlag ? 'tape_gloss' : 'none');
  const lamInfo = calcLaminationCost({
    mode: lamMode,
    sideCount,
    sheets,
    sheetW: dims.w,
    sheetH: dims.h,
    sheetKey,
    isDecal: true,
    warnings,
  });

  // 4. Finishing
  let diecutInfo = { total: 0, unitPerSheet: 0, tableUsed: '' };
  let cutInfo = { total: 0, tayCount: 0, sheetsPerTay: 200 };

  if (finishMode === 'diecut_curved' || finishMode === 'diecut_straight') {
    diecutInfo = calcDecalDiecutCost({
      sheets,
      itemsPerSheet: layout.itemsPerSheet,
      sheetW: dims.w,
      sheetH: dims.h,
      sheetKey,
      itemW: input.widthCm,
      itemH: input.lengthCm,
      shape: finishMode === 'diecut_straight' ? 'straight' : 'curved',
      warnings,
    });
  } else if (finishMode === 'cut') {
    const minItem = Math.min(input.widthCm, input.lengthCm);
    const cutKey = minItem < 5 ? 'DC_kt_1_chieu_lt_5cm' : decalMeta.cutKey;
    cutInfo = calcCuttingCost({
      isDecal: true,
      sheets,
      materialCutKey: cutKey,
      itemW: input.widthCm,
      itemH: input.lengthCm,
      sheetW: dims.w,
      sheetH: dims.h,
      handLineScore: input.handLineScore,
      warnings,
    });
  }

  // 5. Variable data
  const varDataCost = calcVariableDataCost(
    input.quantity,
    input.variableDataType || 'none',
    Boolean(input.variableDataOwnCut),
    warnings
  );

  // Risk warning from PDF Tr.6 & Tr.7 for plastic/metallic/transparent/7-color decals
  if (decalMeta.printGroup === 'decal_bac_trong_nhua') {
    warnings.push(
      'Lưu ý Bigprint (Tr.6-7): Decal nhựa/bạc/trong/gương/7 màu có nền bệt đậm có thể bị tróc mực/bung màng nhẹ tại đường bế KTS.'
    );
  }

  const costExVat =
    stockInfo.total +
    printInfo.total +
    lamInfo.total +
    diecutInfo.total +
    cutInfo.total +
    varDataCost;

  const financials = applyVatAndMargin(costExVat, input.quantity, marginConfig);

  const methodLabel = `${FINISHING_LABELS[finishMode]} • Khổ ${sheetKey}`;
  const breakdown: Record<string, number | string | boolean | null> = {
    loai_decal: decalMeta.name,
    nhom_gia_in: decalMeta.printGroup,
    kho_to_in: `${sheetKey} cm`,
    so_tem_tren_to: layout.itemsPerSheet,
    huong_binh: layout.orientation === 'normal' ? 'Thẳng (0°)' : 'Xoay ngang (90°)',
    so_to_in: sheets,
    he_so_trang_A4: a4Factor,
    tong_trang_A4: Number(totalA4Pages.toFixed(2)),
    don_gia_phoi_decal: stockInfo.unitPrice,
    phi_phoi_decal: stockInfo.total,
    moc_gia_in: `${printInfo.tierLabel} (${printInfo.unitPrice.toLocaleString('vi-VN')}đ/tr.A4)`,
    phi_in_nhanh: printInfo.total,
    phi_can_mang: lamInfo.total,
    chi_tiet_can_mang: lamInfo.note,
    phi_be_decal: diecutInfo.total,
    bang_be_ap_dung: diecutInfo.tableUsed || 'Không bế',
    phi_xen: cutInfo.total,
    so_tay_xen: cutInfo.tayCount,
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

export function calculateDecalQuick(input: DecalQuickInput, _ctx?: PricingContext): QuoteResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error('Số lượng phải lớn hơn 0');
  }
  if (!Number.isFinite(input.widthCm) || input.widthCm <= 0 || !Number.isFinite(input.lengthCm) || input.lengthCm <= 0) {
    throw new Error('Kích thước tem phải lớn hơn 0');
  }

  const decalMeta = resolveDecalMeta(input.materialCode);
  const marginConfig: MarginConfig = input.marginConfig || { mode: 'margin_35' };

  const candidateSheets =
    input.sheetSize && input.sheetSize !== 'auto'
      ? [input.sheetSize]
      : decalMeta.availableSheets;

  let finishingModes: DecalFinishingMode[];
  if (input.finishingType === 'diecut_curved' || input.finishingType === 'diecut') {
    finishingModes = ['diecut_curved'];
  } else if (input.finishingType === 'diecut_straight') {
    finishingModes = ['diecut_straight'];
  } else if (input.finishingType === 'cut' || input.finishingType === 'square_cut') {
    finishingModes = ['cut'];
  } else if (input.finishingType === 'none') {
    finishingModes = ['none'];
  } else {
    finishingModes = ['diecut_curved', 'cut'];
  }

  const evaluated: NonNullable<ReturnType<typeof evaluateDecalOption>>[] = [];
  for (const sKey of candidateSheets) {
    for (const fMode of finishingModes) {
      const res = evaluateDecalOption(input, decalMeta, sKey, fMode, marginConfig);
      if (res) evaluated.push(res);
    }
  }

  if (evaluated.length === 0) {
    throw new Error(
      `Kích thước tem ${input.widthCm}×${input.lengthCm} cm không xếp vừa khổ decal (${candidateSheets.join(', ')})`
    );
  }

  evaluated.sort((a, b) => a.alternative.costTotal - b.alternative.costTotal);
  const best = evaluated[0];

  return {
    productType: 'decal_quick',
    selectedMethod: best.alternative.method,
    costTotal: best.alternative.costTotal,
    costUnit: best.alternative.costUnit,
    vatAmount: best.vatAmount,
    costTotalIncVat: best.costTotalIncVat,
    costUnitIncVat: best.costUnitIncVat,
    sellTotal: best.alternative.sellTotal,
    sellUnit: best.alternative.sellUnit,
    marginRate: best.marginRate,
    warnings: best.warnings,
    alternatives: evaluated.map(e => e.alternative),
    breakdown: best.alternative.breakdown,
  };
}
