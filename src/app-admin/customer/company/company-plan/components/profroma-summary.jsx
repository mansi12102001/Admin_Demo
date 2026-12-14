import React, { useCallback, useState, useEffect, useMemo } from 'react'
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import { PRODUCT_LIST } from "../../../../../common/constant";
import { useDispatch } from "react-redux";
import { getCountryInfo } from "../../../../../store/action/services";
import { numberWithComaToFixed } from "ubs-framework/v2/common/function";
import * as Icon from "ubs-icons"

const ProformaSummary = ({ planKeys, globalInvoiceData, companyAddress, setGrandTotal }) => {
    const dispatch = useDispatch()
    const [countryList, setCountryList] = useState([])
    const [stateList, setStateList] = useState([])
    const [selectedCountry, setSelectedCountry] = useState(null)
    const [selectedState, setSelectedState] = useState(null)
    const icon = useCallback((key) => {
        if (key === 'chat') return <Icon.UbsChat size={20} />
        if (key === 'pms') return <Icon.PMS size={20} />
        if (key === 'payroll') return <Icon.PayrollLogo size={20} />
        if (key === 'recruit') return <Icon.ATSLogo size={20} />
        if (key === 'assets') return <Icon.AssetsLogo size={20} />
        if (key === 'performance') return <Icon.Performance size={20} />
        if (key === 'survey') return <Icon.SurveyLogo size={20} />
        if (key === 'track') return <Icon.SuperTrack size={20} />
        if (key === 'hrms') return <Icon.HRMS size={20} />
        if (key === 'vms') return <Icon.VMS size={20} />
        if (key === 'compliance') return <Icon.Compliance size={20} />
        return <Icon.Superworks size={20} />
    }, []);

    const PAYMENT_DURATION_LABEL = {
        1: "Monthly",
        3: "Quarterly",
        6: "Half Yearly",
        12: "Yearly"
    };

    useEffect(() => {
        dispatch(getCountryInfo({}, res => {
            setCountryList(res?.results || [])
        }))
    }, [dispatch]);

    useEffect(() => {
        if (countryList?.length > 0 && companyAddress?.country) {
            const foundCountry = countryList?.find(c => c?._id === companyAddress?.country);
            if (foundCountry) {
                setSelectedCountry(foundCountry);
                dispatch(getCountryInfo({ country: foundCountry?._id }, res => {
                    setStateList(res?.results || [])
                }))
            }
        } else {
            const india = countryList.find(c => c.name?.toLowerCase() === 'india');
            if (india) {
                setSelectedCountry(india);
                dispatch(getCountryInfo({ country: india?._id }, res => {
                    setStateList(res?.results || [])
                }))
            }
        }
    }, [countryList, companyAddress, dispatch]);

    useEffect(() => {
        if (stateList.length > 0 && companyAddress?.state) {
            const foundState = stateList.find(s => s._id === companyAddress.state);
            if (foundState) {
                setSelectedState(foundState);
            }
        } else if (stateList.length > 0) {
            const gujarat = stateList.find(s => s.name?.toLowerCase() === 'gujarat');
            if (gujarat) {
                setSelectedState(gujarat);
            }
        }
    }, [stateList, companyAddress]);

    // EXACT SAME CALCULATION LOGIC as product-summary.jsx
    const { productTotals, monthlyProductTotals, subTotal, cgst, sgst, igst, grandTotal } = useMemo(() => {
        const totals = {};
        const monthlyTotals = {};
        let sub = 0;

        PRODUCT_LIST?.forEach((key) => {
            if (key === 'payroll') return;
            const value = planKeys?.[key];
            if (!value || !value.default || !value.default.access) return;

            let productTotal = Number(value.default.price) * Number(value.default.minEmployee);

            Object.entries(value).forEach(([subKey, subValue]) => {
                if (subKey !== 'default' && subValue.value && subValue.price && !['attachmentSize', 'storage', 'employee'].includes(subKey)) {
                    const minEmp = (subValue?.limit == 0 && subValue?.price != 0) ? value.default.minEmployee : subValue?.limit
                    productTotal += subValue?.price * Number(minEmp);
                }
            });

            monthlyTotals[key] = productTotal;
            const paymentDuration = Number(value.default.payment_duration) || 1;
            productTotal = productTotal * paymentDuration;
            totals[key] = productTotal;
            sub += productTotal;
        });

        // Determine GST based on company address
        let cgstAmount = 0;
        let sgstAmount = 0;
        let igstAmount = 0;
        let grand = sub;

        const countryName = selectedCountry?.name?.toLowerCase() ?? '';
        const stateName = selectedState?.name?.toLowerCase() ?? '';

        const isIndia = countryName.includes('india');
        const isGujarat = stateName.includes('gujarat');

        if (isIndia) {
            if (isGujarat) {
                cgstAmount = sub * (globalInvoiceData?.cgst ?? 0) / 100;
                sgstAmount = sub * (globalInvoiceData?.sgst ?? 0) / 100;
                grand = sub + cgstAmount + sgstAmount;
            } else if (stateName) {
                igstAmount = sub * (globalInvoiceData?.igst ?? 0) / 100;
                grand = sub + igstAmount;
            } else {
                cgstAmount = sub * (globalInvoiceData?.cgst || 0) / 100;
                sgstAmount = sub * (globalInvoiceData?.sgst || 0) / 100;
                grand = sub + cgstAmount + sgstAmount;
            }
        } else if (countryName) {
            grand = sub;
        } else {
            cgstAmount = sub * (globalInvoiceData?.cgst ?? 0) / 100;
            sgstAmount = sub * (globalInvoiceData?.sgst ?? 0) / 100;
            grand = sub + cgstAmount + sgstAmount;
        }

        return {
            productTotals: totals,
            monthlyProductTotals: monthlyTotals,
            subTotal: sub,
            cgst: cgstAmount,
            sgst: sgstAmount,
            igst: igstAmount,
            grandTotal: grand
        };
    }, [planKeys, selectedCountry, selectedState, globalInvoiceData]);

    useEffect(() => {
        if (setGrandTotal) {
            setGrandTotal(grandTotal);
        }
    }, [grandTotal, setGrandTotal]);

    // Get active products for display
    const activeProducts = PRODUCT_LIST?.filter(key => {
        if (key === 'payroll') return false;
        const value = planKeys?.[key];
        return value?.default?.access;
    });
    const hasActiveProducts = activeProducts?.length > 0;

    // Inline styles for professional invoice design
    const styles = {
        container: {
            backgroundColor: '#ffffff',
            // height: '100%',
            display: 'flex',
            flexDirection: 'column',
            borderLeft: `1px solid #E8EAF2`,
        },
        header: {
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            // padding: '24px',
            borderBottom: '4px solid #5a67d8'
        },
        headerTitle: {
            color: '#ffffff',
            fontSize: '24px',
            fontWeight: '700',
            margin: '0 0 8px 0',
            letterSpacing: '0.5px'
        },
        headerSubtitle: {
            color: '#e0e7ff',
            fontSize: '14px',
            margin: 0
        },
        content: {
            flex: 1,
            // overflowY: 'auto',
            padding: '15px'
        },
        section: {
            marginBottom: '24px',
            backgroundColor: '#f8fafc',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid #e2e8f0'
        },
        sectionTitle: {
            fontSize: '16px',
            fontWeight: '600',
            color: '#1e293b',
            marginBottom: '16px',
            paddingBottom: '12px',
            borderBottom: '2px solid #cbd5e1',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        },
        tableHeader: {
            backgroundColor: '#f1f5f9',
            borderBottom: '2px solid #cbd5e1'
        },
        th: {
            padding: '12px 16px',
            textAlign: 'left',
            fontSize: '13px',
            fontWeight: '600',
            color: '#475569',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
        },
        thRight: {
            padding: '12px 16px',
            textAlign: 'right',
            fontSize: '13px',
            fontWeight: '600',
            color: '#475569',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
        },
        td: {
            padding: '14px 16px',
            fontSize: '14px',
            color: '#334155',
            borderBottom: '1px solid #f1f5f9'
        },
        tdRight: {
            padding: '14px 16px',
            fontSize: '14px',
            color: '#334155',
            textAlign: 'right',
            borderBottom: '1px solid #f1f5f9'
        },
        productRow: {
            backgroundColor: '#ffffff',
            transition: 'background-color 0.2s'
        },
        productName: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: '500'
        },
        subItem: {
            backgroundColor: '#fafbfc',
            fontSize: '13px'
        },
        subItemName: {
            paddingLeft: '48px',
            color: '#64748b'
        },
        summaryBox: {
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            border: '2px solid #e2e8f0',
            marginTop: '24px'
        },
        summaryRow: {
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            fontSize: '14px',
            color: '#475569'
        },
        summaryDivider: {
            borderTop: '1px dashed #cbd5e1',
            margin: '12px 0'
        },
        grandTotalRow: {
            display: 'flex',
            justifyContent: 'space-between',
            padding: '16px 0',
            fontSize: '18px',
            fontWeight: '700',
            color: '#1e293b',
            borderTop: '2px solid #667eea',
            marginTop: '8px'
        },
        badge: {
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: '600',
            backgroundColor: '#dbeafe',
            color: '#1e40af'
        },
        noData: {
            textAlign: 'center',
            padding: '60px 20px',
            color: '#94a3b8'
        },
        iconWrapper: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            backgroundColor: '#f1f5f9'
        }
    };

    return (
        <div style={styles.container}>
            {/* Header */}

            <div className={"u_py-15 u_px-15 u_bb-light u_bg-white"}>
                <span className={"u_font-14 u_text-bold"}>Proforma Invoice</span>
            </div>

            {/* Content */}
            <div style={styles.content}>
                {hasActiveProducts ? (
                    <>
                        {/* Products Section */}
                        <div style={styles.section}>
                            <div>
                                {/*<Icon.Eye size={20} fill="#667eea" />*/}
                                <p className={"u_font-large u_color-title u_text-bold u_pb-10"} >Bill To</p>
                                <p className={"u_font-large u_color-title u_text-bold u_pb-10"}>MANGAL COTTON MILLS PRIVATE LIMITED</p>
                                <p className={"u_small-font u_color-title u_pb-10"}>44/45, G.I.D.C Estate, Phase-1, Vatva,</p>
                                <p className={"u_small-font u_color-title u_pb-10"}>382445 Gujarat</p>
                                <p className={"u_small-font u_color-title u_pb-10"}>India</p>
                                <p className={"u_small-font u_color-title u_pb-10"}>GSTIN 24AAACR9047F2ZF</p>
                            </div>

                            <table style={styles.table}>
                                <thead style={styles.tableHeader}>
                                    <tr>
                                        <th style={styles.th}>Description</th>
                                        <th style={styles.thRight}>Quantity</th>
                                        <th style={styles.thRight}>Rate</th>
                                        <th style={styles.thRight}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeProducts.map((key) => {
                                        const value = planKeys[key];
                                        if (!value?.default) return null;

                                        return (
                                            <React.Fragment key={key}>
                                                {/* Main Product Row */}
                                                <tr style={styles.productRow}>
                                                    <td style={styles.td}>
                                                        <div style={styles.productName}>
                                                            <div style={styles.iconWrapper}>
                                                                {icon(key)}
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: '600', marginBottom: '4px' }}>
                                                                    Super {value.default.name}
                                                                </div>
                                                                <div style={{ fontSize: '12px', color: '#64748b' }}>
                                                                    Base Plan - {PAYMENT_DURATION_LABEL[value?.default?.payment_duration] || "Monthly"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td style={styles.tdRight}>
                                                        {value.default.minEmployee} Employees
                                                    </td>
                                                    <td style={styles.tdRight}>
                                                        {numberWithComaToFixed(value.default.price || 0, "INR")}
                                                    </td>
                                                    <td style={styles.tdRight}>
                                                        <strong>{numberWithComaToFixed((value.default.price * value.default.minEmployee) || 0, "INR")}</strong>
                                                    </td>
                                                </tr>

                                                {/* Sub Items */}
                                                {Object.entries(value)
                                                    .filter(([subKey]) => !['attachmentSize', 'storage', 'employee'].includes(subKey))
                                                    .map(([subKey, subValue]) => {
                                                        const minEmp = (subValue?.limit == 0 && subValue?.price != 0) ? value.default.minEmployee : subValue?.limit
                                                        if (subKey !== 'default' && subValue.price && subValue.value) {
                                                            return (
                                                                <tr key={subKey} style={styles.subItem}>
                                                                    <td style={{ ...styles.td, ...styles.subItemName }}>
                                                                        ↳ {subValue.title}
                                                                    </td>
                                                                    <td style={styles.tdRight}>
                                                                        {minEmp} {subValue.unit}
                                                                    </td>
                                                                    <td style={styles.tdRight}>
                                                                        {numberWithComaToFixed(subValue.price || 0, "INR")}
                                                                    </td>
                                                                    <td style={styles.tdRight}>
                                                                        {numberWithComaToFixed((subValue.price * Number(minEmp)) || 0, "INR")}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        }
                                                        return null;
                                                    })}

                                                {/* Monthly Total Row */}
                                                <tr style={{ backgroundColor: '#f8fafc' }}>
                                                    <td colSpan="3" style={{ ...styles.td, textAlign: 'right', fontWeight: '600', color: '#475569' }}>
                                                        Monthly Total
                                                    </td>
                                                    <td style={{ ...styles.tdRight, fontWeight: '600', color: '#667eea' }}>
                                                        {numberWithComaToFixed(monthlyProductTotals[key] || 0, "INR")}
                                                    </td>
                                                </tr>

                                                {/* Product Total Row */}
                                                <tr style={{ backgroundColor: '#eff6ff', borderBottom: '2px solid #cbd5e1' }}>
                                                    <td colSpan="2" style={{ ...styles.td, fontWeight: '700', color: '#1e293b' }}>
                                                        {value.default.name} Total
                                                    </td>
                                                    <td style={{ ...styles.tdRight, fontWeight: '600' }}>
                                                        <span style={styles.badge}>
                                                            {PAYMENT_DURATION_LABEL[value?.default?.payment_duration] || "Monthly"}
                                                        </span>
                                                    </td>
                                                    <td style={{ ...styles.tdRight, fontWeight: '700', color: '#667eea', fontSize: '16px' }}>
                                                        {numberWithComaToFixed(productTotals[key] || 0, "INR")}
                                                    </td>
                                                </tr>
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Summary Section */}
                        {grandTotal > 0 && (
                            <div style={styles.section}>
                                <div style={styles.sectionTitle}>
                                    <Icon.Rupees size={20} fill="#667eea" />
                                    <span>Invoice Summary</span>
                                </div>

                                <div style={styles.summaryBox}>
                                    <div style={styles.summaryRow}>
                                        <span>Subtotal</span>
                                        <strong>{numberWithComaToFixed(subTotal || 0, "INR")}</strong>
                                    </div>

                                    {cgst > 0 && (
                                        <>
                                            <div style={styles.summaryDivider}></div>
                                            <div style={styles.summaryRow}>
                                                <span>CGST ({globalInvoiceData?.cgst ?? 0}%)</span>
                                                <span>{numberWithComaToFixed(cgst || 0, "INR")}</span>
                                            </div>
                                        </>
                                    )}

                                    {sgst > 0 && (
                                        <div style={styles.summaryRow}>
                                            <span>SGST ({globalInvoiceData?.sgst ?? 0}%)</span>
                                            <span>{numberWithComaToFixed(sgst || 0, "INR")}</span>
                                        </div>
                                    )}

                                    {igst > 0 && (
                                        <>
                                            <div style={styles.summaryDivider}></div>
                                            <div style={styles.summaryRow}>
                                                <span>IGST ({globalInvoiceData?.igst ?? 0}%)</span>
                                                <span>{numberWithComaToFixed(igst || 0, "INR")}</span>
                                            </div>
                                        </>
                                    )}

                                    <div style={styles.grandTotalRow}>
                                        <span>Grand Total</span>
                                        <span>{numberWithComaToFixed(grandTotal || 0, "INR")}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div style={styles.noData}>
                        <UNoDataFound 
                            width={200} 
                            image="/images/no-data-found.svg" 
                            message="No Products Selected"
                            description="Please select products to view the proforma invoice"
                        />
                    </div>
                )}
            </div>
        </div>
    )
}

export default ProformaSummary