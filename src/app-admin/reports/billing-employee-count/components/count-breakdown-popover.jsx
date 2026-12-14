import React from 'react';
import UPopup from 'ubs-framework/v2/UPopup';
import * as Icon from 'ubs-icons';
import {COLOR} from 'ubs-framework/v2/common/constant';
import {BILLING_PRODUCT_ITEMS} from '../utils/constants';

const formatNumber = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : (n ?? 0));

const PRODUCT_LABEL = BILLING_PRODUCT_ITEMS.reduce((m, i) => { m[i.value] = i.label; return m; }, {});

const CountBreakdownPopover = ({row, granularity, onDrill}) => {
    const byProduct = row?.byProduct || {};
    const bySubCompany = Array.isArray(row?.bySubCompany) ? row.bySubCompany : [];

    const activeKey = granularity === 'monthly' ? 'uniqueActive' : 'active';
    const presentKey = granularity === 'monthly' ? 'uniquePresent' : 'present';
    const activeLabel = granularity === 'monthly' ? 'Unique Active' : 'Active';
    const presentLabel = granularity === 'monthly' ? 'Unique Present' : 'Present';

    const productEntries = Object.entries(byProduct)
        .filter(([, v]) => (v?.[activeKey] || 0) > 0 || (v?.[presentKey] || 0) > 0)
        .sort((a, b) => (b[1]?.[activeKey] || 0) - (a[1]?.[activeKey] || 0));

    const subRowsSorted = [...bySubCompany]
        .sort((a, b) => (b?.[activeKey] || 0) - (a?.[activeKey] || 0))
        .slice(0, 5);

    if (productEntries.length === 0 && subRowsSorted.length === 0) {
        return null;
    }

    // Hide Present column when all-zero (weekends / holidays) — avoids a wall of "-".
    const totalPresent = (row?.total?.[presentKey] || 0);
    const productPresentMax = productEntries.reduce((m, [, v]) => Math.max(m, v?.[presentKey] || 0), 0);
    const subPresentMax = subRowsSorted.reduce((m, sc) => Math.max(m, sc?.[presentKey] || 0), 0);
    const showPresent = totalPresent > 0 || productPresentMax > 0 || subPresentMax > 0;

    const handleProductClick = (product, status) => (e) => {
        e.stopPropagation();
        onDrill && onDrill({product, status});
    };

    const handleSubCompanyClick = (subCompanyId, status) => (e) => {
        e.stopPropagation();
        onDrill && onDrill({subCompanyId, status});
    };

    const totalActive = row?.total?.[activeKey] || 0;
    const totalAll = row?.total?.all || row?.total?.billable || 0;

    const desc = (
        <div className="u_popover u_p-15" style={{minWidth: '380px', maxWidth: '460px', maxHeight: '460px', overflowY: 'auto'}}>
            <div className="u_flex u_align-center u_content-between u_flex-wrap u_mb-15 u_pb-10" style={{borderBottom: '1px solid #e8e8e8', gap: '10px'}}>
                <span className="u_text-bold u_color-title u_font-16">{row?.company || 'Breakdown'}</span>
                <span className="u_flex u_align-center" style={{gap: '10px'}}>
                    <span className="u_font-14"><span className="u_color-gray">Total </span><span className="u_color-title u_text-bold">{formatNumber(totalAll)}</span></span>
                    <span className="u_color-gray">·</span>
                    <span className="u_font-14"><span className="u_color-gray">{activeLabel} </span><span className="u_color-green u_text-bold">{formatNumber(totalActive)}</span></span>
                </span>
            </div>

            {productEntries.length > 0 && (
                <div className="u_mb-15">
                    <div className="u_flex u_align-center u_mb-10">
                        <Icon.Category size={14} fill={COLOR.u_icon_bg} className="u_mr-5"/>
                        <span className="u_text-bold u_color-title u_font-16">By Product</span>
                        <span className="u_color-gray u_ml-5 u_font-14">({productEntries.length})</span>
                    </div>
                    <table className="u_w-full" style={{borderCollapse: 'collapse'}}>
                        <thead>
                            <tr style={{borderBottom: '1px solid #f0f0f0'}}>
                                <th className="u_color-gray u_text-left u_pb-5 u_font-14" style={{fontWeight: 500}}>Product</th>
                                <th className="u_color-gray u_text-right u_pb-5 u_font-14" style={{fontWeight: 500}}>{activeLabel}</th>
                                {showPresent && (
                                    <th className="u_color-gray u_text-right u_pb-5 u_font-14" style={{fontWeight: 500}}>{presentLabel}</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {productEntries.map(([k, v]) => (
                                <tr key={k}>
                                    <td className="u_color-title u_font-16" style={{padding: '6px 0'}}>{PRODUCT_LABEL[k] || k}</td>
                                    <td className="u_text-right u_font-16" style={{padding: '6px 0'}}>
                                        {(v?.[activeKey] || 0) > 0 ? (
                                            <span
                                                className="u_color-blue u_cp u_text-bold"
                                                onClick={handleProductClick(k, 'active')}
                                            >
                                                {formatNumber(v?.[activeKey])}
                                            </span>
                                        ) : <span className="u_color-gray">-</span>}
                                    </td>
                                    {showPresent && (
                                        <td className="u_text-right u_font-16" style={{padding: '6px 0'}}>
                                            {(v?.[presentKey] || 0) > 0 ? (
                                                <span
                                                    className="u_color-blue u_cp"
                                                    onClick={handleProductClick(k, 'present')}
                                                >
                                                    {formatNumber(v?.[presentKey])}
                                                </span>
                                            ) : <span className="u_color-gray">-</span>}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {subRowsSorted.length > 0 && (
                <div>
                    <div className="u_flex u_align-center u_mb-10">
                        <Icon.MultiUser size={14} fill={COLOR.u_icon_bg} className="u_mr-5"/>
                        <span className="u_text-bold u_color-title u_font-16">Top Sub-Companies</span>
                        <span className="u_color-gray u_ml-5 u_font-14">
                            {bySubCompany.length > 5 ? `(5 of ${bySubCompany.length})` : `(${subRowsSorted.length})`}
                        </span>
                    </div>
                    <table className="u_w-full" style={{borderCollapse: 'collapse'}}>
                        <thead>
                            <tr style={{borderBottom: '1px solid #f0f0f0'}}>
                                <th className="u_color-gray u_text-left u_pb-5 u_font-14" style={{fontWeight: 500}}>Name</th>
                                <th className="u_color-gray u_text-right u_pb-5 u_font-14" style={{fontWeight: 500}}>{activeLabel}</th>
                                {showPresent && (
                                    <th className="u_color-gray u_text-right u_pb-5 u_font-14" style={{fontWeight: 500}}>{presentLabel}</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {subRowsSorted.map((sc) => {
                                const a = sc?.[activeKey] || 0;
                                const p = sc?.[presentKey] || 0;
                                const id = sc?.companyId?.toString ? sc.companyId.toString() : (sc?.companyId || '');
                                const rawName = (sc?.name || sc?.companyName || '').toString().trim();
                                const isNamed = !!rawName;
                                const displayName = isNamed
                                    ? (rawName.length > 28 ? `${rawName.slice(0, 28)}...` : rawName)
                                    : 'Unnamed entity';
                                return (
                                    <tr key={id || displayName}>
                                        <td className={`u_font-16 ${isNamed ? 'u_color-title' : 'u_color-gray'}`}
                                            style={isNamed ? {padding: '6px 0'} : {padding: '6px 0', fontStyle: 'italic'}}>
                                            {displayName}
                                        </td>
                                        <td className="u_text-right u_font-16" style={{padding: '6px 0'}}>
                                            {a > 0 && id ? (
                                                <span
                                                    className="u_color-blue u_cp u_text-bold"
                                                    onClick={handleSubCompanyClick(id, 'active')}
                                                >
                                                    {formatNumber(a)}
                                                </span>
                                            ) : (a > 0 ? <span className="u_color-title">{formatNumber(a)}</span> : <span className="u_color-gray">-</span>)}
                                        </td>
                                        {showPresent && (
                                            <td className="u_text-right u_font-16" style={{padding: '6px 0'}}>
                                                {p > 0 && id ? (
                                                    <span
                                                        className="u_color-blue u_cp"
                                                        onClick={handleSubCompanyClick(id, 'present')}
                                                    >
                                                        {formatNumber(p)}
                                                    </span>
                                                ) : (p > 0 ? <span className="u_color-title">{formatNumber(p)}</span> : <span className="u_color-gray">-</span>)}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );

    // No outer className — inner u_popover carries the white-panel look (not the dark tooltip default).
    return (
        <UPopup
            params={{
                position: ['bottom right', 'bottom left', 'top right', 'top left', 'left center', 'right center'],
                arrow: false,
                offsetX: 5,
                offsetY: 5,
            }}
            desc={desc}
        >
            <span className="u_icon-rollover u_cp">
                <Icon.Info size={14} fill={COLOR.u_icon_bg}/>
            </span>
        </UPopup>
    );
};

export default CountBreakdownPopover;
