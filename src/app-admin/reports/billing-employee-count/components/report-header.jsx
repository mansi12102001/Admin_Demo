import React from 'react';
import moment from 'moment';
import UPopup from 'ubs-framework/v2/UPopup';
import UTags from 'ubs-framework/v2/UTags';
import * as Icon from 'ubs-icons';
import {COLOR} from 'ubs-framework/v2/common/constant';

const formatNumber = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : (n ?? 0));

// UTC-of-IST-midnight → IST calendar date, browser-tz-independent.
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const formatIstDate = (d) => {
    if (!d) return '';
    const ist = new Date(new Date(d).getTime() + IST_OFFSET_MS);
    return moment.utc(ist).format('DD MMM YYYY');
};

const monthLabel = (year, month) => {
    if (!year || !month) return '';
    return moment(`${year}-${String(month).padStart(2, '0')}-01`).format('MMM YYYY');
};

const dailyRangeLabel = (fromDate, toDate) => {
    if (!fromDate && !toDate) return 'all dates';
    if (fromDate && toDate && moment(fromDate).isSame(moment(toDate), 'day')) {
        return moment(fromDate).format('DD MMM YYYY');
    }
    const f = fromDate ? moment(fromDate).format('DD MMM') : '...';
    const t = toDate ? moment(toDate).format('DD MMM YYYY') : '...';
    return `${f} - ${t}`;
};

const monthlyRangeLabel = (from, to) => {
    if (!from && !to) return 'all months';
    if (from && to && from.year === to.year && from.month === to.month) {
        return moment(`${from.year}-${String(from.month).padStart(2, '0')}-01`).format('MMMM YYYY');
    }
    const f = from ? monthLabel(from.year, from.month) : '...';
    const t = to ? monthLabel(to.year, to.month) : '...';
    return `${f} - ${t}`;
};

const buildHeadline = ({granularity, summary, totalRecords, fromDate, toDate, from, to, isCompanySelected, selectedCompany, isPivot}) => {
    const s = summary || {};
    const company = selectedCompany?.company || '';

    // Daily, single date selected (from === to)
    const isDailySingleDate = granularity === 'daily'
        && fromDate && toDate
        && moment(fromDate).isSame(moment(toDate), 'day');

    if (isCompanySelected) {
        // Company-selected daily timeline
        if (granularity === 'daily') {
            // Single-company daily = flat per-day rows. s.active = cumulative sum across rendered range.
            const dateText = dailyRangeLabel(fromDate, toDate);
            return {
                primaryNumber: formatNumber(s.active || 0),
                primaryLabel: 'active employee-days',
                secondary: `at ${company || 'selected company'} across ${dateText}`,
                tiles: [
                    {label: 'Total', value: s.all || 0, colorClass: 'u_color-title'},
                    {label: 'Active', value: s.active || 0, colorClass: 'u_color-blue'},
                ],
            };
        }
        // Company-selected monthly timeline
        return {
            primaryNumber: formatNumber(s.billable || 0),
            primaryLabel: 'billable employees',
            secondary: `at ${company || 'selected company'} across ${monthlyRangeLabel(from, to)}`,
            tiles: [
                {label: 'Billable', value: s.billable || 0, colorClass: 'u_color-green'},
                {label: 'Unique Active', value: s.uniqueActive || 0, colorClass: 'u_color-title'},
            ],
        };
    }

    if (granularity === 'monthly') {
        const range = monthlyRangeLabel(from, to);
        const partial = s.partialRows || 0;
        return {
            primaryNumber: formatNumber(s.billable || 0),
            primaryLabel: 'billable employees',
            secondary: `in ${range} • ${formatNumber(totalRecords || 0)} compan${(totalRecords || 0) === 1 ? 'y' : 'ies'}${partial > 0 ? ` • ${partial} with partial data` : ''}`,
            tiles: [
                {label: 'Billable', value: s.billable || 0, colorClass: 'u_color-green'},
                {label: 'Unique Active', value: s.uniqueActive || 0, colorClass: 'u_color-title'},
            ],
        };
    }

    // Daily cross-tenant (pivot) - lead with latest-day active total.
    if (isPivot) {
        const latest = formatIstDate(s.latestDate);
        const range = dailyRangeLabel(fromDate, toDate);
        return {
            primaryNumber: formatNumber(s.latestActive || 0),
            primaryLabel: 'active employees',
            secondary: latest
                ? `on ${latest} (latest of ${range}) • across ${formatNumber(totalRecords || 0)} compan${(totalRecords || 0) === 1 ? 'y' : 'ies'}`
                : `across ${range} • ${formatNumber(totalRecords || 0)} compan${(totalRecords || 0) === 1 ? 'y' : 'ies'}`,
            tiles: [
                {label: 'Latest Total', value: s.latestTotal || 0, colorClass: 'u_color-title'},
                {label: 'Latest Active', value: s.latestActive || 0, colorClass: 'u_color-blue'},
            ],
        };
    }

    // Daily flat (non-pivot, no company selected, single-date or no range)
    const range = isDailySingleDate ? moment(fromDate).format('DD MMM YYYY') : dailyRangeLabel(fromDate, toDate);
    return {
        primaryNumber: formatNumber(s.active || 0),
        primaryLabel: 'active employees',
        secondary: `${isDailySingleDate ? 'on' : 'in'} ${range} • across ${formatNumber(totalRecords || 0)} compan${(totalRecords || 0) === 1 ? 'y' : 'ies'}`,
        tiles: [
            {label: 'Total', value: s.all || 0, colorClass: 'u_color-title'},
            {label: 'Active', value: s.active || 0, colorClass: 'u_color-blue'},
        ],
    };
};

const KpiTile = ({label, value, colorClass}) => (
    <div className="u_flex u_direction-column u_align-end u_ml-20" style={{minWidth: '90px'}}>
        <span className="u_small-font u_color-gray">{label}</span>
        <span className={`u_font-16 u_fw-600 ${colorClass || ''}`.trim()}>{formatNumber(value)}</span>
    </div>
);

const ReportHeader = ({
    granularity,
    selectedCompany,
    onClearCompany,
    partialRows,
    totalRecords,
    summary,
    fromDate,
    toDate,
    from,
    to,
    isPivot,
}) => {
    const isMonthly = granularity === 'monthly';
    const isCompanySelected = !!selectedCompany;

    const headline = buildHeadline({
        granularity,
        summary,
        totalRecords,
        fromDate,
        toDate,
        from,
        to,
        isCompanySelected,
        selectedCompany,
        isPivot,
    });

    const showChip = isCompanySelected;
    const showPartial = isMonthly && (partialRows || 0) > 0;

    return (
        <React.Fragment>
            {/* Primary headline banner - bold key number + context + KPI tiles */}
            <div
                className="u_flex u_align-center u_content-between u_w-100 u_px-20 u_py-15"
                style={{borderBottom: '1px solid #e8e8e8', backgroundColor: '#fbfcfd'}}
            >
                <div className="u_flex u_direction-column" style={{maxWidth: '70%'}}>
                    <div className="u_flex u_align-baseline u_flex-wrap">
                        <span className="u_font-22 u_fw-700 u_color-title">{headline.primaryNumber}</span>
                        <span className="u_font-15 u_color-gray u_ml-5">{headline.primaryLabel}</span>
                    </div>
                    <span className="u_small-font u_color-gray u_mt-2">{headline.secondary}</span>
                </div>
                <div className="u_flex u_align-center">
                    {headline.tiles.map(t => (
                        <KpiTile key={t.label} label={t.label} value={t.value} colorClass={t.colorClass}/>
                    ))}
                </div>
            </div>

            {/* Secondary strip - selected-company chip + partial-rows badge.
                Renders only when there's something to show. */}
            {(showChip || showPartial) && (
                <div
                    className="u_flex u_align-center u_w-100 u_px-20 u_py-5"
                    style={{gap: '10px', borderBottom: '1px solid #e8e8e8'}}
                >
                    {showChip && (
                        <div className="u_flex u_align-center" style={{gap: '8px'}}>
                            <span className="u_small-font u_color-gray">Filtered to:</span>
                            <div
                                className="u_flex u_align-center u_px-10 u_py-5 u_radius-3"
                                style={{backgroundColor: '#EEF6FF', border: '1px solid #BCD8F8', gap: '8px'}}
                            >
                                <div className="u_flex u_direction-column">
                                    <span className="u_text-bold u_color-title u_small-font">{selectedCompany.company || '-'}</span>
                                    <span className="u_small-font u_color-gray">
                                        {selectedCompany.orgId || '-'}
                                        {selectedCompany.category ? ` ${'•'} ${selectedCompany.category}` : ''}
                                        {selectedCompany.dbName ? ` ${'•'} ${selectedCompany.dbName}` : ''}
                                    </span>
                                </div>
                                <UPopup params={{className: 'u_tooltip'}} desc={<span>Clear company filter</span>}>
                                    <span className="u_icon-rollover u_cp" onClick={onClearCompany}>
                                        <Icon.Close size={14} fill={COLOR.u_icon_bg}/>
                                    </span>
                                </UPopup>
                            </div>
                        </div>
                    )}

                    {showPartial && (
                        <UPopup params={{className: 'u_tooltip'}} desc={<span>{partialRows} row(s) have incomplete data</span>}>
                            <span><UTags title={`Partial: ${partialRows}`} color={COLOR.u_orange}/></span>
                        </UPopup>
                    )}
                </div>
            )}
        </React.Fragment>
    );
};

export default ReportHeader;
