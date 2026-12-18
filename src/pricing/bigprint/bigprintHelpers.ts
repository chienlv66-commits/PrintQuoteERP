import {
  BIGPRINT_A4_AREA_CM2,
  BIGPRINT_LAMINATION_AREA_CM2,
  BIGPRINT_VAT_RATE,
  DECAL_FUJI_XEROX_SIZES,
  DECAL_SHEET_DIMS,
  DECAL_TYPES,
  PAGE_01_DIGITAL_PRINT_TIERS,
  PAGE_02_PAPER_STOCK,
  PAGE_04_ENVELOPE_BLANKS,
  PAGE_05_DIECUT_PAPER_KTS_TIERS,
  PAGE_06_DIECUT_DECAL_TABLE1,
  PAGE_07_DIECUT_DECAL_TABLE2,
  PAGE_08_TAPE_GLOSS_TIERS,
  PAGE_09_TAPE_MATTE_TIERS,
  PAGE_11_AND_18_HOLE_PUNCH_TIERS,
  PAGE_12_SHEETS_PER_TAY,
  PAGE_13_GLUE_BINDING_TIERS,
  PAGE_13_STAPLE_BINDING_TIERS,
  PAGE_14_SPIRAL_BINDING_TIERS,
  PAGE_15_CREASING_TIERS,
  PAGE_16_VARIABLE_DATA_TIERS,
  PAGE_17_MOUNTING_DIGITAL_TIERS,
  PAPER_DECAL_STOCK_PRICES,
  SHEET_TO_A4_FACTORS,
  SPECIAL_DECAL_STOCK_TIERS,
  type DecalTypeId,
  type EnvelopeSizeId,
  type PrintMaterialGroup,
} from './bigprintData';

export type MarginMode = 'margin_30' | 'margin_35' | 'margin_40' | 'markup_percent';

export interface MarginConfig {
  mode: MarginMode;
  markupPercent?: number; // used when mode === 'markup_percent'
  applyOnVatCost?: boolean; // default false (apply on costExVat)
}

export interface BigprintLayoutResult {
  itemsPerSheet: number;
  orientation: 'normal' | 'rotated';
  usableW: number;
  usableH: number;
}

export function computeBigprintLayout(
  sheetW: number,
  sheetH: number,
  itemW: number,
  itemH: number,
  marginTotalCm = 1.5,
  gapCm = 0.2
): BigprintLayoutResult | null {
  const usableW = sheetW - marginTotalCm;
  const usableH = sheetH - marginTotalCm;
  if (usableW <= 0 || usableH <= 0 || itemW <= 0 || itemH <= 0) return null;

  const fitLine = (avail: number, size: number) =>
    avail < size ? 0 : Math.floor((avail + gapCm) / (size + gapCm));

  const normal = fitLine(usableW, itemW) * fitLine(usableH, itemH);
  const rotated = fitLine(usableW, itemH) * fitLine(usableH, itemW);
  const itemsPerSheet = Math.max(normal, rotated);
  if (itemsPerSheet <= 0) return null;

  return {
    itemsPerSheet,
    orientation: rotated > normal ? 'rotated' : 'normal',
    usableW,
    usableH,
  };
}

export function getSheetToA4Factor(
  sheetW: number,
  sheetH: number,
  isDecal = false,
  sheetKey?: string
): number {
  const normalizedKey = sheetKey || `${sheetW}x${sheetH}`;
  if (isDecal && DECAL_FUJI_XEROX_SIZES.has(normalizedKey)) {
    return 1.5;
  }
  const maxDim = Math.max(sheetW, sheetH);
  const found = SHEET_TO_A4_FACTORS.find(r => maxDim > r.gt && maxDim <= r.lte);
  if (found) return found.factor;
  if (maxDim > 130) return 7.0;
  return 1.0;
}

export function findTierByRange<T extends { min: number; max: number | null }>(
  tiers: T[],
  value: number,
  pickHigherOnOverlap = true
): T {
  const matches = tiers.filter(
    t => value >= t.min && (t.max === null || value <= t.max)
  );
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    return pickHigherOnOverlap ? matches[0] : matches[matches.length - 1];
  }
  // Fallback if value falls into gap (e.g., spiral 201-300) or below min
  const below = [...tiers].reverse().find(t => value >= t.min);
  return below || tiers[0];
}

export function calcDigitalPrintCost(
  totalA4Pages: number,
  group: PrintMaterialGroup,
  warnings: string[]
) {
  if (totalA4Pages <= 0) {
    return { unitPrice: 0, total: 0, tierLabel: '0' };
  }
  const tier = findTierByRange(PAGE_01_DIGITAL_PRINT_TIERS, totalA4Pages);
  const unitPrice = tier[group];
  const tierLabel = tier.max ? `${tier.min}–${tier.max} tr.A4` : `>${tier.min - 1} tr.A4`;
  if (totalA4Pages > 5000) {
    warnings.push(
      `Tổng số trang A4 đạt ${Math.round(totalA4Pages).toLocaleString('vi-VN')} trang (>5.000): nên đối chiếu thêm báo giá Offset để tối ưu giá vốn.`
    );
  }
  return {
    unitPrice,
    total: Math.round(totalA4Pages * unitPrice),
    tierLabel,
  };
}

export function getPaperSheetPrice(paperId: string, sheetW: number, sheetH: number): number {
  const paper = PAGE_02_PAPER_STOCK.find(p => p.id === paperId);
  if (!paper) throw new Error(`Không tìm thấy loại giấy Bigprint: ${paperId}`);
  const minD = Math.min(sheetW, sheetH);
  const maxD = Math.max(sheetW, sheetH);
  if (Math.abs(minD - 21) < 0.05 && Math.abs(maxD - 29.7) < 0.05) {
    return paper.A4;
  }
  if (Math.abs(minD - 29.7) < 0.05 && Math.abs(maxD - 42) < 0.05) {
    return paper.A3;
  }
  return paper.A4 * ((sheetW * sheetH) / BIGPRINT_A4_AREA_CM2);
}

export function getDecalStockCost(
  decalId: DecalTypeId,
  sheetKey: string,
  sheets: number,
  warnings: string[]
): { unitPrice: number; total: number } {
  const meta = DECAL_TYPES.find(d => d.id === decalId);
  if (!meta) throw new Error(`Không tìm thấy loại decal: ${decalId}`);

  if (decalId === 'decal_giay_AMZ_cham_do' && sheetKey !== '32x39') {
    warnings.push(
      `Decal giấy AMZ chấm đỏ không có sẵn khổ ${sheetKey} cm (chỉ sẵn khổ 32×39 cm) — cần xác nhận lại tồn kho với Bigprint.`
    );
  }

  if (decalId.startsWith('decal_giay_')) {
    const unitPrice = PAPER_DECAL_STOCK_PRICES[sheetKey];
    if (unitPrice === undefined) {
      throw new Error(`Decal giấy chưa hỗ trợ khổ ${sheetKey}`);
    }
    return { unitPrice, total: Math.round(unitPrice * sheets) };
  }

  const tier = findTierByRange(SPECIAL_DECAL_STOCK_TIERS, sheets);
  let unitPrice = 0;
  if (decalId === 'vo_gion_deo') {
    unitPrice =
      sheetKey === '26.5x48'
        ? tier['vo_gion_deo_26.5x48']
        : tier['vo_gion_deo_26.5x32'];
  } else if (decalId === 'thiec_guong_trong') {
    unitPrice = tier.thiec_guong_trong;
  } else if (decalId === 'nhua_pp_amz_cham_ghi') {
    unitPrice = tier.nhua_pp_amz_cham_ghi;
  } else if (decalId === 'bay_mau') {
    unitPrice = tier.bay_mau;
  } else if (decalId === 'vo_koan_hao') {
    unitPrice = tier.vo_koan_hao;
  }
  return { unitPrice, total: Math.round(unitPrice * sheets) };
}

export type LaminationMode =
  | 'none'
  | 'thermal_gloss'
  | 'thermal_matte'
  | 'tape_gloss'
  | 'tape_matte'
  | 'special_2layer';

export function calcLaminationCost(params: {
  mode: LaminationMode;
  sideCount: 1 | 2;
  sheets: number;
  sheetW: number;
  sheetH: number;
  sheetKey?: string;
  isDecal?: boolean;
  warnings: string[];
}): { total: number; note: string } {
  const { mode, sideCount, sheets, sheetW, sheetH, sheetKey, isDecal, warnings } = params;
  if (mode === 'none' || sheets <= 0) return { total: 0, note: 'Không cán' };

  if (mode === 'special_2layer') {
    const a4Factor = getSheetToA4Factor(sheetW, sheetH, isDecal, sheetKey);
    const total = Math.round(sheets * sideCount * a4Factor * 1000);
    return { total, note: `Màng 2 lớp đặc biệt (1.000đ/mặt A4 × ${a4Factor})` };
  }

  if (mode === 'tape_gloss' || mode === 'tape_matte') {
    const tiers = mode === 'tape_gloss' ? PAGE_08_TAPE_GLOSS_TIERS : PAGE_09_TAPE_MATTE_TIERS;
    const tier = findTierByRange(tiers, sheets);
    const keyMap: Record<string, keyof typeof tier> = {
      '21.5x32': '21.5x32',
      '21x29.7': '21.5x32',
      '26.5x32': '26.5x32',
      '26.5x48': '26.5x48',
      '32x35': '32x39',
      '32x39': '32x39',
      '29.7x42': '32x43',
      '32x43': '32x43',
      '32x48': '32x48',
    };
    const colKey = (sheetKey && keyMap[sheetKey]) || '32x43';
    if (sheetKey === '32x35') {
      warnings.push('Cán màng băng keo không có cột riêng 32×35 cm — hệ thống tạm áp theo cột khổ kế cận 32×39 cm.');
    }
    const unitPerSide = Number(tier[colKey]);
    return {
      total: Math.round(unitPerSide * sheets * sideCount),
      note: `${mode === 'tape_gloss' ? 'Băng keo bóng' : 'Băng keo mờ'} (${colKey}: ${unitPerSide.toLocaleString('vi-VN')}đ/tờ/mặt)`,
    };
  }

  // Thermal lamination (Tr.10)
  const gia1MatSmall = ((sheetW * sheetH) / BIGPRINT_LAMINATION_AREA_CM2) * 500;
  const smallTotal = gia1MatSmall * sheets * sideCount;
  if (smallTotal < 180000) {
    return {
      total: Math.round(smallTotal),
      note: `Cán nhiệt SL ít (<180k: (${sheetW}×${sheetH}/688)×500 × ${sideCount} mặt)`,
    };
  }
  const ratePerM2 = mode === 'thermal_matte' ? 2600 : 2400;
  const areaM2 = (sheetW / 100) * (sheetH / 100);
  const largeTotal = Math.max(180000, areaM2 * sheets * sideCount * ratePerM2);
  return {
    total: Math.round(largeTotal),
    note: `Cán nhiệt SL nhiều (${ratePerM2.toLocaleString('vi-VN')}đ/m², tối thiểu 180.000đ)`,
  };
}

export function calcPaperKtsDiecutCost(params: {
  sheets: number;
  sheetW: number;
  sheetH: number;
  itemW: number;
  itemH: number;
  gsm?: number;
  weedSmallLabel?: boolean;
  warnings: string[];
}): { total: number; unitPerSheet: number; weedCost: number } {
  const { sheets, sheetW, sheetH, itemW, itemH, gsm = 300, weedSmallLabel, warnings } = params;
  if (sheets <= 0) return { total: 0, unitPerSheet: 0, weedCost: 0 };

  if (gsm > 300) {
    warnings.push(`Bế KTS Tr.5 chỉ nhận giấy <= 300gsm (hiện tại ${gsm}gsm) — cần hỏi lại Bigprint.`);
  }
  const minSheet = Math.min(sheetW, sheetH);
  const maxSheet = Math.max(sheetW, sheetH);
  if (minSheet > 35 || maxSheet > 90) {
    warnings.push(`Khổ cắt bế KTS vượt giới hạn 35×90 cm (${sheetW}×${sheetH} cm).`);
  }
  const minItem = Math.min(itemW, itemH);
  const maxItem = Math.max(itemW, itemH);
  if (minItem < 3) {
    warnings.push(`Nhãn giấy KTS nhỏ hơn 3×3 cm (${itemW}×${itemH} cm) — cần liên hệ Bigprint báo giá riêng.`);
  }

  const col: '32x43' | '32x48' = minSheet <= 32 && maxSheet <= 43 ? '32x43' : '32x48';

  if (sheets === 5) {
    warnings.push('PDF Tr.5 (Cắt bế giấy KTS) bị trùng mốc số 5 tờ (8.000đ vs 5.000đ) — hệ thống tạm áp mức an toàn 8.000đ/tờ.');
  }

  // Compute monotone floor across tiers
  let cumulativeFloor = 0;
  let chosenPrice = PAGE_05_DIECUT_PAPER_KTS_TIERS[0][col];
  for (let i = 0; i < PAGE_05_DIECUT_PAPER_KTS_TIERS.length; i++) {
    const t = PAGE_05_DIECUT_PAPER_KTS_TIERS[i];
    const inTier = sheets >= t.min && (t.max === null || sheets <= t.max);
    if (inTier) {
      chosenPrice = t[col];
      break;
    }
    if (t.max !== null) {
      cumulativeFloor = Math.max(cumulativeFloor, t.max * t[col]);
    }
  }

  const baseDiecut = Math.max(sheets * chosenPrice, cumulativeFloor);
  const isSmallForWeed = minItem <= 5 && maxItem <= 9;
  const applyWeed = weedSmallLabel !== undefined ? weedSmallLabel : isSmallForWeed;
  const weedCost = applyWeed ? sheets * 200 : 0;

  return {
    total: Math.round(baseDiecut + weedCost),
    unitPerSheet: chosenPrice,
    weedCost,
  };
}

export function calcDecalDiecutCost(params: {
  sheets: number;
  itemsPerSheet: number;
  sheetW: number;
  sheetH: number;
  sheetKey: string;
  itemW: number;
  itemH: number;
  shape: 'curved' | 'straight';
  warnings: string[];
}): { total: number; unitPerSheet: number; tableUsed: string } {
  const { sheets, itemsPerSheet, sheetW, sheetH, sheetKey, itemW, itemH, shape, warnings } = params;
  if (sheets <= 0) return { total: 0, unitPerSheet: 0, tableUsed: 'none' };

  const minItem = Math.min(itemW, itemH);
  if (shape === 'curved' && minItem < 0.8) {
    warnings.push(`Tem bế đường cong/bo góc có cạnh < 0.8 cm (${itemW}×${itemH} cm) — Bigprint không đảm bảo chất lượng đường bế.`);
  }

  // Straight cut <= 1100 tem/sheet OR curved <= 200 tem/sheet -> Table 1 (Tr.6)
  if ((shape === 'straight' && itemsPerSheet <= 1100) || itemsPerSheet <= 200) {
    if (shape === 'curved' && itemsPerSheet < 11) {
      warnings.push(`Mật độ ${itemsPerSheet} tem/tờ (<11 tem/tờ): đang tạm áp Bảng 1 bế decal — nên xác nhận lại Bigprint.`);
    }
    const tier = findTierByRange(PAGE_06_DIECUT_DECAL_TABLE1, sheets);
    let col: 'lte_26.5x32' | '32x35' | '26.5x48' | '32x43' = '32x43';
    if (sheetKey === '21.5x32' || sheetKey === '26.5x32') col = 'lte_26.5x32';
    else if (sheetKey === '32x35') col = '32x35';
    else if (sheetKey === '26.5x48') col = '26.5x48';
    else col = '32x43'; // covers 32x39, 32x43, 32x48

    if (sheetKey === '32x48') {
      warnings.push('Bảng bế decal Tr.6 tối đa đến khổ 32×43 / 26.5×48 cm — tạm áp cột 32×43 cm cho khổ 32×48 cm.');
    }

    const unit = tier[col];
    return {
      total: Math.round(unit * sheets),
      unitPerSheet: unit,
      tableUsed: `Bảng 1 bế decal (${col})`,
    };
  }

  if (shape === 'straight' && itemsPerSheet > 1100) {
    warnings.push(`Tem kẻ thẳng vượt 1.100 tem/tờ (${itemsPerSheet} tem/tờ) — chuyển tính theo Bảng 2 và cần xác nhận lại Bigprint.`);
  }

  // Table 2 (Tr.7): >200 tem/sheet, <= 32x43
  if (Math.min(sheetW, sheetH) > 32 || Math.max(sheetW, sheetH) > 43) {
    warnings.push(`Bảng 2 bế decal (>200 tem/tờ) áp dụng cho khổ <= 32×43 cm (khổ đang chọn ${sheetKey} vượt chuẩn).`);
  }
  const tier = findTierByRange(PAGE_07_DIECUT_DECAL_TABLE2, sheets);
  let colIdx = 0; // >200
  if (itemsPerSheet > 900) colIdx = 6;
  else if (itemsPerSheet > 700) colIdx = 5;
  else if (itemsPerSheet > 600) colIdx = 4;
  else if (itemsPerSheet > 500) colIdx = 3;
  else if (itemsPerSheet > 400) colIdx = 2;
  else if (itemsPerSheet > 300) colIdx = 1;

  const unit = tier.prices[colIdx];
  const colLabels = ['>200', '>300', '>400', '>500', '>600', '>700', '>900'];
  return {
    total: Math.round(unit * sheets),
    unitPerSheet: unit,
    tableUsed: `Bảng 2 bế decal (${colLabels[colIdx]} tem/tờ)`,
  };
}

export function calcCuttingCost(params: {
  isDecal: boolean;
  sheets: number;
  materialCutKey?: string;
  itemW: number;
  itemH: number;
  sheetW: number;
  sheetH: number;
  handLineScore?: boolean;
  warnings: string[];
}): { total: number; tayCount: number; sheetsPerTay: number } {
  const { isDecal, sheets, materialCutKey, itemW, itemH, sheetW, sheetH, handLineScore, warnings } = params;
  if (sheets <= 0) return { total: 0, tayCount: 0, sheetsPerTay: 300 };

  if (materialCutKey === 'I230') {
    warnings.push('PDF Tr.12 ghi bất thường I230 (300 tờ/tay) ít hơn I250 (350 tờ/tay) — đang áp 300 tờ/tay theo bảng gốc.');
  }

  const defaultPerTay = isDecal ? 200 : 300;
  const sheetsPerTay = (materialCutKey && PAGE_12_SHEETS_PER_TAY[materialCutKey]) || defaultPerTay;
  const tayCount = Math.ceil(sheets / sheetsPerTay);

  const minItem = Math.min(itemW, itemH);
  const maxItem = Math.max(itemW, itemH);
  const fits3x5 = minItem >= 3 && maxItem >= 5;

  let pricePerTay = 20000;
  if (isDecal) {
    pricePerTay = fits3x5 ? 25000 : 30000;
  } else {
    pricePerTay = 20000;
    if (!fits3x5) {
      warnings.push(`Kích thước xén giấy (${itemW}×${itemH} cm) nhỏ hơn 3×5 cm — cần xác nhận công xén với Bigprint.`);
    }
  }

  if (Math.min(sheetW, sheetH) > 32.5 || Math.max(sheetW, sheetH) > 48) {
    warnings.push(`Khổ xén (${sheetW}×${sheetH} cm) vượt khổ máy in nhanh 32×48 cm.`);
  }

  const handScoreFee = handLineScore ? sheets * 5000 : 0;
  return {
    total: Math.round(tayCount * pricePerTay + handScoreFee),
    tayCount,
    sheetsPerTay,
  };
}

export function calcTagHolePunchCost(
  qty: number,
  isMounted: boolean
): { total: number; unitPrice: number; minJob: number } {
  if (qty <= 0) return { total: 0, unitPrice: 0, minJob: 0 };
  const tier = findTierByRange(PAGE_11_AND_18_HOLE_PUNCH_TIERS, qty);
  const unitPrice = isMounted ? tier.boi_unit : tier.thuong_unit;
  const minJob = isMounted ? tier.boi_min : tier.thuong_min;
  return {
    total: Math.round(Math.max(qty * unitPrice, minJob)),
    unitPrice,
    minJob,
  };
}

export function calcCreasingCost(params: {
  sheets: number;
  sheetW: number;
  sheetH: number;
  gsm?: number;
  creaseLines?: number;
  warnings: string[];
}): { total: number; unitPerSheet: number } {
  const { sheets, sheetW, sheetH, gsm = 300, creaseLines = 1, warnings } = params;
  if (sheets <= 0) return { total: 0, unitPerSheet: 0 };

  const minSheet = Math.min(sheetW, sheetH);
  const maxSheet = Math.max(sheetW, sheetH);
  if (minSheet > 32.5) {
    warnings.push(`Cấn gân Tr.15 yêu cầu rộng tối đa 32.5 cm (khổ đang chọn ${minSheet} cm).`);
  }
  if (gsm < 80 || gsm > 300) {
    warnings.push(`Cấn gân Tr.15 áp dụng giấy 80–300gsm (hiện tại ${gsm}gsm).`);
  }
  if (creaseLines > 5) {
    warnings.push(`Số đường cấn (${creaseLines}) vượt 5 đường theo bảng tiêu chuẩn Tr.15 — cần hỏi thêm Bigprint.`);
  }

  const tier = findTierByRange(PAGE_15_CREASING_TIERS, sheets);
  const unitPerSheet =
    maxSheet <= 65 ? tier.lte_65 : maxSheet <= 80 ? tier.gt_65_80 : tier.gt_80;
  return { total: Math.round(unitPerSheet * sheets), unitPerSheet };
}

export type VariableDataType = 'none' | 'so_nhay_1' | 'so_nhay_2' | 'qr_1' | 'qr_2';

export function calcVariableDataCost(
  qty: number,
  type: VariableDataType,
  customerOwnCut: boolean,
  warnings: string[]
): number {
  if (type === 'none' || qty <= 0) return 0;
  if (qty > 100000) {
    warnings.push(`Dữ liệu biến đổi (${qty.toLocaleString('vi-VN')}) vượt mốc 100.000 của bảng Tr.16 — đang tạm tính bậc cao nhất.`);
  }
  const tier = findTierByRange(PAGE_16_VARIABLE_DATA_TIERS, qty);
  const base = tier[type];
  return Math.round(customerOwnCut ? base * 1.25 : base);
}

export type MountingType = 'none' | 'gap_doi' | 'boi_3_lop' | '2_manh_roi';

export function calcMountingCost(params: {
  type: MountingType;
  sheets: number;
  sheetW: number;
  sheetH: number;
  perforationPasses?: number;
}): { total: number; isOffsetRate: boolean } {
  const { type, sheets, sheetW, sheetH, perforationPasses = 0 } = params;
  if (type === 'none' || sheets <= 0) return { total: 0, isOffsetRate: false };

  const minSheet = Math.min(sheetW, sheetH);
  const maxSheet = Math.max(sheetW, sheetH);
  const fitsDigital = sheets <= 300 && minSheet <= 32.5 && maxSheet <= 48;

  if (fitsDigital && perforationPasses === 0) {
    const tier = findTierByRange(PAGE_17_MOUNTING_DIGITAL_TIERS, sheets);
    return { total: tier[type], isOffsetRate: false };
  }

  const rateMap: Record<Exclude<MountingType, 'none'>, number> = {
    gap_doi: 2000,
    boi_3_lop: 2500,
    '2_manh_roi': 4000,
  };
  const areaM2 = (sheetW / 100) * (sheetH / 100);
  const total = Math.max(
    180000,
    sheets * areaM2 * rateMap[type] + perforationPasses * 100
  );
  return { total: Math.round(total), isOffsetRate: true };
}

export type BindingType = 'glue' | 'staple' | 'spiral';

export function calcBindingCost(
  bookQty: number,
  bindingType: BindingType,
  warnings: string[]
): { total: number; unitPerBook: number } {
  if (bookQty <= 0) return { total: 0, unitPerBook: 0 };

  if (bindingType === 'glue') {
    const tier = findTierByRange(PAGE_13_GLUE_BINDING_TIERS, bookQty);
    if (bookQty >= 151 && bookQty <= 200) {
      warnings.push('PDF Tr.13 (Đóng keo gáy) mốc 151–200 quyển (6.000đ) cao hơn mốc 101–150 (5.500đ) — cần hỏi lại Bigprint.');
    }
    return { total: Math.round(tier.price * bookQty), unitPerBook: tier.price };
  }

  if (bindingType === 'staple') {
    const tier = findTierByRange(PAGE_13_STAPLE_BINDING_TIERS, bookQty);
    return { total: Math.round(tier.price * bookQty), unitPerBook: tier.price };
  }

  // Spiral binding (Tr.14)
  if (bookQty === 100) {
    warnings.push('PDF Tr.14 (Đóng lò xo) bị trùng mốc 100 quyển (7.000đ vs 8.000đ) — hệ thống tạm áp mức an toàn 8.000đ/quyển.');
    return { total: Math.round(8000 * bookQty), unitPerBook: 8000 };
  }
  if (bookQty >= 201 && bookQty <= 300) {
    warnings.push('PDF Tr.14 (Đóng lò xo) bị thiếu hẳn khoảng 201–300 quyển — hệ thống tạm áp mức an toàn 8.000đ/quyển (cần hỏi lại Bigprint).');
    return { total: Math.round(8000 * bookQty), unitPerBook: 8000 };
  }
  const tier = findTierByRange(PAGE_14_SPIRAL_BINDING_TIERS, bookQty, true);
  return { total: Math.round(tier.price * bookQty), unitPerBook: tier.price };
}

export function calcBookHolePunchCost(
  bookQty: number,
  sheetsPerBook: number,
  holesPerSheet: number
): { total: number; totalHoles: number; unitPrice: number; minJob: number } {
  const totalHoles = Math.max(0, Math.round(bookQty * sheetsPerBook * holesPerSheet));
  if (totalHoles <= 0) return { total: 0, totalHoles: 0, unitPrice: 0, minJob: 0 };
  const tier = findTierByRange(PAGE_11_AND_18_HOLE_PUNCH_TIERS, totalHoles);
  return {
    total: Math.round(Math.max(totalHoles * tier.thuong_unit, tier.thuong_min)),
    totalHoles,
    unitPrice: tier.thuong_unit,
    minJob: tier.thuong_min,
  };
}

export function applyVatAndMargin(
  costExVat: number,
  quantity: number,
  marginConfig: MarginConfig = { mode: 'margin_35' }
) {
  const safeQty = Math.max(1, quantity);
  const vatAmount = Math.round(costExVat * BIGPRINT_VAT_RATE);
  const costIncVat = Math.round(costExVat + vatAmount);
  const baseForSell = marginConfig.applyOnVatCost ? costIncVat : costExVat;

  let sellTotal = baseForSell;
  let marginRate = 0;

  if (marginConfig.mode === 'margin_30') {
    sellTotal = baseForSell / 0.7;
    marginRate = 0.3;
  } else if (marginConfig.mode === 'margin_35') {
    sellTotal = baseForSell / 0.65;
    marginRate = 0.35;
  } else if (marginConfig.mode === 'margin_40') {
    sellTotal = baseForSell / 0.6;
    marginRate = 0.4;
  } else {
    const pct = Number(marginConfig.markupPercent) || 0;
    sellTotal = baseForSell * (1 + pct / 100);
    marginRate = sellTotal > 0 ? (sellTotal - baseForSell) / sellTotal : 0;
  }

  sellTotal = Math.round(sellTotal);
  const sellUnit = sellTotal / safeQty;
  const costUnit = costExVat / safeQty;
  const costUnitIncVat = costIncVat / safeQty;

  return {
    costTotal: Math.round(costExVat),
    costUnit,
    vatAmount,
    costTotalIncVat: costIncVat,
    costUnitIncVat,
    sellTotal,
    sellUnit,
    marginRate,
  };
}
