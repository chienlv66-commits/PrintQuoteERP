import {
  PAGE_04_ENVELOPE_BLANKS,
  type EnvelopeSizeId,
} from '../bigprint/bigprintData';
import {
  applyVatAndMargin,
  calcDigitalPrintCost,
  calcVariableDataCost,
  findTierByRange,
  type MarginConfig,
  type VariableDataType,
} from '../bigprint/bigprintHelpers';
import type { PricingContext, QuoteAlternative, QuoteResult } from '../types';

export interface QuickEnvelopeInput {
  quantity: number;
  envelopeSize: EnvelopeSizeId;
  sideCount?: 1 | 2;
  variableDataType?: VariableDataType;
  variableDataOwnCut?: boolean;
  marginConfig?: MarginConfig;
}

export function calculateQuickEnvelope(input: QuickEnvelopeInput, _ctx?: PricingContext): QuoteResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error('Số lượng phong bì phải lớn hơn 0');
  }

  const envMeta = PAGE_04_ENVELOPE_BLANKS[input.envelopeSize];
  if (!envMeta) {
    throw new Error(`Không tìm thấy loại phôi phong bì: ${input.envelopeSize}`);
  }

  const warnings: string[] = [];
  const sideCount: 1 | 2 = input.sideCount ?? 1;
  const marginConfig: MarginConfig = input.marginConfig || { mode: 'margin_35' };

  if (input.envelopeSize === 'A5_off120' && input.quantity === 100) {
    warnings.push(
      'PDF Tr.4 (Phôi phong bì A5) bị trùng mốc số 100 cái (715đ vs 710đ) — hệ thống tạm áp mức an toàn 715đ/cái.'
    );
  }
  warnings.push('Lưu ý Bigprint (Tr.4): Nắp phôi phong bì gấp dán sẵn chưa có keo chờ, chưa có băng dính 2 mặt.');
  if (input.quantity >= 1000) {
    warnings.push(
      'Với số lượng lớn (>= 1.000 cái), có thể đối chiếu thêm in Offset phong bì (tham khảo 5.000 PB A6 OFF120 ~ 763đ/cái chưa VAT).'
    );
  }

  const blankTier = findTierByRange(envMeta.tiers, input.quantity, true);
  const blankCost = Math.round(blankTier.price * input.quantity);

  const totalA4Pages = input.quantity * envMeta.a4FactorPerSide * sideCount;
  const printInfo = calcDigitalPrintCost(totalA4Pages, 'in_phoi_phong_bi', warnings);

  const varDataCost = calcVariableDataCost(
    input.quantity,
    input.variableDataType || 'none',
    Boolean(input.variableDataOwnCut),
    warnings
  );

  const costExVat = blankCost + printInfo.total + varDataCost;
  const financials = applyVatAndMargin(costExVat, input.quantity, marginConfig);

  const methodLabel = `${envMeta.name} • In ${sideCount} mặt`;
  const breakdown: Record<string, number | string | boolean | null> = {
    loai_phoi: envMeta.name,
    so_luong: input.quantity,
    so_mat_in: sideCount,
    don_gia_phoi: blankTier.price,
    phi_phoi_phong_bi: blankCost,
    he_so_trang_A4: envMeta.a4FactorPerSide,
    tong_trang_A4: totalA4Pages,
    moc_gia_in: `${printInfo.tierLabel} (${printInfo.unitPrice.toLocaleString('vi-VN')}đ/tr.A4)`,
    phi_in_phoi: printInfo.total,
    phi_du_lieu_bien_doi: varDataCost,
    gia_von_chua_vat: financials.costTotal,
    vat_8_phan_tram: financials.vatAmount,
    gia_von_co_vat: financials.costTotalIncVat,
    gia_ban_du_kien: financials.sellTotal,
  };

  const alt: QuoteAlternative = {
    method: methodLabel,
    costTotal: financials.costTotal,
    costUnit: financials.costUnit,
    sellUnit: financials.sellUnit,
    sellTotal: financials.sellTotal,
    breakdown,
  };

  return {
    productType: 'quick_envelope',
    selectedMethod: methodLabel,
    costTotal: financials.costTotal,
    costUnit: financials.costUnit,
    vatAmount: financials.vatAmount,
    costTotalIncVat: financials.costTotalIncVat,
    costUnitIncVat: financials.costUnitIncVat,
    sellUnit: financials.sellUnit,
    sellTotal: financials.sellTotal,
    marginRate: financials.marginRate,
    warnings,
    breakdown,
    alternatives: [alt],
  };
}
