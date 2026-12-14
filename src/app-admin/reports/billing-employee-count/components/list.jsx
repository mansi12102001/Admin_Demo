import React, {useEffect, useRef, useState} from 'react';
import moment from 'moment';
import * as Icon from 'ubs-icons';
import {COLOR} from 'ubs-framework/v2/common/constant';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UTabs from "ubs-framework/v2/UTabs";
import TabHeader from "ubs-framework/v2/UTabs/TabHeader";
import TabContent from "ubs-framework/v2/UTabs/TabContent";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import PartialDataBadge from "./partial-data-badge";
import CountBreakdownPopover from "./count-breakdown-popover";
import {BILLING_PRODUCT_ITEMS} from "../utils/constants";

// Cron stores `date` as UTC-of-IST-midnight; shift +5:30 to render IST without moment-timezone.
const IST_OFFSET_MINUTES = 330;
const formatISTDate = (d) => {
    if (!d) return '-';
    return moment.utc(d).add(IST_OFFSET_MINUTES, 'minutes').format('DD MMM YYYY');
};
const formatISTWeekday = (d) => {
    if (!d) return '';
    return moment.utc(d).add(IST_OFFSET_MINUTES, 'minutes').format('ddd');
};
const formatNumber = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : (n ?? 0));
const formatDecimal = (n, fixed = 1) => (typeof n === 'number' ? n.toFixed(fixed) : (n ?? '0'));

const MiniSparkline = ({series, width = 60, height = 18}) => {
    if (!Array.isArray(series) || series.length < 2) return null;

    const values = series.map(p => p?.active || 0);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;
    const padding = 2;
    const drawH = height - padding * 2;

    const points = series.map((p, i) => {
        const x = (i / (series.length - 1)) * width;
        const y = height - padding - ((p.active - min) / range) * drawH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    return (
        <UPopup
            params={{className: 'u_tooltip'}}
            desc={
                <span>
                    Daily active range: {formatNumber(min)}–{formatNumber(max)}
                    <br/>
                    {series.length} day{series.length === 1 ? '' : 's'} captured
                </span>
            }
        >
            <span className="u_inline-flex u_align-center u_ml-5">
                <svg width={width} height={height} className="u_color-gray">
                    <polyline
                        points={points}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.25}
                    />
                </svg>
            </span>
        </UPopup>
    );
};

// hasBaseline=false → render "—" (not "0") so missing baseline never reads as zero churn.
const DailyChangesCell = ({addedCount = 0, removedCount = 0, hasBaseline, onDrill}) => {
    if (!hasBaseline) {
        return (
            <UPopup
                params={{className: 'u_tooltip'}}
                desc={<span>No previous-day snapshot to compare against — first run or cron gap.</span>}
            >
                <span className="u_color-gray u_cp">—</span>
            </UPopup>
        );
    }
    const addedDisplay = addedCount || 0;
    const removedDisplay = removedCount || 0;
    if (addedDisplay === 0 && removedDisplay === 0) {
        return <span className="u_color-gray u_small-font">no change</span>;
    }
    return (
        <div className="u_flex u_align-center u_content-end" style={{gap: '8px'}}>
            {addedDisplay > 0 ? (
                <UPopup params={{className: 'u_tooltip'}} desc={<span>{addedDisplay} added since previous day</span>}>
                    <span
                        className="u_color-green u_text-bold u_cp"
                        onClick={() => onDrill && onDrill({status: 'joiners'})}
                    >
                        +{addedDisplay}
                    </span>
                </UPopup>
            ) : <span className="u_color-gray u_text-bold">0</span>}
            {removedDisplay > 0 ? (
                <UPopup params={{className: 'u_tooltip'}} desc={<span>{removedDisplay} removed since previous day</span>}>
                    <span
                        className="u_color-orange u_text-bold u_cp"
                        onClick={() => onDrill && onDrill({status: 'leavers'})}
                    >
                        −{removedDisplay}
                    </span>
                </UPopup>
            ) : <span className="u_color-gray u_text-bold">0</span>}
        </div>
    );
};

// In-progress month stays quiet; only S3/cron-gap issues turn orange.
const DaysCell = ({daysCounted, daysInMonth, effectiveDaysInMonth, isPartial, s3FetchFailures, cronGapDates}) => {
    const counted = typeof daysCounted === 'number' ? daysCounted : 0;
    const failures = Array.isArray(s3FetchFailures) ? s3FetchFailures : [];
    const gaps = Array.isArray(cronGapDates) ? cronGapDates : [];
    const hasIssues = failures.length > 0 || gaps.length > 0;
    // Mid-month tenants have effectiveDaysInMonth < daysInMonth — use it so "12/12 ✓" wins over "12/31 in progress".
    const denominator = typeof effectiveDaysInMonth === 'number' && effectiveDaysInMonth > 0
        ? effectiveDaysInMonth
        : daysInMonth;

    if (typeof denominator !== 'number' || denominator <= 0) {
        return (
            <>
                <span>{counted}</span>
                {isPartial && <PartialDataBadge failures={s3FetchFailures} cronGapDates={cronGapDates}/>}
            </>
        );
    }
    const isComplete = counted >= denominator;
    const remaining = denominator - counted;
    return (
        <div className="u_flex u_direction-column u_align-end">
            {isComplete ? (
                <span className="u_color-title">{counted}</span>
            ) : hasIssues ? (
                <UPopup
                    params={{className: 'u_tooltip'}}
                    desc={<span>{counted} of {denominator} days captured. {failures.length + gaps.length} day(s) missing — see Audit & Methodology for details.</span>}
                >
                    <span className="u_color-orange u_text-bold u_cp">{counted} / {denominator}</span>
                </UPopup>
            ) : (
                <UPopup
                    params={{className: 'u_tooltip'}}
                    desc={<span>Month in progress — {counted} of {denominator} days captured, {remaining} day{remaining === 1 ? '' : 's'} remaining.</span>}
                >
                    <span className="u_color-title u_text-bold">{counted} / {denominator}</span>
                </UPopup>
            )}
            {isPartial && <PartialDataBadge failures={s3FetchFailures} cronGapDates={cronGapDates}/>}
        </div>
    );
};

// Four states: no prev → null; prev=0 + cur>0 → 'new' badge; prev=cur → 0%; else +/− %.
const MoMDeltaCell = ({current, prev, prevYear, prevMonth}) => {
    if (typeof prev !== 'number' || prevYear == null || prevMonth == null) return null;
    const cur = typeof current === 'number' ? current : 0;
    const monthLabel = `${String(prevMonth).padStart(2, '0')}/${prevYear}`;

    if (prev === 0 && cur > 0) {
        return (
            <UPopup params={{className: 'u_tooltip'}} desc={<span>No data for {monthLabel}</span>}>
                <span className="u_small-font u_color-green u_text-bold u_ml-5">new</span>
            </UPopup>
        );
    }
    if (prev === 0 && cur === 0) {
        return null; // both zero — nothing meaningful to compare
    }

    const deltaPct = ((cur - prev) / prev) * 100;
    const tone = deltaPct > 0 ? 'u_color-green' : deltaPct < 0 ? 'u_color-orange' : 'u_color-gray';
    const arrow = deltaPct > 0 ? '▲' : deltaPct < 0 ? '▼' : '·';
    const sign = deltaPct > 0 ? '+' : '';
    return (
        <UPopup
            params={{className: 'u_tooltip'}}
            desc={
                <span>
                    {monthLabel}: {formatNumber(prev)}
                    <br/>
                    <span className="u_small-font u_color-gray">
                        If counting rules differ between months, re-trigger the older month's report to normalize.
                    </span>
                </span>
            }
        >
            <span className={`u_small-font u_text-bold u_ml-5 ${tone}`}>
                {arrow} {sign}{formatDecimal(deltaPct, 1)}%
            </span>
        </UPopup>
    );
};

// Accent = row's primary metric (Active daily, Billable monthly) — kept green.
// Other clickable cells turn blue so the drill affordance is visible at a glance.
const CountCell = ({value, accent, onClick, disabled, tooltip}) => {
    const safeVal = formatNumber(value);
    const clickable = !disabled && !!onClick;
    const colorClass = accent || (clickable ? 'u_color-blue' : 'u_color-title');
    const inner = clickable
        ? <span className={`${colorClass} u_text-bold u_cp`} onClick={onClick}>{safeVal}</span>
        : <span className={`${colorClass} u_text-bold`}>{safeVal}</span>;
    if (!tooltip) return inner;
    return <UPopup params={{className: 'u_tooltip'}} desc={tooltip}>{inner}</UPopup>;
};

const CompanyCell = ({row, onCompanyClick}) => (
    <div className="u_flex u_direction-column">
        <UPopup
            params={{className: "u_tooltip"}}
            desc={<span>Filter to this company • {row?.company || '-'}</span>}
        >
            <span
                className="u_one-line u_w-200 u_color-blue u_text-bold u_cp u_mb-3"
                onClick={() => onCompanyClick && onCompanyClick(row)}
            >
                {(row?.company?.length > 35) ? `${row?.company.slice(0, 35)}...` : (row?.company || '-')}
            </span>
        </UPopup>
        <span className="u_small-font u_color-gray">{row?.orgId || '-'}</span>
    </div>
);

const readMonthChurn = (row) => ({
    joined: row?.monthChurn?.joinedEmployee || 0,
    left: row?.monthChurn?.leftEmployee || 0,
    stored: row?.monthChurn?.source === 'stored',
});

const buildDrillCtx = (row, extras = {}) => {
    const base = {
        s3Key: row?.s3Key,
        company: row?.company,
        orgId: row?.orgId,
        dbId: row?.dbId,
        year: row?.year,
        month: row?.month,
        date: row?.date,
        // Carry subCompanyId into the drill so cell-vs-drill scope matches.
        subCompanyId: row?.subCompanyId,
        subCompanyName: row?.subCompanyName,
    };
    // Skip undefined keys in extras so callers can spread without nuking base fields by accident.
    for (const k of Object.keys(extras)) {
        if (extras[k] !== undefined) base[k] = extras[k];
    }
    return base;
};

const formatDateKeyShort = (key) => {
    if (!key || typeof key !== 'string') return '-';
    const m = moment(key, 'YYYY-MM-DD', true);
    return m.isValid() ? m.format('DD MMM') : key;
};
const formatDateKeyWeekday = (key) => {
    if (!key || typeof key !== 'string') return '';
    const m = moment(key, 'YYYY-MM-DD', true);
    return m.isValid() ? m.format('ddd') : '';
};

const DailyTableMinimal = ({list, onDrill, onCompanyClick}) => (
    <table>
        <thead className="u_table-resource-header">
        <tr>
            <th className="u_text-left">Date (IST)</th>
            <th className="u_text-left">Company</th>
            <th className="u_text-right">Total</th>
            <th className="u_text-right">Active</th>
            <th className="u_text-right">Day-over-Day</th>
            <th className="u_text-center">Details</th>
        </tr>
        </thead>
        <tbody>
        {list.map((row, idx) => {
            const drillEnabled = !!row?.s3Key;
            const fireDrill = (extras = {}) => {
                if (!drillEnabled) return;
                onDrill(buildDrillCtx(row, extras));
            };
            return (
                <tr key={`${row?.dbId}-${row?.date}-${idx}`}>
                    <td>
                        <div className="u_flex u_direction-column">
                            <span className="u_text-bold u_color-title">{formatISTDate(row?.date)}</span>
                            <span className="u_small-font u_color-gray">{formatISTWeekday(row?.date)}</span>
                        </div>
                    </td>
                    <td><CompanyCell row={row} onCompanyClick={onCompanyClick}/></td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.all}
                            onClick={() => fireDrill({status: 'all'})}
                            disabled={!drillEnabled}
                            tooltip={<span>All users in the organization roster on {formatISTDate(row?.date)} (active + inactive combined).</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.active}
                            accent="u_color-green"
                            onClick={() => fireDrill({status: 'active'})}
                            disabled={!drillEnabled}
                            tooltip={<span>Users with active platform access on {formatISTDate(row?.date)}. Point-in-time count for this single IST day — the billable headcount for this day.</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <DailyChangesCell
                            addedCount={row?.addedCount}
                            removedCount={row?.removedCount}
                            hasBaseline={!!row?.prevSnapshotS3Key}
                            onDrill={fireDrill}
                        />
                    </td>
                    <td className="u_text-center">
                        <CountBreakdownPopover
                            row={row}
                            granularity="daily"
                            onDrill={fireDrill}
                        />
                    </td>
                </tr>
            );
        })}
        </tbody>
    </table>
);

const MonthlyTableMinimal = ({list, onDrill, onCompanyClick}) => (
    <table>
        <thead className="u_table-resource-header">
        <tr>
            <th className="u_text-left">Month</th>
            <th className="u_text-left">Company</th>
            <th className="u_text-right">Billable</th>
            <th className="u_text-right">Joined</th>
            <th className="u_text-right">Left</th>
            <th className="u_text-right">Days</th>
            <th className="u_text-center">Details</th>
        </tr>
        </thead>
        <tbody>
        {list.map((row, idx) => {
            const drillEnabled = !!row?.s3Key;
            const fireDrill = (extras = {}) => {
                if (!drillEnabled) return;
                onDrill(buildDrillCtx(row, extras));
            };
            const monthLabel = `${String(row?.month || '').padStart(2, '0')}/${row?.year || '-'}`;
            const monthLong = (row?.year && row?.month)
                ? moment(`${row.year}-${String(row.month).padStart(2, '0')}-01`).format('MMM YYYY')
                : '';
            const churn = readMonthChurn(row);
            const addEmployee = churn.joined;
            const removeEmployee = churn.left;
            return (
                <tr key={`${row?.dbId}-${row?.year}-${row?.month}-${idx}`}>
                    <td>
                        <div className="u_flex u_direction-column">
                            <span className="u_text-bold u_color-title">{monthLong || monthLabel}</span>
                            <span className="u_small-font u_color-gray">{monthLabel}</span>
                        </div>
                    </td>
                    <td><CompanyCell row={row} onCompanyClick={onCompanyClick}/></td>
                    <td className="u_text-right">
                        <span className="u_flex u_align-center u_content-end u_flex-wrap" style={{gap: '6px'}}>
                            <CountCell
                                value={row?.total?.billable}
                                accent="u_color-green"
                                onClick={() => fireDrill({status: 'active'})}
                                disabled={!drillEnabled}
                                tooltip={
                                    <span>
                                        <b>{formatNumber(row?.total?.billable || 0)}</b> distinct users active on AT LEAST ONE day in {monthLong || monthLabel}.
                                        <br/>= set union across daily snapshots (includes within-month transients).
                                    </span>
                                }
                            />
                            <MoMDeltaCell
                                current={row?.total?.billable}
                                prev={row?.prevMonth?.billable}
                                prevYear={row?.prevMonth?.year}
                                prevMonth={row?.prevMonth?.month}
                            />
                        </span>
                    </td>
                    <td className="u_text-right">
                        {addEmployee > 0 ? (
                            <UPopup
                                params={{className: 'u_tooltip'}}
                                desc={
                                    <span>
                                        <b>{addEmployee}</b> users joined the active roster during {monthLong || monthLabel}.
                                        <br/>= sum of day-over-day joins, same as the Activity timeline.
                                    </span>
                                }
                            >
                                <span
                                    className={`u_text-bold u_color-green ${drillEnabled ? 'u_cp' : ''}`.trim()}
                                    onClick={drillEnabled ? () => fireDrill({status: 'joiners'}) : undefined}
                                >
                                    +{formatNumber(addEmployee)}
                                </span>
                            </UPopup>
                        ) : (
                            <span className="u_color-gray u_text-bold">0</span>
                        )}
                    </td>
                    <td className="u_text-right">
                        {removeEmployee > 0 ? (
                            <UPopup
                                params={{className: 'u_tooltip'}}
                                desc={
                                    <span>
                                        <b>{removeEmployee}</b> users left the active roster during {monthLong || monthLabel}.
                                        <br/>= sum of day-over-day leaves, same as the Activity timeline.
                                    </span>
                                }
                            >
                                <span
                                    className={`u_text-bold u_color-orange ${drillEnabled ? 'u_cp' : ''}`.trim()}
                                    onClick={drillEnabled ? () => fireDrill({status: 'leavers'}) : undefined}
                                >
                                    −{formatNumber(removeEmployee)}
                                </span>
                            </UPopup>
                        ) : (
                            <span className="u_color-gray u_text-bold">0</span>
                        )}
                    </td>
                    <td className="u_text-right">
                        <DaysCell
                            daysCounted={row?.daysCounted}
                            daysInMonth={row?.daysInMonth}
                            effectiveDaysInMonth={row?.effectiveDaysInMonth}
                            isPartial={row?.isPartial}
                            s3FetchFailures={row?.s3FetchFailures}
                            cronGapDates={row?.cronGapDates}
                        />
                    </td>
                    <td className="u_text-center">
                        <CountBreakdownPopover
                            row={row}
                            granularity="monthly"
                            onDrill={fireDrill}
                        />
                    </td>
                </tr>
            );
        })}
        </tbody>
    </table>
);

// Pivot rows: { perDate: { YYYY-MM-DD: { all, active, s3Key } }, ... }; meta.dateList = column order.
const PivotDateCell = ({cell, onClick}) => {
    const total = cell?.all || 0;
    const active = cell?.active || 0;
    const drillEnabled = !!cell?.s3Key;
    if (total === 0) {
        return <span className="u_color-gray u_small-font">-</span>;
    }
    return (
        <div
            className={`u_flex u_direction-column u_align-center ${drillEnabled ? 'u_cp' : ''}`}
            style={{gap: '2px'}}
            onClick={drillEnabled ? onClick : undefined}
        >
            <span className="u_text-bold u_font-14 u_color-title">
                {formatNumber(active)} <span className="u_small-font u_color-gray">Active</span>
            </span>
            <span className="u_font-14 u_color-title">
                {formatNumber(total)} <span className="u_small-font u_color-gray">Total</span>
            </span>
        </div>
    );
};

const LatestStackedCell = ({total, active, drillEnabled, onDrill}) => {
    const safeActive = active || 0;
    const safeTotal = total || 0;
    if (safeTotal === 0) {
        return <span className="u_color-gray u_small-font">-</span>;
    }
    return (
        <div className="u_flex u_direction-column u_align-center" style={{gap: '2px'}}>
            <span
                className={`u_text-bold u_font-14 u_color-green ${drillEnabled ? 'u_cp' : ''}`}
                onClick={drillEnabled ? () => onDrill && onDrill('active') : undefined}
            >
                {formatNumber(safeActive)} <span className="u_small-font u_color-gray">Active</span>
            </span>
            <span
                className={`u_font-14 u_color-title ${drillEnabled ? 'u_cp' : ''}`}
                onClick={drillEnabled ? () => onDrill && onDrill('all') : undefined}
            >
                {formatNumber(safeTotal)} <span className="u_small-font u_color-gray">Total</span>
            </span>
        </div>
    );
};

const DailyTablePivot = ({list, dateList = [], onDrill, onCompanyClick}) => {
    const safeDateList = Array.isArray(dateList) ? dateList : [];
    return (
        <table>
            <thead className="u_table-resource-header">
            <tr>
                <th className="u_text-left">Company</th>
                {safeDateList.map(key => (
                    <th key={key} className="u_text-center">
                        <div className="u_flex u_direction-column u_align-center">
                            <span>{formatDateKeyShort(key)}</span>
                            <span className="u_small-font u_color-gray">{formatDateKeyWeekday(key)}</span>
                        </div>
                    </th>
                ))}
                <th className="u_text-center">Latest</th>
            </tr>
            </thead>
            <tbody>
            {list.map((row, idx) => {
                return (
                    <tr key={`${row?.dbId}-${idx}`}>
                        <td><CompanyCell row={row} onCompanyClick={onCompanyClick}/></td>
                        {safeDateList.map(key => {
                            const cell = row?.perDate?.[key] || null;
                            return (
                                <td key={key} className="u_text-center">
                                    <PivotDateCell
                                        cell={cell}
                                        onClick={() => {
                                            // Need cell.date (UTC instant) — sending the IST key would round-trip wrong via Joi.date().
                                            if (!cell?.s3Key || !cell?.date) return;
                                            onDrill({
                                                s3Key: cell.s3Key,
                                                company: row?.company,
                                                orgId: row?.orgId,
                                                dbId: row?.dbId,
                                                date: cell.date,
                                                status: 'all',
                                            });
                                        }}
                                    />
                                </td>
                            );
                        })}
                        <td className="u_text-center">
                            {(() => {
                                // Pivot rows don't carry top-level s3Key — drill uses the latest day's cell key.
                                const latestCell = row?.latestDate ? row?.perDate?.[row.latestDate] : null;
                                const latestS3Key = latestCell?.s3Key || '';
                                return (
                                    <LatestStackedCell
                                        total={row?.latestTotal}
                                        active={row?.latestActive}
                                        drillEnabled={!!latestS3Key}
                                        onDrill={(status) => {
                                            if (!latestS3Key) return;
                                            onDrill({
                                                s3Key: latestS3Key,
                                                company: row?.company,
                                                orgId: row?.orgId,
                                                dbId: row?.dbId,
                                                date: latestCell?.date || row?.latestDate,
                                                status,
                                            });
                                        }}
                                    />
                                );
                            })()}
                        </td>
                    </tr>
                );
            })}
            </tbody>
        </table>
    );
};

// Group By Product / Legal Entity — flat or pivot. No drill (sums span multiple s3Keys).
const GroupedFlatTable = ({list, groupBy}) => {
    const dimensionLabel = groupBy === 'product' ? 'Product' : 'Legal Entity';
    return (
        <table>
            <thead className="u_table-resource-header">
                <tr>
                    <th className="u_text-left">{dimensionLabel}</th>
                    <th className="u_text-center">Total</th>
                    <th className="u_text-center">Active</th>
                    <th className="u_text-center">Inactive</th>
                    <th className="u_text-center">Present</th>
                    <th className="u_text-center">Absent</th>
                </tr>
            </thead>
            <tbody>
                {list.map((row, idx) => {
                    const label = groupBy === 'product'
                        ? (row?.label || row?.product || '-')
                        : (row?.name || '-');
                    const key = (row?.product || row?.companyId?.toString() || idx).toString();
                    return (
                        <tr key={key}>
                            <td>
                                <span className="u_text-bold u_color-title">{label}</span>
                            </td>
                            <td className="u_text-center">
                                <CountCell value={row?.total?.all} disabled/>
                            </td>
                            <td className="u_text-center">
                                <CountCell value={row?.total?.active} accent="u_color-green" disabled/>
                            </td>
                            <td className="u_text-center">
                                <CountCell value={row?.total?.inactive} disabled/>
                            </td>
                            <td className="u_text-center">
                                <CountCell value={row?.total?.present} disabled/>
                            </td>
                            <td className="u_text-center">
                                <CountCell value={row?.total?.absent} disabled/>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

const GroupedPivotTable = ({list, dateList = [], groupBy}) => {
    const dimensionLabel = groupBy === 'product' ? 'Product' : 'Legal Entity';
    const safeDateList = Array.isArray(dateList) ? dateList : [];
    return (
        <table>
            <thead className="u_table-resource-header">
                <tr>
                    <th className="u_text-left">{dimensionLabel}</th>
                    {safeDateList.map(key => (
                        <th key={key} className="u_text-center">
                            <div className="u_flex u_direction-column u_align-center">
                                <span>{formatDateKeyShort(key)}</span>
                                <span className="u_small-font u_color-gray">{formatDateKeyWeekday(key)}</span>
                            </div>
                        </th>
                    ))}
                    <th className="u_text-center">Latest</th>
                </tr>
            </thead>
            <tbody>
                {list.map((row, idx) => {
                    const label = groupBy === 'product'
                        ? (row?.label || row?.product || '-')
                        : (row?.name || '-');
                    const key = (row?.product || row?.companyId?.toString() || idx).toString();
                    return (
                        <tr key={key}>
                            <td>
                                <span className="u_text-bold u_color-title">{label}</span>
                            </td>
                            {safeDateList.map(dKey => {
                                const cell = row?.perDate?.[dKey] || null;
                                return (
                                    <td key={dKey} className="u_text-center">
                                        <PivotDateCell cell={cell}/>
                                    </td>
                                );
                            })}
                            <td className="u_text-center">
                                <LatestStackedCell
                                    total={row?.latestTotal}
                                    active={row?.latestActive}
                                    drillEnabled={false}
                                />
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

const DailyTableDetailed = ({list, onDrill}) => (
    <table>
        <thead className="u_table-resource-header">
        <tr>
            <th className="u_text-left">Date (IST)</th>
            <th className="u_text-right">Total</th>
            <th className="u_text-right">Active</th>
            <th className="u_text-right">Inactive</th>
            <th className="u_text-right">Present</th>
            <th className="u_text-right">Absent</th>
            <th className="u_text-right">Day-over-Day</th>
            <th className="u_text-center">Details</th>
        </tr>
        </thead>
        <tbody>
        {list.map((row, idx) => {
            const drillEnabled = !!row?.s3Key;
            const fireDrill = (extras = {}) => {
                if (!drillEnabled) return;
                onDrill(buildDrillCtx(row, extras));
            };
            return (
                <tr key={`${row?.dbId}-${row?.date}-${idx}`}>
                    <td>
                        <div className="u_flex u_direction-column">
                            <span className="u_text-bold u_color-title">{formatISTDate(row?.date)}</span>
                            <span className="u_small-font u_color-gray">{formatISTWeekday(row?.date)}</span>
                        </div>
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.all}
                            onClick={() => fireDrill({status: 'all'})}
                            disabled={!drillEnabled}
                            tooltip={<span>All users in the organization roster on {formatISTDate(row?.date)} (active + inactive combined).</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.active}
                            accent="u_color-green"
                            onClick={() => fireDrill({status: 'active'})}
                            disabled={!drillEnabled}
                            tooltip={<span>Users with active platform access on {formatISTDate(row?.date)} (the billable headcount for this single IST day).</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.inactive}
                            onClick={() => fireDrill({status: 'inactive'})}
                            disabled={!drillEnabled}
                            tooltip={<span>Users on the organization roster but without active platform access on {formatISTDate(row?.date)} (e.g. deactivated accounts).</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.present}
                            onClick={() => fireDrill({status: 'present'})}
                            disabled={!drillEnabled}
                            tooltip={<span>Users who clocked in (had an attendance entry) on {formatISTDate(row?.date)}.</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <CountCell
                            value={row?.total?.absent}
                            onClick={() => fireDrill({status: 'absent'})}
                            disabled={!drillEnabled}
                            tooltip={<span>Users with no clock-in (no attendance entry) on {formatISTDate(row?.date)}.</span>}
                        />
                    </td>
                    <td className="u_text-right">
                        <DailyChangesCell
                            addedCount={row?.addedCount}
                            removedCount={row?.removedCount}
                            hasBaseline={!!row?.prevSnapshotS3Key}
                            onDrill={fireDrill}
                        />
                    </td>
                    <td className="u_text-center">
                        <CountBreakdownPopover
                            row={row}
                            granularity="daily"
                            onDrill={fireDrill}
                        />
                    </td>
                </tr>
            );
        })}
        </tbody>
    </table>
);

const StatStripCell = ({icon, iconBg, label, value, valueClass, onClick, last, tooltip, sublabel}) => {
    const isClickable = !!onClick;
    const cls = `u_text-bold u_font-16 ${valueClass || 'u_color-title'} ${isClickable ? 'u_cp' : ''}`.trim();
    const valueNode = (
        <span className={cls} onClick={isClickable ? onClick : undefined}>{value}</span>
    );
    return (
        <div className={`u_flex u_align-center u_flex-1 u_px-15 u_py-10 ${last ? '' : 'u_br-light'}`}>
            {icon && (
                <div className={`u_flex u_align-center u_content-center u_p-10 u_radius-8 u_mr-10 u_flex-shrink ${iconBg || 'u_bg-alice'}`}>
                    {icon}
                </div>
            )}
            <div className="u_flex u_direction-column">
                <span className="u_small-font u_color-gray">{label}</span>
                {tooltip ? (
                    <UPopup params={{className: 'u_tooltip'}} desc={tooltip}>{valueNode}</UPopup>
                ) : valueNode}
                {sublabel && <span className="u_small-font u_color-gray u_mt-3">{sublabel}</span>}
            </div>
        </div>
    );
};

const DrillAnchor = ({label, value, onClick, last, tooltip}) => {
    const isClickable = !!onClick;
    const valueColor = isClickable ? 'u_color-blue' : 'u_color-title';
    const inner = (
        <span
            className={`u_small-font ${isClickable ? 'u_cp' : ''}`.trim()}
            onClick={isClickable ? onClick : undefined}
        >
            <span className="u_color-gray u_mr-5">{label}</span>
            <span className={`${valueColor} u_text-bold`}>{formatNumber(value)}</span>
        </span>
    );
    return (
        <span className="u_flex u_align-center">
            {tooltip ? <UPopup params={{className: 'u_tooltip'}} desc={tooltip}>{inner}</UPopup> : inner}
            {!last && <span className="u_color-gray u_mx-10">·</span>}
        </span>
    );
};

const MonthDetailCard = ({row, onDrill}) => {
    const drillEnabled = !!row?.s3Key;
    const fireDrill = (extras = {}) => {
        if (!drillEnabled) return;
        onDrill(buildDrillCtx(row, extras));
    };
    const monthLabel = `${String(row?.month || '').padStart(2, '0')}/${row?.year || '-'}`;
    const monthLong = (row?.year && row?.month)
        ? moment(`${row.year}-${String(row.month).padStart(2, '0')}-01`).format('MMMM YYYY')
        : monthLabel;

    const billable = row?.total?.billable || 0;
    const uniqueActive = row?.total?.uniqueActive || 0;
    const uniqueInactive = row?.total?.uniqueInactive || 0;
    const uniquePresent = row?.total?.uniquePresent || 0;
    const uniqueAbsent = row?.total?.uniqueAbsent || 0;
    const churn = readMonthChurn(row);
    const addEmployee = churn.joined;
    const removeEmployee = churn.left;
    const daysInMonth = row?.daysInMonth;
    // Mid-month-onboarded tenants have a shorter effective window than calendar days.
    const effectiveDaysInMonth = typeof row?.effectiveDaysInMonth === 'number' && row.effectiveDaysInMonth > 0
        ? row.effectiveDaysInMonth
        : daysInMonth;
    const peakActive = formatNumber(row?.total?.peakActive);

    return (
        <div className="u_b-light u_radius-8 u_p-15 u_mb-15 u_bg-white">
            <div className="u_flex u_align-center u_content-between u_flex-wrap u_mb-15 u_pb-10 u_bb-light">
                <div className="u_flex u_align-center">
                    <div className="u_flex u_align-center u_content-center u_p-10 u_radius-8 u_bg-alice u_mr-10">
                        <Icon.Calendar size={20} fill={COLOR.u_blue}/>
                    </div>
                    <div className="u_flex u_direction-column">
                        <h3 className="u_color-title">{monthLong}</h3>
                        <span className="u_small-font u_color-gray">{monthLabel}</span>
                    </div>
                </div>
                <div className="u_flex u_align-center">
                    <div className="u_flex u_align-center u_b-light u_radius-8 u_px-10 u_py-8 u_mr-10">
                        <Icon.Calendar size={16} fill={COLOR.u_icon_bg} className="u_mr-8"/>
                        <span className="u_font-14 u_color-gray u_mr-8">Days</span>
                        {(() => {
                            const counted = typeof row?.daysCounted === 'number' ? row.daysCounted : 0;
                            const total = typeof effectiveDaysInMonth === 'number' && effectiveDaysInMonth > 0 ? effectiveDaysInMonth : null;
                            const failures = Array.isArray(row?.s3FetchFailures) ? row.s3FetchFailures : [];
                            const gaps = Array.isArray(row?.cronGapDates) ? row.cronGapDates : [];
                            const hasIssues = failures.length > 0 || gaps.length > 0;
                            if (total === null) {
                                return <span className="u_font-14 u_text-bold u_color-title">{counted}</span>;
                            }
                            const isComplete = counted >= total;
                            if (isComplete) {
                                return <span className="u_font-14 u_text-bold u_color-title">{counted}</span>;
                            }
                            // In-progress = neutral; only S3/cron-gap issues turn orange.
                            const remaining = total - counted;
                            return hasIssues ? (
                                <UPopup
                                    params={{className: 'u_tooltip'}}
                                    desc={<span>{counted} of {total} days captured. {failures.length + gaps.length} day(s) missing — see Audit & Methodology.</span>}
                                >
                                    <span className="u_font-14 u_text-bold u_color-orange u_cp">{counted} / {total}</span>
                                </UPopup>
                            ) : (
                                <UPopup
                                    params={{className: 'u_tooltip'}}
                                    desc={<span>Month in progress — {counted} of {total} days captured, {remaining} day{remaining === 1 ? '' : 's'} remaining.</span>}
                                >
                                    <span className="u_font-14 u_text-bold u_color-title">{counted} / {total}</span>
                                </UPopup>
                            );
                        })()}
                        {row?.isPartial && <span className="u_ml-5"><PartialDataBadge failures={row?.s3FetchFailures} cronGapDates={row?.cronGapDates}/></span>}
                    </div>
                    <CountBreakdownPopover
                        row={row}
                        granularity="monthly"
                        onDrill={fireDrill}
                    />
                </div>
            </div>

            <div
                className={`u_flex u_align-center u_content-between u_flex-wrap u_p-15 u_radius-8 u_bg-lightgreen u_mb-15 ${drillEnabled ? 'u_cp' : ''}`.trim()}
                onClick={drillEnabled ? () => fireDrill({status: 'active'}) : undefined}
            >
                <div className="u_flex u_direction-column">
                    <span className="u_small-font u_color-gray u_mb-3">BILLABLE EMPLOYEES</span>
                    <div className="u_flex u_align-baseline u_flex-wrap">
                        <UPopup
                            params={{className: 'u_tooltip'}}
                            desc={
                                <span>
                                    <b>{formatNumber(billable)}</b> distinct users active on AT LEAST ONE day in {monthLong}.
                                    <br/>= set union across daily snapshots (includes within-month transients).
                                </span>
                            }
                        >
                            <h1 className="u_color-green u_text-bold u_mr-10">{formatNumber(billable)}</h1>
                        </UPopup>
                        <MoMDeltaCell
                            current={billable}
                            prev={row?.prevMonth?.billable}
                            prevYear={row?.prevMonth?.year}
                            prevMonth={row?.prevMonth?.month}
                        />
                    </div>
                    {billable > 0 && (
                        <span className="u_small-font u_color-gray u_mt-5">
                            Distinct users active on any day in {monthLong}
                            {row?.daysCounted ? ` · ${row.daysCounted} day${row.daysCounted === 1 ? '' : 's'} captured` : ''}
                        </span>
                    )}
                </div>
                <div className="u_flex u_align-center">
                    <Icon.MultiUser size={32} fill={COLOR.u_green}/>
                </div>
            </div>

            <div className="u_flex u_b-light u_radius-8 u_mb-15">
                <StatStripCell
                    icon={<Icon.Plus size={18} fill={COLOR.u_green}/>}
                    iconBg="u_bg-lightgreen"
                    label="JOINERS"
                    value={addEmployee > 0 ? `+${formatNumber(addEmployee)}` : '0'}
                    valueClass={addEmployee > 0 ? 'u_color-green' : 'u_color-gray'}
                    onClick={addEmployee > 0 && drillEnabled ? () => fireDrill({status: 'joiners'}) : null}
                    tooltip={
                        <span>
                            <b>{formatNumber(addEmployee)}</b> users joined the active roster during {monthLong}.
                            <br/>= sum of day-over-day joins, same as the Activity timeline.
                        </span>
                    }
                />
                <StatStripCell
                    icon={<Icon.Minus size={18} fill={COLOR.u_orange}/>}
                    iconBg="u_bg-lightorange"
                    label="LEAVERS"
                    value={removeEmployee > 0 ? `−${formatNumber(removeEmployee)}` : '0'}
                    valueClass={removeEmployee > 0 ? 'u_color-orange' : 'u_color-gray'}
                    onClick={removeEmployee > 0 && drillEnabled ? () => fireDrill({status: 'leavers'}) : null}
                    tooltip={
                        <span>
                            <b>{formatNumber(removeEmployee)}</b> users left the active roster during {monthLong}.
                            <br/>= sum of day-over-day leaves, same as the Activity timeline.
                        </span>
                    }
                />
                <StatStripCell
                    icon={<Icon.LineChart size={18} fill={COLOR.u_blue}/>}
                    iconBg="u_bg-alice"
                    label="PEAK ACTIVE (single day)"
                    value={peakActive}
                    last
                    tooltip={
                        <span>
                            <b>{peakActive}</b> = maximum active users observed on any single day in {monthLong}.
                            <br/>Compare against Billable ({formatNumber(billable)}) = users active on ANY day this month (set union).
                        </span>
                    }
                />
            </div>

            <div className="u_flex u_align-center u_flex-wrap">
                <span className="u_small-font u_color-gray u_mr-10">Drill into:</span>
                <DrillAnchor
                    label="Inactive"
                    value={uniqueInactive}
                    onClick={drillEnabled ? () => fireDrill({status: 'inactive'}) : null}
                    tooltip={<span>Distinct users marked inactive on ≥1 day in {monthLong} (on the organization roster but without active platform access on that day).</span>}
                />
                <DrillAnchor
                    label="Present"
                    value={uniquePresent}
                    onClick={drillEnabled ? () => fireDrill({status: 'present'}) : null}
                    tooltip={<span>Distinct users who clocked in (had an attendance entry) on ≥1 day in {monthLong}.</span>}
                />
                <DrillAnchor
                    label="Absent"
                    value={uniqueAbsent}
                    onClick={drillEnabled ? () => fireDrill({status: 'absent'}) : null}
                    last
                    tooltip={<span>Distinct users marked absent (no clock-in) on ≥1 day in {monthLong}.</span>}
                />
            </div>
        </div>
    );
};


const BreakdownRow = ({icon, label, sublabel, billable, joiners, leavers, drillEnabled, onDrill, rightSlot}) => {
    const cls = `u_flex u_align-center u_content-between u_py-10 u_px-10 u_bb-light u_flex-wrap${drillEnabled ? ' u_cp' : ''}`.trim();
    return (
        <div className={cls} onClick={drillEnabled ? onDrill : undefined}>
            <div className="u_flex u_align-center u_flex-1">
                {icon && <div className="u_flex u_align-center u_content-center u_p-10 u_radius-8 u_bg-alice u_mr-10 u_flex-shrink">{icon}</div>}
                <div className="u_flex u_direction-column">
                    <span className="u_text-bold u_color-title u_font-14">{label}</span>
                    {sublabel && <span className="u_small-font u_color-gray">{sublabel}</span>}
                </div>
            </div>
            <div className="u_flex u_align-center u_flex-wrap">
                <div className="u_flex u_direction-column u_align-end u_mr-15">
                    <span className="u_small-font u_color-gray">BILLABLE</span>
                    <span className="u_text-bold u_color-green u_font-16">{formatNumber(billable)}</span>
                </div>
                <div className="u_flex u_direction-column u_align-end u_mr-15">
                    <span className="u_small-font u_color-gray">JOINERS</span>
                    <span className={`u_text-bold u_font-14 ${joiners > 0 ? 'u_color-green' : 'u_color-gray'}`}>
                        {joiners > 0 ? `+${formatNumber(joiners)}` : '0'}
                    </span>
                </div>
                <div className="u_flex u_direction-column u_align-end u_mr-15">
                    <span className="u_small-font u_color-gray">LEAVERS</span>
                    <span className={`u_text-bold u_font-14 ${leavers > 0 ? 'u_color-orange' : 'u_color-gray'}`}>
                        {leavers > 0 ? `−${formatNumber(leavers)}` : '0'}
                    </span>
                </div>
                {rightSlot}
            </div>
        </div>
    );
};

const ReconciliationFooter = ({label, sum, total, suffix = ''}) => {
    const matches = sum === total;
    return (
        <div className={`u_flex u_align-center u_content-between u_px-10 u_py-10 u_radius-8 ${matches ? 'u_bg-lightgreen' : 'u_bg-lightorange'}`}>
            <span className="u_small-font u_color-gray">{label}</span>
            <span className="u_flex u_align-center">
                <span className="u_font-14 u_color-title u_mr-5">
                    Σ = {formatNumber(sum)}
                    {suffix && <span className="u_color-gray u_ml-5">{suffix}</span>}
                </span>
                <span className="u_color-gray u_mx-5">·</span>
                <span className="u_font-14 u_color-title u_mr-5">Company = {formatNumber(total)}</span>
                <span className={`u_text-bold u_ml-10 u_font-16 ${matches ? 'u_color-green' : 'u_color-orange'}`}>
                    {matches ? '✓ match' : '✗ mismatch'}
                </span>
            </span>
        </div>
    );
};

const LegalEntityTab = ({row, onDrill}) => {
    const drillEnabled = !!row?.s3Key;
    const fireDrill = (extras = {}) => {
        if (!drillEnabled) return;
        onDrill(buildDrillCtx(row, extras));
    };

    const entities = Array.isArray(row?.bySubCompany) ? row.bySubCompany : [];
    const churnStored = readMonthChurn(row).stored;
    const addedMap = churnStored ? (row?.joinedCountBySubCompany || {}) : (row?.addedCountBySubCompany || {});
    const removedMap = churnStored ? (row?.leftCountBySubCompany || {}) : (row?.removedCountBySubCompany || {});
    const companyBillable = row?.total?.billable || row?.total?.uniqueActive || 0;

    if (entities.length === 0) {
        return (
            <div className="u_flex u_direction-column u_align-center u_content-center u_p-20 u_py-30">
                <div className="u_flex u_align-center u_content-center u_p-10 u_radius-8 u_bg-alice u_mb-10">
                    <Icon.MultiUser size={20} fill={COLOR.u_blue}/>
                </div>
                <span className="u_color-title u_text-bold u_font-14 u_mb-5">No legal entities configured</span>
                <span className="u_small-font u_color-gray u_text-center" style={{maxWidth: '480px'}}>
                    The company total ({formatNumber(companyBillable)}) is the only entity-scope billable.
                </span>
            </div>
        );
    }

    const sorted = [...entities].sort((a, b) => (b?.billable || b?.uniqueActive || 0) - (a?.billable || a?.uniqueActive || 0));

    // Σ(entity.billable) can exceed company.billable when users changed entity mid-month — detect + explain.
    const entitiesSum = sorted.reduce((n, e) => n + (e?.billable || e?.uniqueActive || 0), 0);
    const entitiesExceedCompany = entitiesSum > companyBillable;
    const crossEntityOverlap = entitiesExceedCompany ? entitiesSum - companyBillable : 0;
    const parentResidue = entitiesExceedCompany ? 0 : (companyBillable - entitiesSum);
    const reconciledSum = entitiesSum + parentResidue;

    return (
        <div className="u_p-10">
            <div className="u_b-light u_radius-8">
                {sorted.map((sc, idx) => {
                    const scId = sc?.companyId?.toString?.() || sc?.companyId || '';
                    const hasName = !!(sc?.name && sc.name.toString().trim());
                    const labelNode = hasName ? sc.name : (
                        <UPopup
                            params={{className: 'u_tooltip'}}
                            desc={
                                <span>
                                    This legal entity has no name set in HRMS.
                                    Go to HRMS → Settings → Sub Companies and add a name
                                    so it shows correctly on the billing report.
                                </span>
                            }
                        >
                            <span className="u_color-orange u_cp">(unnamed entity)</span>
                        </UPopup>
                    );
                    return (
                        <BreakdownRow
                            key={scId || `sc-${idx}`}
                            icon={<Icon.Bank size={18} fill={COLOR.u_blue}/>}
                            label={labelNode}
                            sublabel={null}
                            billable={sc?.billable || sc?.uniqueActive || 0}
                            joiners={addedMap[scId] || 0}
                            leavers={removedMap[scId] || 0}
                            drillEnabled={drillEnabled}
                            onDrill={() => fireDrill({status: 'active', subCompanyId: scId, subCompanyName: sc?.name})}
                        />
                    );
                })}
                {parentResidue > 0 && (
                    <BreakdownRow
                        icon={<Icon.MultiUser size={18} fill={COLOR.u_icon_bg}/>}
                        label="Parent Company"
                        sublabel="Users without a legal-entity assignment"
                        billable={parentResidue}
                        joiners={0}
                        leavers={0}
                        drillEnabled={drillEnabled}
                        onDrill={() => fireDrill({status: 'active', isParentResidue: true, subCompanyName: 'Parent Company'})}
                    />
                )}
            </div>
            <div className="u_mt-15">
                <ReconciliationFooter
                    label="Entity billables add up to company total"
                    sum={reconciledSum}
                    total={companyBillable}
                    suffix={parentResidue > 0 ? `(includes ${formatNumber(parentResidue)} parent residue)` : ''}
                />
                {entitiesExceedCompany && (
                    <div className="u_flex u_align-start u_p-10 u_radius-8 u_bg-alice u_mt-10">
                        <Icon.Info size={16} fill={COLOR.u_blue} className="u_mr-8 u_mt-3 u_flex-shrink"/>
                        <span className="u_small-font u_color-font">
                            <b>{formatNumber(crossEntityOverlap)}</b> user
                            {crossEntityOverlap === 1 ? '' : 's'} changed legal entity within this month —
                            they appear in BOTH their first-day entity and their last-day entity.
                            That's why Σ entity billables ({formatNumber(entitiesSum)}) exceeds company billable
                            ({formatNumber(companyBillable)}). Each user is still counted exactly ONCE in the
                            company total.
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};

const PRODUCT_ICON = {
    hrms: <Icon.HRMS size={28}/>,
    pms: <Icon.PMS size={28}/>,
    payroll: <Icon.PayrollLogo size={28}/>,
    chat: <Icon.UbsChat size={28}/>,
    survey: <Icon.SurveyLogo size={28}/>,
    recruit: <Icon.ATSLogo size={28}/>,
    assets: <Icon.AssetsLogo size={28}/>,
    performance: <Icon.Performance size={28}/>,
    track: <Icon.SuperTrack size={28}/>,
};

const PRODUCT_LABEL_MAP = BILLING_PRODUCT_ITEMS.reduce((m, i) => { m[i.value] = i.label; return m; }, {});
const RECRUIT_KEY = 'recruit';
const RECRUIT_PRODUCT_ACCESS_KEY = 'recruitProductAccess';
const RECRUIT_NOTE = 'Billable = employees in an ATS Admin or Recruiter role (billed). Product Access = employees with Recruit access (not billed).';

const PLAN_TAG = {
    paid: {title: 'Paid', color: COLOR.u_green},
    free: {title: 'Free', color: COLOR.u_pastelred},
};

const monthLabelOf = (row) => (row?.year && row?.month ? moment(`${row.year}-${String(row.month).padStart(2, '0')}-01`).format('MMM YYYY') : '');
const planDay = (d) => (d ? moment(d, 'YYYY-MM-DD').format('DD MMM YYYY') : null);

const PlanTags = ({plan}) => {
    if (!plan) return null;
    const tag = PLAN_TAG[plan.status];
    const period = plan.start || plan.end ? `${planDay(plan.start) || '-'} to ${planDay(plan.end) || 'No end date'}` : null;
    return (
        <div className="u_flex u_align-center u_flex-wrap u_mt-5">
            {tag && <UTags className="u_ib u_mr-5" color={tag.color} title={tag.title}/>}
            {plan.cycle && <UTags className="u_ib u_mr-5" color={COLOR.u_blue} title={plan.cycle}/>}
            {period && <span className="u_small-font u_color-gray">{period}</span>}
        </div>
    );
};

const Figure = ({label, value, valueClass, last}) => (
    <div className={`u_flex u_direction-column u_align-end${last ? '' : ' u_mr-15'}`}>
        <span className="u_small-font u_color-gray">{label}</span>
        <span className={`u_text-bold u_font-14 ${valueClass}`}>{value}</span>
    </div>
);

const SectionCard = ({title, description, children}) => (
    <div className="u_bg-white u_b-light u_radius-8 u_mb-15">
        <div className="u_bg-thead u_bb-light u_radius-top-8 u_px-15 u_py-10">
            <p className="u_color-title u_font-14 u_text-bold u_mb-0">{title}</p>
            <span className="u_small-font u_color-gray">{description}</span>
        </div>
        {children}
    </div>
);

const ProductBreakdownRow = ({productKey, plan, billable, joiners, leavers, sublabel, note, extraFigure, drillEnabled, onDrill, last}) => {
    const icon = PRODUCT_ICON[productKey] || <Icon.GridView size={24} fill={COLOR.u_blue}/>;
    const showChurn = joiners !== null && leavers !== null;
    const cls = `u_flex u_align-center u_content-between u_py-10 u_px-15 u_flex-wrap${last ? '' : ' u_bb-light'}${drillEnabled ? ' u_cp' : ''}`;
    return (
        <div className={cls} onClick={drillEnabled ? onDrill : undefined}>
            <div className="u_flex u_align-center u_flex-1">
                <div className="u_flex u_align-center u_content-center u_mr-10 u_flex-shrink">{icon}</div>
                <div className="u_flex u_direction-column">
                    <div className="u_flex u_align-center">
                        <span className="u_text-bold u_color-title u_font-14">{PRODUCT_LABEL_MAP[productKey] || productKey}</span>
                        {sublabel && <span className="u_small-font u_color-gray u_ml-10">{sublabel}</span>}
                    </div>
                    <PlanTags plan={plan}/>
                    {note && <span className="u_small-font u_color-gray u_mt-5">{note}</span>}
                </div>
            </div>
            <div className="u_flex u_align-center u_flex-wrap">
                <Figure label="BILLABLE" value={formatNumber(billable)} valueClass="u_color-green u_font-16" last={!extraFigure && !showChurn}/>
                {extraFigure && <Figure label={extraFigure.label} value={formatNumber(extraFigure.value)} valueClass="u_color-title u_font-16" last={!showChurn}/>}
                {showChurn && <Figure label="JOINERS" value={joiners > 0 ? `+${formatNumber(joiners)}` : '0'} valueClass={joiners > 0 ? 'u_color-green' : 'u_color-gray'}/>}
                {showChurn && <Figure label="LEAVERS" value={leavers > 0 ? `-${formatNumber(leavers)}` : '0'} valueClass={leavers > 0 ? 'u_color-orange' : 'u_color-gray'} last/>}
            </div>
        </div>
    );
};

const AddonRow = ({addon, billable, last}) => (
    <div className={`u_flex u_align-center u_content-between u_py-10 u_px-15 u_flex-wrap${last ? '' : ' u_bb-light'}`}>
        <div className="u_flex u_align-center u_flex-1">
            <div className="u_flex u_align-center u_content-center u_p-5 u_radius-8 u_bg-alice u_mr-10 u_flex-shrink">
                <Icon.Plus size={16} fill={COLOR.u_blue}/>
            </div>
            <div className="u_flex u_direction-column">
                <div className="u_flex u_align-center">
                    <span className="u_text-bold u_color-title u_font-14">{addon.label}</span>
                    <span className="u_small-font u_color-gray u_ml-10">Add-on of {addon.productLabel}</span>
                </div>
                <PlanTags plan={{status: addon.status}}/>
            </div>
        </div>
        <Figure label="BILLABLE" value={formatNumber(billable)} valueClass="u_color-green u_font-16" last/>
    </div>
);

const EmptyBlock = ({icon, title, text}) => (
    <div className="u_flex u_direction-column u_align-center u_content-center u_p-20 u_py-30">
        <div className="u_flex u_align-center u_content-center u_p-10 u_radius-8 u_bg-alice u_mb-10">{icon}</div>
        <span className="u_color-title u_text-bold u_font-14 u_mb-5">{title}</span>
        <span className="u_small-font u_color-gray u_text-center">{text}</span>
    </div>
);

const usageOf = (bucket) => bucket?.billable || bucket?.uniqueActive || 0;

const productEntriesOf = (row) => {
    const byProduct = row?.byProduct || {};
    if (row?.plans) {
        return row.plans.products
            .map(plan => ({key: plan.key, plan, bucket: byProduct[plan.key] || {}}))
            .sort((a, b) => usageOf(b.bucket) - usageOf(a.bucket));
    }
    return Object.entries(byProduct)
        .filter(([, v]) => usageOf(v) > 0)
        .map(([key, bucket]) => ({key, plan: null, bucket}))
        .sort((a, b) => usageOf(b.bucket) - usageOf(a.bucket));
};

const ProductTab = ({row, onDrill}) => {
    const drillEnabled = !!row?.s3Key;
    const fireDrill = (extras = {}) => {
        if (!drillEnabled) return;
        onDrill(buildDrillCtx(row, extras));
    };

    const plans = row?.plans || null;
    const monthLabel = monthLabelOf(row);
    const churnStored = readMonthChurn(row).stored;
    const addedMap = churnStored ? (row?.joinedCountByProduct || {}) : (row?.addedCountByProduct || {});
    const removedMap = churnStored ? (row?.leftCountByProduct || {}) : (row?.removedCountByProduct || {});
    const byFeature = row?.byFeature || {};
    const companyBillable = row?.total?.billable || row?.total?.uniqueActive || 0;
    const productEntries = productEntriesOf(row);

    if (plans && productEntries.length === 0) {
        return <EmptyBlock icon={<Icon.Category size={20} fill={COLOR.u_blue}/>} title="No plan found for this month" text={`This company had no product plan in ${monthLabel}.`}/>;
    }
    if (productEntries.length === 0) {
        return <EmptyBlock icon={<Icon.Category size={20} fill={COLOR.u_blue}/>} title="No product usage" text="No product had active users this month."/>;
    }

    const productsSum = productEntries.reduce((n, e) => n + usageOf(e.bucket), 0);
    const addons = plans?.addons || [];

    return (
        <div className="u_p-10">
            {!plans && (
                <div className="u_flex u_align-center u_p-10 u_radius-8 u_bg-lightorange u_mb-15">
                    <Icon.Info size={16} fill={COLOR.u_orange} className="u_mr-8 u_flex-shrink"/>
                    <span className="u_font-14 u_color-font">Plans could not be loaded, so every product with users is shown.</span>
                </div>
            )}
            {productEntries.length > 1 && (
                <div className="u_p-10 u_bg-alice u_radius-8 u_mb-15 u_flex u_align-center">
                    <Icon.Info size={18} fill={COLOR.u_blue} className="u_mr-10 u_flex-shrink"/>
                    <span className="u_font-14 u_color-font">
                        An employee with more than one product is counted in each, so the product totals ({formatNumber(productsSum)}) add up to more than the company billable ({formatNumber(companyBillable)}).
                    </span>
                </div>
            )}

            <SectionCard title="Products" description={plans ? `Plans active in ${monthLabel}` : 'Products with active users this month'}>
                {productEntries.map(({key, plan, bucket}, idx) => (
                    <ProductBreakdownRow
                        key={key}
                        productKey={key}
                        plan={plan}
                        sublabel={(bucket?.peakActive || 0) > 0 ? `Peak ${formatNumber(bucket?.peakActive)}` : null}
                        billable={usageOf(bucket)}
                        note={key === RECRUIT_KEY && byFeature[RECRUIT_PRODUCT_ACCESS_KEY] ? RECRUIT_NOTE : null}
                        extraFigure={key === RECRUIT_KEY && byFeature[RECRUIT_PRODUCT_ACCESS_KEY] ? {label: 'PRODUCT ACCESS', value: usageOf(byFeature[RECRUIT_PRODUCT_ACCESS_KEY])} : null}
                        joiners={row?.subCompanyId ? null : (addedMap[key] || 0)}
                        leavers={row?.subCompanyId ? null : (removedMap[key] || 0)}
                        drillEnabled={drillEnabled && usageOf(bucket) > 0}
                        onDrill={() => fireDrill({status: 'active', product: key})}
                        last={idx === productEntries.length - 1}
                    />
                ))}
            </SectionCard>

            {plans && !row?.subCompanyId && (
                <SectionCard title="Add-ons" description={`Add-ons switched on in these plans in ${monthLabel}`}>
                    {addons.length ? addons.map((addon, idx) => (
                        <AddonRow key={addon.key} addon={addon} billable={usageOf(byFeature[addon.key])} last={idx === addons.length - 1}/>
                    )) : (
                        <div className="u_px-15 u_py-10 u_small-font u_color-gray">No add-ons on these plans.</div>
                    )}
                </SectionCard>
            )}
        </div>
    );
};

const AuditRow = ({icon, iconBg, label, value, valueClass, sublabel, last}) => (
    <div className={`u_flex u_align-center u_content-between u_py-10 u_px-15 u_flex-wrap${last ? '' : ' u_bb-light'}`}>
        <div className="u_flex u_align-center u_flex-1">
            <div className={`u_flex u_align-center u_content-center u_p-10 u_radius-8 u_mr-10 u_flex-shrink ${iconBg || 'u_bg-alice'}`}>
                {icon}
            </div>
            <span className="u_font-14 u_color-title">{label}</span>
        </div>
        <div className="u_flex u_direction-column u_align-end">
            <span className={`u_text-bold u_font-14 ${valueClass || 'u_color-title'}`}>{value}</span>
            {sublabel && <span className="u_small-font u_color-gray">{sublabel}</span>}
        </div>
    </div>
);

const MethodologyRow = ({icon, iconBg, title, body, last}) => (
    <div className={`u_flex u_py-10 u_px-15${last ? '' : ' u_bb-light'}`}>
        <div className={`u_flex u_align-center u_content-center u_p-10 u_radius-8 u_mr-10 u_flex-shrink ${iconBg || 'u_bg-alice'}`}>
            {icon}
        </div>
        <div className="u_flex u_direction-column u_flex-1">
            <span className="u_text-bold u_color-title u_font-14 u_mb-3">{title}</span>
            <span className="u_color-font u_font-14">{body}</span>
        </div>
    </div>
);

const AuditTab = ({row}) => {
    const daysCounted = typeof row?.daysCounted === 'number' ? row.daysCounted : 0;
    const daysInMonth = typeof row?.daysInMonth === 'number' ? row.daysInMonth : 0;
    // Mid-month-onboarded tenants have effectiveDaysInMonth < daysInMonth.
    const effectiveDaysInMonth = typeof row?.effectiveDaysInMonth === 'number' && row.effectiveDaysInMonth > 0
        ? row.effectiveDaysInMonth
        : daysInMonth;
    const isComplete = effectiveDaysInMonth > 0 && daysCounted >= effectiveDaysInMonth;
    const failures = Array.isArray(row?.s3FetchFailures) ? row.s3FetchFailures : [];
    const cronGaps = Array.isArray(row?.cronGapDates) ? row.cronGapDates : [];
    const tenantJoinedMidMonth = row?.tenantJoinedMidMonth === true;
    const effectiveMonthStart = row?.effectiveMonthStart;

    const hasIssues = failures.length > 0 || cronGaps.length > 0;
    const daysRemaining = effectiveDaysInMonth > 0 ? effectiveDaysInMonth - daysCounted : 0;
    const daysIconBg = hasIssues ? 'u_bg-lightorange' : 'u_bg-lightgreen';
    const daysIconColor = hasIssues ? COLOR.u_orange : COLOR.u_green;
    const daysValueClass = hasIssues ? 'u_color-orange' : 'u_color-title';
    const completeLabel = tenantJoinedMidMonth
        ? `Captured (tenant onboarded mid-month; effective window ${effectiveDaysInMonth} day${effectiveDaysInMonth === 1 ? '' : 's'})`
        : 'Month complete';
    const daysSublabel = isComplete
        ? completeLabel
        : hasIssues
            ? `${failures.length + cronGaps.length} day(s) missing — see below`
            : effectiveDaysInMonth > 0
                ? (tenantJoinedMidMonth
                    ? `Tenant onboarded mid-month · ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining of ${effectiveDaysInMonth}-day window`
                    : `Month in progress · ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining`)
                : null;

    const failuresIconBg = failures.length > 0 ? 'u_bg-lightorange' : 'u_bg-lightgreen';
    const cronIconBg = cronGaps.length > 0 ? 'u_bg-lightorange' : 'u_bg-lightgreen';

    return (
        <div className="u_p-15">
            <h4 className="u_color-title u_mb-10">Data Health</h4>
            <div className="u_b-light u_radius-8 u_mb-15">
                <AuditRow
                    icon={<Icon.Calendar size={18} fill={daysIconColor}/>}
                    iconBg={daysIconBg}
                    label="Days Captured"
                    value={
                        <span>
                            {daysCounted}{effectiveDaysInMonth > 0 ? ` / ${effectiveDaysInMonth}` : ''}
                            {isComplete && <span className="u_color-green u_ml-5">✓</span>}
                        </span>
                    }
                    valueClass={daysValueClass}
                    sublabel={daysSublabel}
                />
                {tenantJoinedMidMonth && effectiveMonthStart && (
                    <AuditRow
                        icon={<Icon.Calendar size={18} fill={COLOR.u_blue}/>}
                        iconBg="u_bg-alice"
                        label="Tenant Onboarded This Month"
                        value={formatISTDate(effectiveMonthStart)}
                        sublabel={`Effective window: ${effectiveDaysInMonth} of ${daysInMonth} calendar days`}
                    />
                )}
                <AuditRow
                    icon={<Icon.Storage size={18} fill={failures.length > 0 ? COLOR.u_orange : COLOR.u_green}/>}
                    iconBg={failuresIconBg}
                    label="Unreadable Snapshots"
                    value={`${failures.length} day${failures.length === 1 ? '' : 's'}`}
                    valueClass={failures.length > 0 ? 'u_color-orange' : 'u_color-title'}
                />
                <AuditRow
                    icon={<Icon.Warning size={18} fill={cronGaps.length > 0 ? COLOR.u_orange : COLOR.u_green}/>}
                    iconBg={cronIconBg}
                    label="Missing Snapshots"
                    value={`${cronGaps.length} day${cronGaps.length === 1 ? '' : 's'}`}
                    sublabel={cronGaps.length > 0 ? `(${cronGaps.slice(0, 5).join(', ')}${cronGaps.length > 5 ? '…' : ''})` : null}
                    valueClass={cronGaps.length > 0 ? 'u_color-orange' : 'u_color-title'}
                    last
                />
            </div>
            {row?.isPartial && (
                <div className="u_flex u_align-center u_p-10 u_radius-8 u_bg-lightorange u_mb-15">
                    <Icon.Info size={16} fill={COLOR.u_orange} className="u_mr-8 u_flex-shrink"/>
                    <span className="u_font-14 u_color-font">
                        Counts may under-state — see the "Partial Data" sheet in the Excel export for the exact missing dates.
                    </span>
                </div>
            )}

            <h4 className="u_color-title u_mb-10">Methodology</h4>
            <div className="u_b-light u_radius-8">
                <MethodologyRow
                    icon={<Icon.MultiUser size={18} fill={COLOR.u_green}/>}
                    iconBg="u_bg-lightgreen"
                    title="Billable (Unique Active)"
                    body={
                        <span>
                            Distinct users active on AT LEAST ONE day in the month — set union across daily snapshots.
                            Includes within-month transients (users who joined AND left within the window).
                            <span className="u_color-gray u_ml-5">Current: <span className="u_text-bold u_color-title">{formatNumber(row?.total?.billable || 0)}</span>.</span>
                        </span>
                    }
                />
                <MethodologyRow
                    icon={<Icon.Plus size={18} fill={COLOR.u_green}/>}
                    iconBg="u_bg-lightgreen"
                    title="Joiners"
                    body="Every user who entered the active roster on any day of the month (sum of day-over-day joins). Matches the Activity tab."
                />
                <MethodologyRow
                    icon={<Icon.Minus size={18} fill={COLOR.u_orange}/>}
                    iconBg="u_bg-lightorange"
                    title="Leavers"
                    body="Every user who dropped out of the active roster on any day of the month (sum of day-over-day leaves). Matches the Activity tab."
                />
                <MethodologyRow
                    icon={<Icon.GridView size={18} fill={COLOR.u_blue}/>}
                    title="Per Product / Per Legal Entity"
                    body="Same Billable definition (set union), partitioned by productAccess and legalEntityCompanyId."
                    last
                />
            </div>
        </div>
    );
};

// Per-day churn timeline — only days where the active set changed appear.
const MonthActivityTab = ({row, onDrill}) => {
    const drillEnabled = !!row?.s3Key;
    const log = Array.isArray(row?.dailyChangeLog) ? row.dailyChangeLog : [];

    if (log.length === 0) {
        const stable = row?.total?.addEmployee === 0 && row?.total?.removeEmployee === 0;
        return (
            <div className="u_flex u_direction-column u_align-center u_content-center u_p-20 u_py-30">
                <div className="u_flex u_align-center u_content-center u_p-10 u_radius-8 u_bg-alice u_mb-10">
                    <Icon.Calendar size={20} fill={COLOR.u_blue}/>
                </div>
                <span className="u_color-title u_text-bold u_font-14 u_mb-5">
                    {stable ? 'No churn this month' : 'No per-day activity captured'}
                </span>
                <span className="u_small-font u_color-gray u_text-center" style={{maxWidth: '480px'}}>
                    {stable
                        ? 'Active set was stable throughout the month — no users joined or left the active roster.'
                        : 'Re-trigger this month\'s report to populate the day-by-day activity timeline.'}
                </span>
            </div>
        );
    }

    return (
        <div className="u_p-10">
            <div className="u_b-light u_radius-8">
                {log.map((entry, idx) => {
                    const dateLabel = formatISTDate(entry?.date);
                    const weekday = formatISTWeekday(entry?.date);
                    const added = entry?.addedCount || 0;
                    const removed = entry?.removedCount || 0;
                    const activeAfter = entry?.total?.active || 0;
                    const last = idx === log.length - 1;
                    const dayDrill = (status) => {
                        // Day-scoped drill from a monthly row — open as daily so the modal
                        // resolves status tabs, joiners/leavers, and download payload for
                        // this single day (not the month bookend). row.year / row.month
                        // are intentionally kept in ctx — the download path gates on granularity.
                        if (!drillEnabled || !entry?.s3Key) return;
                        onDrill(buildDrillCtx(row, {
                            status,
                            granularity: 'daily',
                            date: entry.date,
                            s3Key: entry.s3Key,
                        }));
                    };
                    const dayDrillEnabled = drillEnabled && !!entry?.s3Key;
                    return (
                        <div
                            key={`${entry?.s3Key || entry?.date || dateLabel}-${idx}`}
                            className={`u_flex u_align-center u_py-10 u_px-15 u_flex-wrap${last ? '' : ' u_bb-light'}`}
                        >
                            <div className="u_flex u_direction-column u_flex-1 u_mr-15">
                                <span className="u_text-bold u_color-title u_font-14">{dateLabel}</span>
                                <span className="u_small-font u_color-gray">{weekday} · active after: {formatNumber(activeAfter)}</span>
                            </div>
                            {added > 0 ? (
                                <UPopup
                                    params={{className: 'u_tooltip'}}
                                    desc={<span><b>{formatNumber(added)}</b> user(s) joined the active set on {dateLabel}.</span>}
                                >
                                    <span
                                        className={`u_text-bold u_color-green u_font-14 u_mr-15${dayDrillEnabled ? ' u_cp' : ''}`.trim()}
                                        onClick={dayDrillEnabled ? () => dayDrill('joiners') : undefined}
                                    >
                                        +{formatNumber(added)} joined
                                    </span>
                                </UPopup>
                            ) : (
                                <span className="u_color-gray u_font-14 u_mr-15">+0</span>
                            )}
                            {removed > 0 ? (
                                <UPopup
                                    params={{className: 'u_tooltip'}}
                                    desc={<span><b>{formatNumber(removed)}</b> user(s) removed from the active set on {dateLabel}.</span>}
                                >
                                    <span
                                        className={`u_text-bold u_color-orange u_font-14${dayDrillEnabled ? ' u_cp' : ''}`.trim()}
                                        onClick={dayDrillEnabled ? () => dayDrill('leavers') : undefined}
                                    >
                                        −{formatNumber(removed)} left
                                    </span>
                                </UPopup>
                            ) : (
                                <span className="u_color-gray u_font-14">−0</span>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="u_flex u_align-start u_p-10 u_radius-8 u_bg-alice u_mt-10">
                <Icon.Info size={16} fill={COLOR.u_blue} className="u_mr-8 u_mt-3 u_flex-shrink"/>
                <span className="u_small-font u_color-font">
                    Only days where the active set changed compared to the previous day are listed.
                    Click any +N joined / −N left to see the exact users.
                </span>
            </div>
        </div>
    );
};

// UTabs's TabContent picks children[currentTab] — render all tab components unconditionally.
const MonthDeepDive = ({row, onDrill, onProductDownload}) => {
    const [activeTab, setActiveTab] = useState(0);
    const [downloading, setDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState(null);
    const mounted = useRef(true);
    useEffect(() => () => { mounted.current = false; }, []);
    const monthLabel = monthLabelOf(row);
    const canDownload = !!onProductDownload && !!row?.s3Key && !row?.subCompanyId && (row?.plans?.products?.length || 0) > 0;
    const entityCount = Array.isArray(row?.bySubCompany) ? row.bySubCompany.length : 0;
    const productCount = productEntriesOf(row).length;
    const activityCount = Array.isArray(row?.dailyChangeLog) ? row.dailyChangeLog.length : 0;

    const downloadEmployees = () => {
        if (downloading || !canDownload) return;
        setDownloading(true);
        setDownloadError(null);
        onProductDownload(row, (res) => {
            if (!mounted.current) return;
            setDownloading(false);
            if (res?.statusCode !== 200) setDownloadError(res?.message || res?.error || 'Could not download, please try again');
        });
    };

    const downloadAction = canDownload ? (
        <div className="u_flex u_align-center">
            {downloadError && <span className="u_small-font u_color-red u_mr-10">{downloadError}</span>}
            <UPopup params={{className: 'u_tooltip'}} desc={<span>Excel of billable employees in {monthLabel}, one sheet per product and add-on</span>}>
                <div
                    role="button"
                    tabIndex={0}
                    className={`u_flex u_align-center u_b-light u_radius-8 u_px-10 u_py-6 u_bg-white u_cp${downloading ? ' u_disabled' : ''}`}
                    onClick={downloadEmployees}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); downloadEmployees(); } }}
                >
                    {downloading
                        ? <Icon.Preloader color1={COLOR.u_blue} color2={COLOR.u_blue} size={14}/>
                        : <Icon.Download fill={COLOR.u_blue} size={14}/>}
                    <span className="u_font-14 u_color-blue u_ml-8">{downloading ? 'Preparing...' : 'Download employees'}</span>
                </div>
            </UPopup>
        </div>
    ) : null;

    return (
        <div className="u_mb-15">
            <MonthDetailCard row={row} onDrill={onDrill}/>
            <div className="u_b-light u_radius-8 u_bg-white">
                <UTabs func={setActiveTab} selectedTab={activeTab} rightSide={downloadAction}>
                    <TabHeader>
                        <a>Activity{activityCount > 0 ? ` (${activityCount})` : ''}</a>
                        <a>Legal Entities{entityCount > 0 ? ` (${entityCount})` : ''}</a>
                        <a>Products{productCount > 0 ? ` (${productCount})` : ''}</a>
                        <a>Audit &amp; Methodology</a>
                    </TabHeader>
                    <TabContent>
                        <MonthActivityTab row={row} onDrill={onDrill}/>
                        <LegalEntityTab row={row} onDrill={onDrill}/>
                        <ProductTab row={row} onDrill={onDrill}/>
                        <AuditTab row={row}/>
                    </TabContent>
                </UTabs>
            </div>
        </div>
    );
};

const MonthDetailCardList = ({list, onDrill, onProductDownload}) => (
    <div className="u_flex u_direction-column">
        {list.map((row, idx) => (
            <MonthDeepDive
                key={`${row?.dbId}-${row?.year}-${row?.month}-${idx}`}
                row={row}
                onDrill={onDrill}
                onProductDownload={onProductDownload}
            />
        ))}
    </div>
);

const List = ({list = [], loader, granularity, isCompanySelected = false, groupBy = 'company', pivot = false, dateList = [], onDrill, onCompanyClick, onProductDownload}) => {
    const safeDates = Array.isArray(dateList) ? dateList : [];
    const isGroupedDimension = groupBy === 'product' || groupBy === 'legalEntity';
    const colCount = isGroupedDimension
        ? (pivot ? (1 + safeDates.length + 1) : 6)
        : pivot
            ? (1 + safeDates.length + 1)
            : isCompanySelected
                ? (granularity === 'daily' ? 8 : 4)
                : (granularity === 'daily' ? 6 : 7);

    return (
        <div className="u_layout-scrollview">
            <UCustomScrollBar>
                <div className="u_employee-list-section">
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-bordered">
                        {loader ? (
                            <table>
                                <tbody><TSkeleton col={colCount}/></tbody>
                            </table>
                        ) : list.length === 0 ? (
                            <UNoDataFound
                                image="/images/no-data-found.svg"
                                message="No billing data for this filter"
                            />
                        ) : isGroupedDimension ? (
                            pivot
                                ? <GroupedPivotTable list={list} dateList={safeDates} groupBy={groupBy}/>
                                : <GroupedFlatTable list={list} groupBy={groupBy}/>
                        ) : pivot && granularity === 'daily' && !isCompanySelected ? (
                            <DailyTablePivot
                                list={list}
                                dateList={safeDates}
                                onDrill={onDrill}
                                onCompanyClick={onCompanyClick}
                            />
                        ) : isCompanySelected ? (
                            granularity === 'daily'
                                ? <DailyTableDetailed list={list} onDrill={onDrill}/>
                                : <MonthDetailCardList list={list} onDrill={onDrill} onProductDownload={onProductDownload}/>
                        ) : (
                            granularity === 'daily'
                                ? <DailyTableMinimal list={list} onDrill={onDrill} onCompanyClick={onCompanyClick}/>
                                : <MonthlyTableMinimal list={list} onDrill={onDrill} onCompanyClick={onCompanyClick}/>
                        )}
                    </div>
                </div>
            </UCustomScrollBar>
        </div>
    );
};

export default List;
