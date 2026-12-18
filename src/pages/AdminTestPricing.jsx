import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { runPricingEngine } from '../pricing/engine';
import {
    PAGE_02_PAPER_STOCK,
    PAPER_SHEET_OPTIONS,
    DECAL_TYPES,
    PAGE_04_ENVELOPE_BLANKS,
} from '../pricing/bigprint/bigprintData';
import { getSheetToA4Factor } from '../pricing/bigprint/bigprintHelpers';
import { Settings, Calculator, AlertTriangle, CheckCircle, Database, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import seedData from '../data/seed-from-excel.json';

const BREAKDOWN_LABELS = {
    vat_lieu: 'Vật liệu',
    loai_decal: 'Loại Decal',
    nhom_gia_in: 'Nhóm bảng in nhanh',
    loai_phoi: 'Loại phôi phong bì',
    quy_cach: 'Quy cách ấn phẩm',
    kho_to_in: 'Khổ tờ in',
    kho_trai_in: 'Khổ trải in',
    so_con_tren_to: 'Số con / tờ',
    so_tem_tren_to: 'Số tem / tờ',
    huong_binh: 'Hướng bình bài',
    so_to_in: 'Số tờ in',
    so_luong: 'Số lượng',
    so_mat_in: 'Số mặt in',
    he_so_trang_A4: 'Hệ số quy đổi A4',
    tong_trang_A4: 'Tổng số trang A4',
    moc_gia_in: 'Bậc giá in áp dụng',
    giay_bia: 'Giấy bìa',
    giay_ruot: 'Giấy ruột',
    don_gia_phoi: 'Đơn giá phôi',
    don_gia_phoi_decal: 'Đơn giá phôi decal / tờ',
    phi_giay: 'Tiền giấy',
    phi_giay_bia: 'Tiền giấy bìa',
    phi_giay_ruot: 'Tiền giấy ruột',
    phi_giay_boi_them: 'Tiền giấy lớp bồi thêm',
    phi_phoi_decal: 'Tiền phôi decal',
    phi_phoi_phong_bi: 'Tiền phôi phong bì',
    phi_in_nhanh: 'Tiền in nhanh',
    phi_in_phoi: 'Tiền in phôi phong bì',
    phi_can_mang: 'Tiền cán màng',
    chi_tiet_can_mang: 'Chi tiết cán màng',
    phi_can_mang_bia: 'Tiền cán màng bìa',
    phi_can_mang_ruot: 'Tiền cán màng ruột',
    phi_xen: 'Tiền xén',
    phi_xen_thanh_pham: 'Tiền xén thành phẩm',
    so_tay_xen: 'Số tay xén',
    phi_be_kts: 'Tiền bế giấy KTS',
    phi_be_decal: 'Tiền bế decal',
    bang_be_ap_dung: 'Bảng bế áp dụng',
    phi_duc_lo: 'Tiền đục lỗ tag',
    phi_duc_lo_sach: 'Tiền đục lỗ sách',
    phi_can_gan: 'Tiền cấn gân / răng cưa',
    phi_can_gan_bia: 'Tiền cấn gáy bìa',
    phi_boi: 'Tiền bồi giấy',
    phi_dong_quyen: 'Tiền đóng quyển',
    don_gia_dong_quyen: 'Đơn giá đóng quyển',
    phi_du_lieu_bien_doi: 'Tiền dữ liệu biến đổi',
    gia_von_chua_vat: 'Giá vốn chưa VAT',
    vat_8_phan_tram: 'Thuế VAT (8%)',
    gia_von_co_vat: 'Giá vốn có VAT (8%)',
    gia_ban_du_kien: 'Giá bán dự kiến',
};

const PRINT_GROUP_LABELS = {
    giay_decal_giay: 'Giấy thường / Decal giấy',
    decal_bac_trong_nhua: 'Decal bạc / trong / nhựa',
    decal_vo: 'Decal vỡ',
    in_phoi_phong_bi: 'In phôi phong bì',
};

const MONEY_KEYS = new Set([
    'don_gia_phoi',
    'don_gia_phoi_decal',
    'phi_giay',
    'phi_giay_bia',
    'phi_giay_ruot',
    'phi_giay_boi_them',
    'phi_phoi_decal',
    'phi_phoi_phong_bi',
    'phi_in_nhanh',
    'phi_in_phoi',
    'phi_can_mang',
    'phi_can_mang_bia',
    'phi_can_mang_ruot',
    'phi_xen',
    'phi_xen_thanh_pham',
    'phi_be_kts',
    'phi_be_decal',
    'phi_duc_lo',
    'phi_duc_lo_sach',
    'phi_can_gan',
    'phi_can_gan_bia',
    'phi_boi',
    'phi_dong_quyen',
    'phi_du_lieu_bien_doi',
    'gia_von_chua_vat',
    'vat_8_phan_tram',
    'gia_von_co_vat',
    'gia_ban_du_kien',
]);

export default function AdminTestPricing() {
    const { transferQuoteToOrder } = useAppContext();
    const navigate = useNavigate();

    // Product Type
    const [productType, setProductType] = useState('quick_paper');

    // Common Bigprint Margin & VAT Settings
    const [marginMode, setMarginMode] = useState('margin_35');
    const [markupPercent, setMarkupPercent] = useState(30);
    const [applyMarginOnVat, setApplyMarginOnVat] = useState(false);

    // Common Dimensions / Qty
    const [quantity, setQuantity] = useState(100);
    const [widthCm, setWidthCm] = useState(5.4);
    const [heightCm, setHeightCm] = useState(9.0);
    const [sideCount, setSideCount] = useState(2);

    // Quick Paper (Bigprint)
    const [paperId, setPaperId] = useState('C300');
    const [paperSheetSize, setPaperSheetSize] = useState('auto');
    const [paperLamMode, setPaperLamMode] = useState('thermal_matte');
    const [paperLamSides, setPaperLamSides] = useState(2);
    const [paperFinishing, setPaperFinishing] = useState('cut');
    const [handLineScore, setHandLineScore] = useState(false);
    const [weedSmallLabel, setWeedSmallLabel] = useState(false);
    const [holePunch, setHolePunch] = useState('none');
    const [creasingLines, setCreasingLines] = useState(0);
    const [mountingType, setMountingType] = useState('none');
    const [mountingPerfPasses, setMountingPerfPasses] = useState(0);
    const [varDataType, setVarDataType] = useState('none');
    const [varDataOwnCut, setVarDataOwnCut] = useState(false);

    // Decal Quick (Bigprint)
    const [decalId, setDecalId] = useState('decal_giay_LH');
    const [decalSheetSize, setDecalSheetSize] = useState('auto');
    const [decalSideCount, setDecalSideCount] = useState(1);
    const [decalLamMode, setDecalLamMode] = useState('tape_gloss');
    const [decalFinishing, setDecalFinishing] = useState('auto');

    // Catalog (Bigprint)
    const [bookQuantity, setBookQuantity] = useState(10);
    const [totalPages, setTotalPages] = useState(28);
    const [pageWidthCm, setPageWidthCm] = useState(21);
    const [pageHeightCm, setPageHeightCm] = useState(29.7);
    const [bindOrientation, setBindOrientation] = useState('left_bind');
    const [coverPaperId, setCoverPaperId] = useState('C250');
    const [innerPaperId, setInnerPaperId] = useState('C150');
    const [coverSideCount, setCoverSideCount] = useState(2);
    const [innerSideCount, setInnerSideCount] = useState(2);
    const [coverLamMode, setCoverLamMode] = useState('thermal_matte');
    const [coverLamSides, setCoverLamSides] = useState(1);
    const [innerLamMode, setInnerLamMode] = useState('none');
    const [bindingType, setBindingType] = useState('auto');
    const [catalogIncludeCut, setCatalogIncludeCut] = useState(true);
    const [catalogCreaseCover, setCatalogCreaseCover] = useState(false);
    const [bookHolesPerSheet, setBookHolesPerSheet] = useState(0);

    // Envelope (Bigprint)
    const [envelopeSize, setEnvelopeSize] = useState('A5_off120');
    const [envelopeSideCount, setEnvelopeSideCount] = useState(1);

    // Offset Card Finishing (Legacy intact)
    const [offMaterialId, setOffMaterialId] = useState('C300 thường');
    const [printMode, setPrintMode] = useState('ntn');
    const [printColor, setPrintColor] = useState(4);
    const [offLaminate, setOffLaminate] = useState('none');
    const [offMount, setOffMount] = useState('none');
    const [offCut, setOffCut] = useState('normal');
    const [offDrill, setOffDrill] = useState('none');
    const [offDiecut, setOffDiecut] = useState('none');
    const [offUv, setOffUv] = useState('none');
    const [offFoil, setOffFoil] = useState('none');
    const [wasteOverride, setWasteOverride] = useState('');
    const [formatOverride, setFormatOverride] = useState('auto');

    // Output state
    const [result, setResult] = useState(null);
    const [selectedAltMethod, setSelectedAltMethod] = useState(null);
    const [showRawJson, setShowRawJson] = useState(false);
    const [error, setError] = useState('');

    const currentDecalMeta = useMemo(
        () => DECAL_TYPES.find(d => d.id === decalId) || DECAL_TYPES[0],
        [decalId]
    );

    const catalogSpreadPreview = useMemo(() => {
        const w = Number(pageWidthCm) || 0;
        const h = Number(pageHeightCm) || 0;
        const sw = bindOrientation === 'top_bind' ? w : w * 2;
        const sh = bindOrientation === 'top_bind' ? h * 2 : h;
        return {
            w: Number(sw.toFixed(1)),
            h: Number(sh.toFixed(1)),
            factor: sw > 0 && sh > 0 ? getSheetToA4Factor(sw, sh, false) : 0,
        };
    }, [pageWidthCm, pageHeightCm, bindOrientation]);

    const handleDecalChange = (nextDecalId) => {
        setDecalId(nextDecalId);
        const meta = DECAL_TYPES.find(d => d.id === nextDecalId);
        if (meta && decalSheetSize !== 'auto' && !meta.availableSheets.includes(decalSheetSize)) {
            setDecalSheetSize('auto');
        }
    };

    const handleCalculate = () => {
        try {
            setError('');
            const marginConfig = {
                mode: marginMode,
                markupPercent: Number(markupPercent) || 0,
                applyOnVatCost: applyMarginOnVat,
            };

            let payload;
            if (productType === 'quick_paper') {
                payload = {
                    productType,
                    quantity: Number(quantity),
                    widthCm: Number(widthCm),
                    heightCm: Number(heightCm),
                    materialId: paperId,
                    sideCount: Number(sideCount),
                    sheetSize: paperSheetSize,
                    laminationMode: paperLamMode,
                    laminationSides: Number(paperLamSides),
                    finishingMethod: paperFinishing,
                    handLineScore,
                    weedSmallLabel,
                    holePunch,
                    creasingLines: Number(creasingLines) || 0,
                    mountingType,
                    mountingPerforationPasses: Number(mountingPerfPasses) || 0,
                    variableDataType: varDataType,
                    variableDataOwnCut: varDataOwnCut,
                    marginConfig,
                };
            } else if (productType === 'decal_quick') {
                payload = {
                    productType,
                    quantity: Number(quantity),
                    widthCm: Number(widthCm),
                    lengthCm: Number(heightCm),
                    materialCode: decalId,
                    sideCount: Number(decalSideCount),
                    sheetSize: decalSheetSize,
                    laminationMode: decalLamMode,
                    finishingType: decalFinishing,
                    handLineScore,
                    variableDataType: varDataType,
                    variableDataOwnCut: varDataOwnCut,
                    marginConfig,
                };
            } else if (productType === 'quick_catalog') {
                payload = {
                    productType,
                    bookQuantity: Number(bookQuantity),
                    pageWidthCm: Number(pageWidthCm),
                    pageHeightCm: Number(pageHeightCm),
                    bindOrientation,
                    totalPages: Number(totalPages),
                    coverPaperId,
                    innerPaperId,
                    coverSideCount: Number(coverSideCount),
                    innerSideCount: Number(innerSideCount),
                    coverLaminationMode: coverLamMode,
                    coverLaminationSides: Number(coverLamSides),
                    innerLaminationMode: innerLamMode,
                    bindingType,
                    includeCutting: catalogIncludeCut,
                    includeCreasingCover: catalogCreaseCover,
                    bookHolePunchCount: Number(bookHolesPerSheet) || 0,
                    marginConfig,
                };
            } else if (productType === 'quick_envelope') {
                payload = {
                    productType,
                    quantity: Number(quantity),
                    envelopeSize,
                    sideCount: Number(envelopeSideCount),
                    variableDataType: varDataType,
                    variableDataOwnCut: varDataOwnCut,
                    marginConfig,
                };
            } else if (productType === 'offset_card') {
                payload = {
                    productType,
                    quantity: Number(quantity),
                    widthCm: Number(widthCm),
                    heightCm: Number(heightCm),
                    materialCode: offMaterialId,
                    printMode,
                    printColor: Number(printColor),
                    laminate: offLaminate,
                    mount: offMount,
                    cut: offCut,
                    drill: offDrill,
                    diecut: offDiecut,
                    uv: offUv,
                    foil: offFoil,
                    wasteSheetsOverride: wasteOverride ? Number(wasteOverride) : undefined,
                    formatOverride,
                };
            } else {
                throw new Error('Loại sản phẩm không được hỗ trợ');
            }

            const r = runPricingEngine(payload);
            setResult(r);
            setSelectedAltMethod(r.selectedMethod);
        } catch (err) {
            setError(err.message);
            setResult(null);
            setSelectedAltMethod(null);
        }
    };

    const activeAlternative = useMemo(() => {
        if (!result) return null;
        if (selectedAltMethod && result.alternatives?.length) {
            const found = result.alternatives.find(a => a.method === selectedAltMethod);
            if (found) return found;
        }
        return {
            method: result.selectedMethod,
            costTotal: result.costTotal,
            costUnit: result.costUnit,
            sellUnit: result.sellUnit,
            sellTotal: result.sellTotal,
            breakdown: result.breakdown,
        };
    }, [result, selectedAltMethod]);

    const handleTransferToOrder = () => {
        if (!result || !activeAlternative) return;
        const isBigprint = productType !== 'offset_card';
        const qtyToSend = productType === 'quick_catalog' ? Number(bookQuantity) : Number(quantity);
        const nameMap = {
            quick_paper: 'In Nhanh Giấy',
            decal_quick: `In Decal (${currentDecalMeta.name})`,
            quick_catalog: `Catalog ${totalPages} trang`,
            quick_envelope: PAGE_04_ENVELOPE_BLANKS[envelopeSize]?.name || 'In Phong Bì',
            offset_card: 'In Offset (Thẻ bài)',
        };
        const materialLabel =
            productType === 'quick_paper'
                ? paperId
                : productType === 'decal_quick'
                ? currentDecalMeta.name
                : productType === 'quick_catalog'
                ? `Bìa ${coverPaperId} / Ruột ${innerPaperId}`
                : productType === 'quick_envelope'
                ? envelopeSize
                : offMaterialId;
        const dimLabel =
            productType === 'quick_catalog'
                ? `${pageWidthCm}×${pageHeightCm}cm`
                : productType === 'quick_envelope'
                ? envelopeSize.split('_')[0]
                : `${widthCm}×${heightCm}cm`;

        const quoteData = {
            productName: nameMap[productType] || 'Báo giá in',
            material: materialLabel,
            dimensions: dimLabel,
            quantity: qtyToSend,
            unitPrice: Math.round(activeAlternative.sellUnit),
            totalPrice: Math.round(activeAlternative.sellTotal),
            specs: isBigprint
                ? `Phương án: ${activeAlternative.method}`
                : `Mặt in: ${printMode === 'ntn' ? '2 mặt' : '1 mặt'}`,
            processing: isBigprint
                ? String(activeAlternative.breakdown?.chi_tiet_can_mang || '')
                : `Cán: ${offLaminate !== 'none' ? 'Có' : 'Không'}, Xén: ${offCut !== 'none' ? 'Có' : 'Không'}`,
        };
        transferQuoteToOrder(quoteData);
        navigate('/create-order');
    };

    const fmt = (n) => Math.round(n || 0).toLocaleString('vi-VN');
    const isBigprintMode = productType !== 'offset_card';

    const activeBreakdown = activeAlternative?.breakdown || {};
    const activeCostExVat = activeAlternative?.costTotal || 0;
    const activeVat = Math.round(activeCostExVat * 0.08);
    const activeCostIncVat = activeCostExVat + activeVat;

    return (
        <div className="max-w-screen-xl mx-auto space-y-6 pb-20">
            <style>{`
                .label { display:block; font-size:.72rem; font-weight:700; color:#475569; text-transform:uppercase; margin-bottom:4px; }
                .inp { width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; font-size:.875rem; background:white; outline:none; }
                .inp:focus { border-color:#3b82f6; box-shadow:0 0 0 3px rgba(59,130,246,.15); }
                .chk { width:17px; height:17px; accent-color:#3b82f6; cursor:pointer; }
            `}</style>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div className="flex items-center gap-3">
                    <Database className="text-blue-600" size={28} />
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Bảng Tính In Nhanh (Bigprint) &amp; Offset</h1>
                        <p className="text-sm text-slate-500">
                            In Nhanh áp dụng chuẩn 18 bảng giá gốc Bigprint (chưa VAT 8%, không lũy tiến) • Giữ nguyên In Offset Thẻ bài
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Input */}
                <div className="lg:col-span-5 space-y-4">
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                        <h2 className="font-bold flex items-center gap-2 text-slate-700">
                            <Settings size={18} /> Tham số tính toán
                        </h2>

                        <div>
                            <label className="label">Loại sản phẩm / Bảng tính</label>
                            <select
                                className="inp font-semibold text-slate-800"
                                value={productType}
                                onChange={e => {
                                    setProductType(e.target.value);
                                    setResult(null);
                                    setError('');
                                }}
                            >
                                <option value="quick_paper">In Nhanh Giấy (Card, Tờ rơi, Tag, Hộp KTS)</option>
                                <option value="decal_quick">Decal In Nhanh (Giấy, Nhựa, Trong, Bạc, Vỡ)</option>
                                <option value="quick_catalog">Catalog / Sách / Đóng quyển (Ghim, Keo, Lò xo)</option>
                                <option value="quick_envelope">In Phôi Phong Bì Gấp Dán Sẵn (A6, A5, A4)</option>
                                <option value="offset_card">In Offset (Thẻ bài)</option>
                            </select>
                        </div>

                        {/* QUICK PAPER FORM */}
                        {productType === 'quick_paper' && (
                            <>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="label">Số lượng</label>
                                        <input type="number" min="1" className="inp font-bold" value={quantity} onChange={e => setQuantity(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Rộng (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={widthCm} onChange={e => setWidthCm(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Dài (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Loại giấy (Tr.2)</label>
                                        <select className="inp" value={paperId} onChange={e => setPaperId(e.target.value)}>
                                            {PAGE_02_PAPER_STOCK.map(p => (
                                                <option key={p.id} value={p.id}>{p.name} ({p.A4}đ/A4)</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Số mặt in</label>
                                        <select className="inp" value={sideCount} onChange={e => setSideCount(Number(e.target.value))}>
                                            <option value={1}>1 mặt</option>
                                            <option value={2}>2 mặt</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Khổ tờ in (Bình bài lề 1.5cm, khe 0.2cm)</label>
                                    <select className="inp" value={paperSheetSize} onChange={e => setPaperSheetSize(e.target.value)}>
                                        <option value="auto">Tự động thử các khổ &amp; chọn RẺ NHẤT</option>
                                        {PAPER_SHEET_OPTIONS.map(s => (
                                            <option key={s.key} value={s.key}>{s.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="border-t border-slate-200 pt-3 space-y-3">
                                    <p className="text-xs font-bold text-slate-500 uppercase">Gia công sau in</p>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="label">Cắt / Bế thành phẩm</label>
                                            <select className="inp" value={paperFinishing} onChange={e => setPaperFinishing(e.target.value)}>
                                                <option value="cut">Xén thành phẩm (Tr.12)</option>
                                                <option value="kts_diecut">Bế nhãn / hộp KTS (Tr.5)</option>
                                                <option value="none">Chỉ in (không xén/bế)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="label">Đục lỗ Tag / Mác (Tr.11)</label>
                                            <select className="inp" value={holePunch} onChange={e => setHolePunch(e.target.value)}>
                                                <option value="none">Không đục lỗ</option>
                                                <option value="thuong">Mác thường</option>
                                                <option value="boi">Mác bồi</option>
                                            </select>
                                        </div>
                                    </div>

                                    {paperFinishing === 'cut' && (
                                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                            <input type="checkbox" className="chk" checked={handLineScore} onChange={e => setHandLineScore(e.target.checked)} />
                                            Kẻ tay (+5.000đ/tờ in)
                                        </label>
                                    )}
                                    {paperFinishing === 'kts_diecut' && (
                                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                            <input type="checkbox" className="chk" checked={weedSmallLabel} onChange={e => setWeedSmallLabel(e.target.checked)} />
                                            Bóc lề nhãn nhỏ ≤ 5×9cm (+200đ/tờ)
                                        </label>
                                    )}

                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="col-span-2">
                                            <label className="label">Cán màng (Tr.8-10)</label>
                                            <select className="inp" value={paperLamMode} onChange={e => setPaperLamMode(e.target.value)}>
                                                <option value="none">Không cán màng</option>
                                                <option value="thermal_matte">Cán màng nhiệt MỜ</option>
                                                <option value="thermal_gloss">Cán màng nhiệt BÓNG</option>
                                                <option value="tape_matte">Cán băng keo MỜ</option>
                                                <option value="tape_gloss">Cán băng keo BÓNG</option>
                                                <option value="special_2layer">Màng 2 lớp đặc biệt (1.000đ/A4)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="label">Số mặt cán</label>
                                            <select className="inp" value={paperLamSides} onChange={e => setPaperLamSides(Number(e.target.value))} disabled={paperLamMode === 'none'}>
                                                <option value={1}>1 mặt</option>
                                                <option value={2}>2 mặt</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="label">Cấn gân / Răng cưa (Tr.15)</label>
                                            <input type="number" min="0" max="10" className="inp" value={creasingLines} onChange={e => setCreasingLines(e.target.value)} placeholder="0 = không cấn" />
                                        </div>
                                        <div>
                                            <label className="label">Bồi giấy (Tr.17)</label>
                                            <select className="inp" value={mountingType} onChange={e => setMountingType(e.target.value)}>
                                                <option value="none">Không bồi</option>
                                                <option value="gap_doi">Bồi gập đôi</option>
                                                <option value="boi_3_lop">Bồi 3 lớp</option>
                                                <option value="2_manh_roi">2 mảnh rời bồi vào nhau</option>
                                            </select>
                                        </div>
                                    </div>

                                    {mountingType !== 'none' && (
                                        <div>
                                            <label className="label">Lượt răng cưa khi bồi Offset (100đ/lượt)</label>
                                            <input type="number" min="0" className="inp" value={mountingPerfPasses} onChange={e => setMountingPerfPasses(e.target.value)} />
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="label">Dữ liệu biến đổi (Tr.16)</label>
                                            <select className="inp" value={varDataType} onChange={e => setVarDataType(e.target.value)}>
                                                <option value="none">Không có</option>
                                                <option value="so_nhay_1">Số nhảy (1 vị trí)</option>
                                                <option value="so_nhay_2">Số nhảy (2 vị trí)</option>
                                                <option value="qr_1">QR / Mã vạch (1 vị trí)</option>
                                                <option value="qr_2">QR / Mã vạch (2 vị trí)</option>
                                            </select>
                                        </div>
                                        <div className="flex items-end pb-2">
                                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                                <input type="checkbox" className="chk" checked={varDataOwnCut} onChange={e => setVarDataOwnCut(e.target.checked)} disabled={varDataType === 'none'} />
                                                Khách tự cắt (+25%)
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* DECAL QUICK FORM */}
                        {productType === 'decal_quick' && (
                            <>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="label">Số lượng tem</label>
                                        <input type="number" min="1" className="inp font-bold" value={quantity} onChange={e => setQuantity(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Rộng (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={widthCm} onChange={e => setWidthCm(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Dài (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Loại Decal (Tr.3)</label>
                                    <select className="inp" value={decalId} onChange={e => handleDecalChange(e.target.value)}>
                                        {DECAL_TYPES.map(d => (
                                            <option key={d.id} value={d.id}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Khổ tờ Decal</label>
                                        <select className="inp" value={decalSheetSize} onChange={e => setDecalSheetSize(e.target.value)}>
                                            <option value="auto">Tự động so sánh khổ rẻ nhất</option>
                                            {currentDecalMeta.availableSheets.map(s => (
                                                <option key={s} value={s}>{s} cm</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Số mặt in</label>
                                        <select className="inp" value={decalSideCount} onChange={e => setDecalSideCount(Number(e.target.value))}>
                                            <option value={1}>1 mặt</option>
                                            <option value={2}>2 mặt</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Cán màng Decal (Tr.8-9)</label>
                                        <select className="inp" value={decalLamMode} onChange={e => setDecalLamMode(e.target.value)}>
                                            <option value="none">Không cán</option>
                                            <option value="tape_gloss">Băng keo BÓNG (Tr.8)</option>
                                            <option value="tape_matte">Băng keo MỜ (Tr.9)</option>
                                            <option value="thermal_gloss">Cán nhiệt BÓNG</option>
                                            <option value="thermal_matte">Cán nhiệt MỜ</option>
                                            <option value="special_2layer">Màng 2 lớp đặc biệt</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Gia công Bế / Xén (Tr.6-7, 12)</label>
                                        <select className="inp" value={decalFinishing} onChange={e => setDecalFinishing(e.target.value)}>
                                            <option value="auto">Tự động (So sánh Bế vs Xén)</option>
                                            <option value="diecut_curved">Bế đường cong / bo góc</option>
                                            <option value="diecut_straight">Bế kẻ thẳng</option>
                                            <option value="cut">Xén vuông (Tr.12)</option>
                                            <option value="none">Chỉ in (không bế/xén)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Dữ liệu biến đổi (Tr.16)</label>
                                        <select className="inp" value={varDataType} onChange={e => setVarDataType(e.target.value)}>
                                            <option value="none">Không có</option>
                                            <option value="so_nhay_1">Số nhảy (1 vị trí)</option>
                                            <option value="so_nhay_2">Số nhảy (2 vị trí)</option>
                                            <option value="qr_1">QR / Mã vạch (1 vị trí)</option>
                                            <option value="qr_2">QR / Mã vạch (2 vị trí)</option>
                                        </select>
                                    </div>
                                    <div className="flex items-end pb-2">
                                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                            <input type="checkbox" className="chk" checked={varDataOwnCut} onChange={e => setVarDataOwnCut(e.target.checked)} disabled={varDataType === 'none'} />
                                            Khách tự cắt (+25%)
                                        </label>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* CATALOG FORM */}
                        {productType === 'quick_catalog' && (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Số lượng (quyển)</label>
                                        <input type="number" min="1" className="inp font-bold" value={bookQuantity} onChange={e => setBookQuantity(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Tổng số trang (cả 4tr bìa)</label>
                                        <input type="number" min="4" step="2" className="inp font-bold" value={totalPages} onChange={e => setTotalPages(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Rộng 1 trang đơn (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={pageWidthCm} onChange={e => setPageWidthCm(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Cao 1 trang đơn (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={pageHeightCm} onChange={e => setPageHeightCm(e.target.value)} />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Chiều đóng gáy</label>
                                        <select className="inp" value={bindOrientation} onChange={e => setBindOrientation(e.target.value)}>
                                            <option value="left_bind">Gáy trái (Dọc/Ngang - trải Rộng×2)</option>
                                            <option value="top_bind">Gáy trên (Lật lên - trải Cao×2)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Kiểu đóng quyển (Tr.13-14)</label>
                                        <select className="inp" value={bindingType} onChange={e => setBindingType(e.target.value)}>
                                            <option value="auto">Tự động so sánh (Ghim/Keo/Lò xo)</option>
                                            <option value="staple">Đóng ghim quyển</option>
                                            <option value="glue">Đóng keo gáy</option>
                                            <option value="spiral">Đóng lò xo</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-800">
                                    Khổ trải tính in: <b>{catalogSpreadPreview.w} × {catalogSpreadPreview.h} cm</b> → quy đổi <b>{catalogSpreadPreview.factor} trang A4 / tờ</b>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Giấy bìa</label>
                                        <select className="inp" value={coverPaperId} onChange={e => setCoverPaperId(e.target.value)}>
                                            {PAGE_02_PAPER_STOCK.map(p => (
                                                <option key={p.id} value={p.id}>{p.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Giấy ruột</label>
                                        <select className="inp" value={innerPaperId} onChange={e => setInnerPaperId(e.target.value)}>
                                            {PAGE_02_PAPER_STOCK.map(p => (
                                                <option key={p.id} value={p.id}>{p.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">In bìa</label>
                                        <select className="inp" value={coverSideCount} onChange={e => setCoverSideCount(Number(e.target.value))}>
                                            <option value={2}>2 mặt</option>
                                            <option value={1}>1 mặt</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">In ruột</label>
                                        <select className="inp" value={innerSideCount} onChange={e => setInnerSideCount(Number(e.target.value))}>
                                            <option value={2}>2 mặt</option>
                                            <option value={1}>1 mặt</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Cán màng bìa</label>
                                        <select className="inp" value={coverLamMode} onChange={e => setCoverLamMode(e.target.value)}>
                                            <option value="thermal_matte">Cán nhiệt MỜ</option>
                                            <option value="thermal_gloss">Cán nhiệt BÓNG</option>
                                            <option value="none">Không cán</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Mặt cán bìa</label>
                                        <select className="inp" value={coverLamSides} onChange={e => setCoverLamSides(Number(e.target.value))} disabled={coverLamMode === 'none'}>
                                            <option value={1}>1 mặt ngoài</option>
                                            <option value={2}>2 mặt</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-1">
                                    <div>
                                        <label className="label">Cán màng ruột</label>
                                        <select className="inp" value={innerLamMode} onChange={e => setInnerLamMode(e.target.value)}>
                                            <option value="none">Không cán ruột</option>
                                            <option value="thermal_matte">Cán nhiệt MỜ</option>
                                            <option value="thermal_gloss">Cán nhiệt BÓNG</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Đục lỗ sách (số lỗ/tờ - Tr.18)</label>
                                        <input type="number" min="0" className="inp" value={bookHolesPerSheet} onChange={e => setBookHolesPerSheet(e.target.value)} />
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-4 pt-1">
                                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                        <input type="checkbox" className="chk" checked={catalogIncludeCut} onChange={e => setCatalogIncludeCut(e.target.checked)} />
                                        Xén thành phẩm (Tr.12)
                                    </label>
                                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                        <input type="checkbox" className="chk" checked={catalogCreaseCover} onChange={e => setCatalogCreaseCover(e.target.checked)} />
                                        Cấn gáy bìa (Tr.15)
                                    </label>
                                </div>
                            </>
                        )}

                        {/* ENVELOPE FORM */}
                        {productType === 'quick_envelope' && (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Số lượng phong bì</label>
                                        <input type="number" min="1" className="inp font-bold" value={quantity} onChange={e => setQuantity(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="label">Số mặt in</label>
                                        <select className="inp" value={envelopeSideCount} onChange={e => setEnvelopeSideCount(Number(e.target.value))}>
                                            <option value={1}>1 mặt (Tiêu chuẩn)</option>
                                            <option value={2}>2 mặt</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="label">Loại phôi gấp dán sẵn (Tr.4)</label>
                                    <select className="inp" value={envelopeSize} onChange={e => setEnvelopeSize(e.target.value)}>
                                        {Object.entries(PAGE_04_ENVELOPE_BLANKS).map(([k, v]) => (
                                            <option key={k} value={k}>{v.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="label">Dữ liệu biến đổi (Tr.16)</label>
                                        <select className="inp" value={varDataType} onChange={e => setVarDataType(e.target.value)}>
                                            <option value="none">Không có</option>
                                            <option value="so_nhay_1">Số nhảy (1 vị trí)</option>
                                            <option value="so_nhay_2">Số nhảy (2 vị trí)</option>
                                            <option value="qr_1">QR / Mã vạch (1 vị trí)</option>
                                            <option value="qr_2">QR / Mã vạch (2 vị trí)</option>
                                        </select>
                                    </div>
                                    <div className="flex items-end pb-2">
                                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                            <input type="checkbox" className="chk" checked={varDataOwnCut} onChange={e => setVarDataOwnCut(e.target.checked)} disabled={varDataType === 'none'} />
                                            Khách tự cắt (+25%)
                                        </label>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* OFFSET CARD FORM (UNTOUCHED LOGIC) */}
                        {productType === 'offset_card' && (
                            <>
                                <div className="grid grid-cols-3 gap-3">
                                    <div><label className="label">Số lượng</label>
                                        <input type="number" className="inp" value={quantity} onChange={e => setQuantity(e.target.value)} />
                                    </div>
                                    <div><label className="label">Rộng (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={widthCm} onChange={e => setWidthCm(e.target.value)} />
                                    </div>
                                    <div><label className="label">Dài (cm)</label>
                                        <input type="number" step="0.1" className="inp" value={heightCm} onChange={e => setHeightCm(e.target.value)} />
                                    </div>
                                </div>
                                <div><label className="label">Mã Giấy (seed-from-excel)</label>
                                    <select className="inp" value={offMaterialId} onChange={e => setOffMaterialId(e.target.value)}>
                                        {seedData.materials.map(m => (
                                            <option key={m.id} value={m.name}>{m.name} {m.gsm ? `(${m.gsm}gsm)` : ''}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="label">Kiểu In</label>
                                        <select className="inp" value={printMode} onChange={e => setPrintMode(e.target.value)}>
                                            <option value="ntn">In 2 mặt</option>
                                            <option value="one_side">In 1 mặt</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Màu In</label>
                                        <select className="inp" value={printColor} onChange={e => setPrintColor(e.target.value)}>
                                            <option value={4}>4 Màu</option>
                                            <option value={3}>3 Màu</option>
                                            <option value={2}>2 Màu</option>
                                            <option value={1}>1 Màu</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Cán Màng</label>
                                        <select className="inp" value={offLaminate} onChange={e => setOffLaminate(e.target.value)}>
                                            <option value="none">Không cán</option>
                                            <option value="matte">Cán mờ</option>
                                            <option value="gloss">Cán bóng</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Bồi</label>
                                        <select className="inp" value={offMount} onChange={e => setOffMount(e.target.value)}>
                                            <option value="none">Không bồi</option>
                                            <option value="double_card">Bồi đôi thẻ</option>
                                            <option value="by_job">Bồi theo bài</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Xén</label>
                                        <select className="inp" value={offCut} onChange={e => setOffCut(e.target.value)}>
                                            <option value="normal">Xén thường</option>
                                            <option value="mounted">Xén bồi</option>
                                            <option value="by_design">Xén theo bài</option>
                                            <option value="none">Không xén</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Bế Khuôn</label>
                                        <select className="inp" value={offDiecut} onChange={e => setOffDiecut(e.target.value)}>
                                            <option value="none">Không bế</option>
                                            <option value="full_mold">Bế khuôn cả</option>
                                            <option value="half_mold">Bế khuôn nửa</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Phủ UV</label>
                                        <select className="inp" value={offUv} onChange={e => setOffUv(e.target.value)}>
                                            <option value="none">Không UV</option>
                                            <option value="under_500">UV Dưới 500 tờ</option>
                                            <option value="under_1000">UV Dưới 1000 tờ</option>
                                            <option value="over_1000">UV Trên 1000 tờ</option>
                                            <option value="one_side">UV 1 mặt</option>
                                            <option value="two_side">UV 2 mặt</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Ép Nhũ</label>
                                        <select className="inp" value={offFoil} onChange={e => setOffFoil(e.target.value)}>
                                            <option value="none">Không ép nhũ</option>
                                            <option value="foil">Ép nhũ</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Khoan lỗ</label>
                                        <select className="inp" value={offDrill} onChange={e => setOffDrill(e.target.value)}>
                                            <option value="none">Không khoan</option>
                                            <option value="drill">Khoan 1 lỗ</option>
                                        </select>
                                    </div>
                                    <div><label className="label">Bù hao (ghi đè)</label>
                                        <input type="number" className="inp" value={wasteOverride} onChange={e => setWasteOverride(e.target.value)} placeholder="Tự động" />
                                    </div>
                                    <div className="col-span-2"><label className="label">Khổ in (ép buộc)</label>
                                        <select className="inp border-amber-300" value={formatOverride} onChange={e => setFormatOverride(e.target.value)}>
                                            <option value="auto">Tự động (Tối ưu nhất)</option>
                                            <option value="650x430">650 x 430</option>
                                            <option value="545x395">545 x 395</option>
                                            <option value="395x360">395 x 360</option>
                                            <option value="430x325">430 x 325</option>
                                            <option value="395x272.5">395 x 272.5</option>
                                        </select>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Margin & VAT Policy for Bigprint */}
                        {isBigprintMode && (
                            <div className="border-t border-slate-200 pt-3 space-y-3">
                                <p className="text-xs font-bold text-slate-500 uppercase">Chính sách Giá bán LUCEA</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className={marginMode === 'markup_percent' ? '' : 'col-span-2'}>
                                        <label className="label">Cách tính giá bán</label>
                                        <select className="inp" value={marginMode} onChange={e => setMarginMode(e.target.value)}>
                                            <option value="margin_30">Biên lợi nhuận 30% (Giá vốn ÷ 0.7)</option>
                                            <option value="margin_35">Biên lợi nhuận 35% (Giá vốn ÷ 0.65)</option>
                                            <option value="margin_40">Biên lợi nhuận 40% (Giá vốn ÷ 0.6)</option>
                                            <option value="markup_percent">Cộng % Markup (+ %)</option>
                                        </select>
                                    </div>
                                    {marginMode === 'markup_percent' && (
                                        <div>
                                            <label className="label">% Markup</label>
                                            <input type="number" className="inp" value={markupPercent} onChange={e => setMarkupPercent(e.target.value)} />
                                        </div>
                                    )}
                                </div>
                                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                    <input type="checkbox" className="chk" checked={applyMarginOnVat} onChange={e => setApplyMarginOnVat(e.target.checked)} />
                                    Tính giá bán trên Giá vốn ĐÃ GỒM VAT 8% (mặc định tính trên giá chưa VAT)
                                </label>
                            </div>
                        )}

                        <button onClick={handleCalculate} className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors">
                            <Calculator size={18} /> Tính Báo Giá
                        </button>
                    </div>
                </div>

                {/* Results Output */}
                <div className="lg:col-span-7 space-y-4">
                    {error && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-3 font-semibold">
                            <AlertTriangle className="shrink-0" /> {error}
                        </div>
                    )}

                    {result && result.warnings && result.warnings.length > 0 && (
                        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-1.5">
                            <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
                                <AlertTriangle size={18} className="text-amber-600 shrink-0" />
                                Cảnh báo kiểm tra bảng giá gốc Bigprint ({result.warnings.length})
                            </div>
                            <ul className="list-disc pl-6 text-xs text-amber-800 space-y-1">
                                {result.warnings.map((w, idx) => (
                                    <li key={idx}>{w}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {result && activeAlternative && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            {/* Summary Header */}
                            <div className="bg-slate-800 text-white p-5 space-y-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold flex items-center gap-2">
                                            <CheckCircle className="text-emerald-400 shrink-0" size={20} />
                                            <span>{activeAlternative.method}</span>
                                        </h2>
                                        <p className="text-xs text-slate-300 mt-1">
                                            Biên lợi nhuận áp dụng: {result.marginRate ? Math.round(result.marginRate * 100) : 0}%
                                            {isBigprintMode && (applyMarginOnVat ? ' (tính trên giá có VAT)' : ' (tính trên giá chưa VAT)')}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-slate-300">Giá bán khách / SP</p>
                                        <p className="text-3xl font-black text-emerald-400">{fmt(activeAlternative.sellUnit)}đ</p>
                                        <p className="text-sm font-semibold text-emerald-200">Tổng bán: {fmt(activeAlternative.sellTotal)}đ</p>
                                    </div>
                                </div>

                                {isBigprintMode ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-700 text-xs">
                                        <div className="bg-slate-700/60 rounded-xl p-3">
                                            <p className="text-slate-300">1. Giá vốn chưa VAT</p>
                                            <p className="text-lg font-bold text-white mt-0.5">{fmt(activeCostExVat)}đ</p>
                                            <p className="text-slate-400">{fmt(activeAlternative.costUnit)}đ / SP</p>
                                        </div>
                                        <div className="bg-slate-700/60 rounded-xl p-3">
                                            <p className="text-slate-300">2. Giá vốn có VAT (8%)</p>
                                            <p className="text-lg font-bold text-amber-300 mt-0.5">{fmt(activeCostIncVat)}đ</p>
                                            <p className="text-slate-400">VAT: +{fmt(activeVat)}đ</p>
                                        </div>
                                        <div className="bg-emerald-900/40 border border-emerald-500/40 rounded-xl p-3">
                                            <p className="text-emerald-200">3. Giá bán LUCEA</p>
                                            <p className="text-lg font-bold text-emerald-300 mt-0.5">{fmt(activeAlternative.sellTotal)}đ</p>
                                            <p className="text-emerald-200/80">Lãi gộp: +{fmt(activeAlternative.sellTotal - activeCostExVat)}đ (chưa VAT)</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="pt-2 border-t border-slate-700 text-sm text-slate-300">
                                        Đơn giá sản xuất: <b className="text-white">{fmt(activeAlternative.costUnit)}đ</b> (Tổng vốn: <b className="text-white">{fmt(activeAlternative.costTotal)}đ</b>)
                                    </div>
                                )}
                            </div>

                            {/* Breakdown Table */}
                            <div className="p-5">
                                <div className="flex items-center justify-between border-b pb-2 mb-3">
                                    <h3 className="font-bold text-slate-800">Chi tiết cấu thành (Breakdown)</h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowRawJson(v => !v)}
                                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                    >
                                        {showRawJson ? <><ChevronUp size={14} /> Xem dạng bảng</> : <><ChevronDown size={14} /> Xem JSON</>}
                                    </button>
                                </div>

                                {showRawJson ? (
                                    <pre className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-xs overflow-x-auto text-slate-700">
                                        {JSON.stringify(activeBreakdown, null, 2)}
                                    </pre>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                                        {Object.entries(activeBreakdown)
                                            .filter(([, v]) => v !== null && v !== undefined && v !== 0 && v !== '')
                                            .map(([k, v]) => {
                                                const label = BREAKDOWN_LABELS[k] || k;
                                                let displayVal = v;
                                                if (k === 'nhom_gia_in' && PRINT_GROUP_LABELS[v]) {
                                                    displayVal = PRINT_GROUP_LABELS[v];
                                                } else if (typeof v === 'number' && MONEY_KEYS.has(k)) {
                                                    displayVal = `${fmt(v)} đ`;
                                                } else if (typeof v === 'number') {
                                                    displayVal = v.toLocaleString('vi-VN');
                                                }
                                                const isHighlight = k === 'gia_von_chua_vat' || k === 'gia_von_co_vat' || k === 'gia_ban_du_kien';
                                                return (
                                                    <div key={k} className={`flex justify-between gap-2 py-1.5 border-b border-slate-100 ${isHighlight ? 'font-bold text-slate-900' : ''}`}>
                                                        <span className="text-slate-500">{label}:</span>
                                                        <span className="text-right font-semibold text-slate-800">{String(displayVal)}</span>
                                                    </div>
                                                );
                                            })}
                                    </div>
                                )}
                            </div>

                            {/* Alternatives */}
                            {result.alternatives && result.alternatives.length > 0 && (
                                <div className="p-5 bg-slate-50 border-t border-slate-200">
                                    <h3 className="font-bold text-slate-800 mb-3 text-sm">
                                        So sánh các Khổ giấy / Phương án (Bấm để chọn)
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {result.alternatives.map((a) => {
                                            const isActive = a.method === activeAlternative.method;
                                            const isRecommended = a.method === result.selectedMethod;
                                            return (
                                                <button
                                                    type="button"
                                                    key={a.method}
                                                    onClick={() => setSelectedAltMethod(a.method)}
                                                    className={`text-left p-3 border rounded-xl bg-white transition-all ${
                                                        isActive
                                                            ? 'border-blue-500 ring-2 ring-blue-500/30'
                                                            : 'border-slate-200 hover:border-blue-300'
                                                    }`}
                                                >
                                                    <p className="font-bold text-slate-700 text-xs flex items-center justify-between gap-1">
                                                        <span>{a.method}</span>
                                                        {isRecommended && <span className="text-amber-600 shrink-0">⭐ Rẻ nhất</span>}
                                                    </p>
                                                    <div className="flex justify-between mt-2 text-xs">
                                                        <span className="text-slate-500">Vốn chưa VAT:</span>
                                                        <span className="font-semibold text-slate-700">{fmt(a.costTotal)}đ ({fmt(a.costUnit)}đ/c)</span>
                                                    </div>
                                                    <div className="flex justify-between mt-1 text-xs">
                                                        <span className="text-slate-500">Giá bán:</span>
                                                        <span className="font-bold text-emerald-600">{fmt(a.sellTotal)}đ ({fmt(a.sellUnit)}đ/c)</span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="p-4 bg-white border-t border-slate-200">
                                <button
                                    onClick={handleTransferToOrder}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                                >
                                    Tạo Đơn Hàng Từ Báo Giá Này
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
