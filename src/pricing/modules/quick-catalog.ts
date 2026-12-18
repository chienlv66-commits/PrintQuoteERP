import { PAGE_02_PAPER_STOCK, PAGE_12_SHEETS_PER_TAY } from '../bigprint/bigprintData';
import {
  applyVatAndMargin,
  calcBindingCost,
  calcBookHolePunchCost,
  calcCreasingCost,
  calcDigitalPrintCost,
  calcLaminationCost,
  getPaperSheetPrice,
  getSheetToA4Factor,
  type BindingType,
  type LaminationMode,
  type MarginConfig,
} from '../bigprint/bigprintHelpers';
import type { PricingContext, QuoteAlternative, QuoteResult } from '../types';

export interface QuickCatalogInput {
  bookQuantity: number;
  pageWidthCm: number;
  pageHeightCm: number;
  bindOrientation?: 'left_bind' | 'top_bind';
  totalPages: number; // total pages including 4 cover pages
  coverPaperId: string;
  innerPaperId: string;
  coverSideCount?: 1 | 2;
  innerSideCount?: 1 | 2;
  coverLaminationMode?: LaminationMode;
  coverLaminationSides?: 1 | 2;
  innerLaminationMode?: LaminationMode;
  bindingType: BindingType | 'auto';
  includeCutting?: boolean;
  includeCreasingCover?: boolean;
  bookHolePunchCount?: number; // holes per sheet (Tr.18)
  marginConfig?: MarginConfig;
}

const BINDING_LABELS: Record<BindingType, string> = {
  staple: 'Đóng ghim quyển',
  glue: 'Đóng keo gáy',
  spiral: 'Đóng lò xo',
};

function findPaper(id: string) {
  const p = PAGE_02_PAPER_STOCK.find(x => x.id === id || x.name === id);
  if (!p) throw new Error(`Không tìm thấy loại giấy: ${id}`);
  return p;
}

function evaluateCatalogBinding(
  input: QuickCatalogInput,
  bindingType: BindingType,
  spreadW: number,
  spreadH: number,
  marginConfig: MarginConfig
): {
  alternative: QuoteAlternative;
  warnings: string[];
  vatAmount: number;
  costTotalIncVat: number;
  costUnitIncVat: number;
  marginRate: number;
} {
  const warnings: string[] = [];
  const coverPaper = findPaper(input.coverPaperId);
  const innerPaper = findPaper(input.innerPaperId);

  if (bindingType === 'staple' && input.totalPages % 4 !== 0) {
    warnings.push(
      `Đóng ghim quyển yêu cầu tổng số trang chia hết cho 4 (đang nhập ${input.totalPages} trang — hệ thống tạm làm tròn lên bội 4 để tính khổ trải).`
    );
  }

  const minSpread = Math.min(spreadW, spreadH);
  const maxSpread = Math.max(spreadW, spreadH);
  if (minSpread > 33 || maxSpread > 130) {
    warnings.push(
      `Khổ trải (${spreadW}×${spreadH} cm) vượt khổ máy in nhanh tối đa 33×130 cm — cần chia tờ rời hoặc chuyển Offset.`
    );
  }

  const coverSheets = input.bookQuantity; // 1 spread sheet = 4 cover pages
  const innerPagesCount = Math.max(0, input.totalPages - 4);
  const innerSpreadsPerBook = innerPagesCount / 4;
  const innerSheets = Math.ceil(input.bookQuantity * innerSpreadsPerBook);
  const totalSheets = coverSheets + innerSheets;

  const spreadA4Factor = getSheetToA4Factor(spreadW, spreadH, false);
  const coverSides: 1 | 2 = input.coverSideCount ?? 2;
  const innerSides: 1 | 2 = input.innerSideCount ?? 2;

  const coverA4Pages = coverSheets * spreadA4Factor * coverSides;
  const innerA4Pages = innerSheets * spreadA4Factor * innerSides;
  const totalA4Pages = coverA4Pages + innerA4Pages;

  // 1. Paper stock (cover + inner)
  const coverSheetPrice = getPaperSheetPrice(coverPaper.id, spreadW, spreadH);
  const innerSheetPrice = getPaperSheetPrice(innerPaper.id, spreadW, spreadH);
  const coverPaperCost = Math.round(coverSheets * coverSheetPrice);
  const innerPaperCost = Math.round(innerSheets * innerSheetPrice);

  // 2. Digital print (single non-progressive tier for whole job)
  const printInfo = calcDigitalPrintCost(totalA4Pages, 'giay_decal_giay', warnings);

  // 3. Lamination (cover + optional inner)
  const coverLamInfo = calcLaminationCost({
    mode: input.coverLaminationMode || 'none',
    sideCount: input.coverLaminationSides ?? 1,
    sheets: coverSheets,
    sheetW: spreadW,
    sheetH: spreadH,
    isDecal: false,
    warnings,
  });

  const innerLamInfo = calcLaminationCost({
    mode: input.innerLaminationMode || 'none',
    sideCount: innerSides,
    sheets: innerSheets,
    sheetW: spreadW,
    sheetH: spreadH,
    isDecal: false,
    warnings,
  });

  // 4. Binding (Tr.13 & Tr.14)
  const bindingInfo = calcBindingCost(input.bookQuantity, bindingType, warnings);

  // 5. Cutting (Tr.12)
  let cuttingCost = 0;
  let tayCount = 0;
  if (input.includeCutting !== false) {
    const perTay =
      (coverPaper.cutSheetsPerTayKey && PAGE_12_SHEETS_PER_TAY[coverPaper.cutSheetsPerTayKey]) ||
      300;
    tayCount = Math.ceil(totalSheets / perTay);
    cuttingCost = tayCount * 20000;
  }

  // 6. Optional Cover Creasing (Tr.15)
  const creaseInfo = input.includeCreasingCover
    ? calcCreasingCost({
        sheets: coverSheets,
        sheetW: spreadW,
        sheetH: spreadH,
        gsm: coverPaper.gsm,
        creaseLines: bindingType === 'glue' ? 2 : 1,
        warnings,
      })
    : { total: 0, unitPerSheet: 0 };

  // 7. Optional Book Hole Punch (Tr.18)
  const holesPerSheet = Number(input.bookHolePunchCount) || 0;
  const sheetsPerBook = 1 + innerSpreadsPerBook;
  const bookHoleInfo =
    holesPerSheet > 0
      ? calcBookHolePunchCost(input.bookQuantity, sheetsPerBook, holesPerSheet)
      : { total: 0, totalHoles: 0, unitPrice: 0, minJob: 0 };

  const costExVat =
    coverPaperCost +
    innerPaperCost +
    printInfo.total +
    coverLamInfo.total +
    innerLamInfo.total +
    bindingInfo.total +
    cuttingCost +
    creaseInfo.total +
    bookHoleInfo.total;

  const financials = applyVatAndMargin(costExVat, input.bookQuantity, marginConfig);

  const breakdown: Record<string, number | string | boolean | null> = {
    quy_cach: `${input.bookQuantity} quyển • ${input.totalPages} trang (${input.pageWidthCm}×${input.pageHeightCm} cm)`,
    kho_trai_in: `${spreadW}×${spreadH} cm (hệ số ${spreadA4Factor} tr.A4/tờ)`,
    giay_bia: `${coverPaper.name} (${coverSheets} tờ trải)`,
    giay_ruot: `${innerPaper.name} (${innerSheets} tờ trải)`,
    tong_trang_A4: Number(totalA4Pages.toFixed(2)),
    moc_gia_in: `${printInfo.tierLabel} (${printInfo.unitPrice.toLocaleString('vi-VN')}đ/tr.A4)`,
    phi_giay_bia: coverPaperCost,
    phi_giay_ruot: innerPaperCost,
    phi_in_nhanh: printInfo.total,
    phi_can_mang_bia: coverLamInfo.total,
    phi_can_mang_ruot: innerLamInfo.total,
    phi_dong_quyen: bindingInfo.total,
    don_gia_dong_quyen: `${bindingInfo.unitPerBook.toLocaleString('vi-VN')}đ/quyển`,
    phi_xen_thanh_pham: cuttingCost,
    so_tay_xen: tayCount,
    phi_can_gan_bia: creaseInfo.total,
    phi_duc_lo_sach: bookHoleInfo.total,
    gia_von_chua_vat: financials.costTotal,
    vat_8_phan_tram: financials.vatAmount,
    gia_von_co_vat: financials.costTotalIncVat,
    gia_ban_du_kien: financials.sellTotal,
  };

  return {
    alternative: {
      method: BINDING_LABELS[bindingType],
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

export function calculateQuickCatalog(input: QuickCatalogInput, _ctx?: PricingContext): QuoteResult {
  if (!Number.isFinite(input.bookQuantity) || input.bookQuantity <= 0) {
    throw new Error('Số lượng quyển phải lớn hơn 0');
  }
  if (!Number.isFinite(input.pageWidthCm) || input.pageWidthCm <= 0 || !Number.isFinite(input.pageHeightCm) || input.pageHeightCm <= 0) {
    throw new Error('Kích thước trang đơn phải lớn hơn 0');
  }
  if (!Number.isFinite(input.totalPages) || input.totalPages < 4) {
    throw new Error('Tổng số trang Catalog tối thiểu là 4 trang');
  }

  const bindOrientation = input.bindOrientation || 'left_bind';
  const spreadW =
    bindOrientation === 'top_bind'
      ? Number(input.pageWidthCm.toFixed(2))
      : Number((input.pageWidthCm * 2).toFixed(2));
  const spreadH =
    bindOrientation === 'top_bind'
      ? Number((input.pageHeightCm * 2).toFixed(2))
      : Number(input.pageHeightCm.toFixed(2));

  const marginConfig: MarginConfig = input.marginConfig || { mode: 'margin_35' };
  const bindings: BindingType[] =
    input.bindingType === 'auto'
      ? ['staple', 'glue', 'spiral']
      : [input.bindingType];

  const evaluated = bindings.map(b =>
    evaluateCatalogBinding(input, b, spreadW, spreadH, marginConfig)
  );
  evaluated.sort((a, b) => a.alternative.costTotal - b.alternative.costTotal);
  const best = evaluated[0];

  return {
    productType: 'quick_catalog',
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
