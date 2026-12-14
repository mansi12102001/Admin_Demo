import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useDispatch} from 'react-redux';
import moment from 'moment';
import SideModal from '../../../../common/components/side-modal';
import UInput from 'ubs-framework/v2/UInput';
import UDatePicker from 'ubs-framework/v2/UDatePicker';
import UButton from 'ubs-framework/v2/UButton';
import UCustomScrollBar from 'ubs-framework/v2/UCustomScrollBar';
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import {COLOR} from 'ubs-framework/v2/common/constant';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from 'ubs-framework/v2/common/UFilters/UFilters/UFilters';

import TSkeleton from 'ubs-framework/v2/skeleton/table-skeleton';
import {billingEmployeeCountList, downloadReport} from '../../../../store/action/reports';
import {BILLING_PRODUCT_ITEMS, GRANULARITY_OPTIONS} from '../utils/constants';
import PartialDataBadge from './partial-data-badge';
import CountBreakdownPopover from './count-breakdown-popover';
import DrillDownModal from './drill-down-modal';

const IST_OFFSET_MINUTES = 330;
const formatISTDate = (d) => {
    if (!d) return '-';
    return moment.utc(d).add(IST_OFFSET_MINUTES, 'minutes').format('DD MMM YYYY');
};
const formatNumber = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : (n ?? 0));
const formatDecimal = (n, fixed = 1) => (typeof n === 'number' ? n.toFixed(fixed) : (n ?? '0'));

const PRODUCT_LABEL_MAP = BILLING_PRODUCT_ITEMS.reduce((m, i) => { m[i.value] = i.label; return m; }, {});

const PAGE_SIZE = 50;

// Modal-local payload — does not touch the parent page's Redux filter.
function buildPayload({dbId, granularity, fromDate, toDate, from, to, products, currentPage}) {
    const payload = {
        granularity: granularity || 'daily',
        dbId,
        limit: PAGE_SIZE,
        currentPage,
        order: 'desc',
    };
    if (Array.isArray(products) && products.length > 0) payload.products = products;
    if (granularity === 'daily') {
        if (fromDate) payload.fromDate = moment(fromDate).format('YYYY-MM-DD');
        if (toDate) payload.toDate = moment(toDate).format('YYYY-MM-DD');
    } else {
        if (from?.year && from?.month) payload.from = from;
        if (to?.year && to?.month) payload.to = to;
    }
    return payload;
}

const CompanyDetailModal = ({row, onClose, initialGranularity}) => {
    const dispatch = useDispatch();
    const dbId = row?.dbId;

    // Local filter state — independent of parent page's Redux filter.
    const [granularity, setGranularity] = useState(initialGranularity || 'daily');
    const [fromDate, setFromDate] = useState(null);
    const [toDate, setToDate] = useState(null);
    const [from, setFrom] = useState(null);
    const [to, setTo] = useState(null);
    const [products, setProducts] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);

    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [meta, setMeta] = useState(null);
    const [downloadLoader, setDownloadLoader] = useState(false);
    const [downloadError, setDownloadError] = useState(null);
    const [innerDrillRow, setInnerDrillRow] = useState(null);

    const buildInnerDrillCtx = useCallback((innerRow, extras = {}) => ({
        s3Key: innerRow?.s3Key,
        company: row?.company,
        orgId: row?.orgId,
        dbId,
        year: innerRow?.year,
        month: innerRow?.month,
        date: innerRow?.date,
        ...extras,
    }), [row?.company, row?.orgId, dbId]);

    // Reset to page 1 whenever any filter changes.
    useEffect(() => {
        setCurrentPage(1);
    }, [granularity, fromDate, toDate, from?.year, from?.month, to?.year, to?.month, products?.length]);

    const fetchList = useCallback(() => {
        if (!dbId) return;
        setLoader(true);
        const payload = buildPayload({dbId, granularity, fromDate, toDate, from, to, products, currentPage});
        dispatch(billingEmployeeCountList(payload, (res) => {
            if (res?.statusCode === 200) {
                setList(res?.payload?.rows || []);
                setMeta(res?.payload?.meta || null);
            } else {
                setList([]);
                setMeta(null);
            }
            setLoader(false);
        }));
    }, [dispatch, dbId, granularity, fromDate, toDate, from, to, products, currentPage]);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    const totalRecords = meta?.totalCount || 0;
    const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));

    const handleDownload = () => {
        setDownloadLoader(true);
        setDownloadError(null);
        const payload = buildPayload({dbId, granularity, fromDate, toDate, from, to, products, currentPage: 1});
        dispatch(downloadReport('downloadBillingEmployeeCount', payload, (res) => {
            setDownloadLoader(false);
            if (res?.statusCode !== 200) {
                setDownloadError(res?.message || res?.error || 'Download failed');
            }
        }));
    };

    const handleDailyChange = (type, date) => {
        if (type === 'fromDate') setFromDate(date || null);
        else setToDate(date || null);
    };

    const handleMonthlyChange = (type, date) => {
        const value = date ? {month: date.getMonth() + 1, year: date.getFullYear()} : null;
        if (type === 'from') setFrom(value);
        else setTo(value);
    };

    const selectedProducts = useMemo(
        () => BILLING_PRODUCT_ITEMS.filter(p => products.includes(p.value)),
        [products],
    );

    const summary = meta?.summary;

    const headerNode = (
        <div className="u_flex u_direction-column">
            <h6 className="u_one-line u_task-darkname">{row?.company || '-'}</h6>
            <span className="u_small-font u_color-gray">
                {row?.orgId || '-'}{row?.category ? ` • ${row.category}` : ''}{row?.dbName ? ` • ${row.dbName}` : ''}
            </span>
        </div>
    );

    const footerNode = (
        <div className="u_flex u_align-center u_content-between u_w-100">
            <div className="u_small-font u_color-gray">
                {totalRecords > 0
                    ? `Page ${currentPage} / ${totalPages} • ${totalRecords.toLocaleString('en-IN')} rows`
                    : ''}
                {downloadError && (
                    <span className="u_color-orange u_ml-10">{downloadError}</span>
                )}
            </div>
            <div className="u_flex u_align-center" style={{gap: '8px'}}>
                <UButton
                    btnType="button"
                    type="secondary"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage <= 1 || loader}
                >
                    Prev
                </UButton>
                <UButton
                    btnType="button"
                    type="secondary"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages || loader}
                >
                    Next
                </UButton>
                <UButton
                    btnType="button"
                    onClick={handleDownload}
                    disabled={downloadLoader || loader || totalRecords === 0}
                >
                    {downloadLoader ? 'Preparing…' : 'Download XLSX'}
                </UButton>
            </div>
        </div>
    );

    return (
        <SideModal
            open
            name={row?.company || 'Company Detail'}
            header={headerNode}
            maxWidth={1100}
            onClose={onClose}
            footer={footerNode}
            outerClick={false}
        >
            <div className="u_p-15">
                {/* Filter strip */}
                <div className="u_flex u_align-center u_flex-wrap u_mb-15" style={{gap: '8px'}}>
                    <div className="u_toggle-button">
                        {GRANULARITY_OPTIONS.map(opt => (
                            <div
                                key={opt.value}
                                className={`u_view-button u_cp ${granularity === opt.value ? 'u_active' : ''}`}
                                onClick={() => setGranularity(opt.value)}
                                style={{padding: '6px 12px'}}
                            >
                                <span
                                    className="u_small-font"
                                    style={{color: granularity === opt.value ? COLOR.u_blue : COLOR.u_icon_bg}}
                                >
                                    {opt.label}
                                </span>
                            </div>
                        ))}
                    </div>

                    {granularity === 'daily' ? (
                        <>
                            <div className="u_filter">
                                <UInput label="From Date" datepicker selectDate={fromDate}>
                                    <UDatePicker
                                        dateFormat="dd/MM/yyyy"
                                        placeholderText="From Date"
                                        selected={fromDate ? new Date(fromDate) : null}
                                        onChange={(date) => handleDailyChange('fromDate', date)}
                                        maxDate={toDate ? new Date(toDate) : new Date()}
                                        className="u_input-small"
                                        popperPlacement="bottom-center"
                                    />
                                </UInput>
                            </div>
                            <div className="u_filter">
                                <UInput label="To Date" datepicker selectDate={toDate}>
                                    <UDatePicker
                                        dateFormat="dd/MM/yyyy"
                                        placeholderText="To Date"
                                        selected={toDate ? new Date(toDate) : null}
                                        onChange={(date) => handleDailyChange('toDate', date)}
                                        minDate={fromDate ? new Date(fromDate) : null}
                                        maxDate={new Date()}
                                        className="u_input-small"
                                        popperPlacement="bottom-end"
                                    />
                                </UInput>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="u_filter">
                                <UInput label="From Month" datepicker selectDate={from}>
                                    <UDatePicker
                                        dateFormat="MM/yyyy"
                                        placeholderText="From Month"
                                        selected={from ? new Date(from.year, from.month - 1, 1) : null}
                                        onChange={(date) => handleMonthlyChange('from', date)}
                                        showMonthYearPicker
                                        maxDate={to ? new Date(to.year, to.month - 1, 1) : new Date()}
                                        className="u_month-picker u_input-small"
                                        popperPlacement="bottom-center"
                                    />
                                </UInput>
                            </div>
                            <div className="u_filter">
                                <UInput label="To Month" datepicker selectDate={to}>
                                    <UDatePicker
                                        dateFormat="MM/yyyy"
                                        placeholderText="To Month"
                                        selected={to ? new Date(to.year, to.month - 1, 1) : null}
                                        onChange={(date) => handleMonthlyChange('to', date)}
                                        showMonthYearPicker
                                        minDate={from ? new Date(from.year, from.month - 1, 1) : null}
                                        maxDate={new Date()}
                                        className="u_month-picker u_input-small"
                                        popperPlacement="bottom-end"
                                    />
                                </UInput>
                            </div>
                        </>
                    )}

                    <UFilters
                        filters={null}
                        innerFilters={
                            <FilterSelect
                                params={{
                                    options: BILLING_PRODUCT_ITEMS,
                                    value: selectedProducts,
                                    onChange: (selected) => {
                                        setProducts(selected ? selected.map(s => s.value) : []);
                                    },
                                    isClearable: true,
                                    isMulti: true,
                                    placeholder: 'Select Products',
                                }}
                                type="products"
                            />
                        }
                        offset={9999}
                        filtersLength={{products: products?.length > 0 ? products : undefined}}
                    />
                </div>

                {/* Summary tiles */}
                {summary && (
                    <div className="u_flex u_flex-wrap u_align-center u_mb-15" style={{gap: '8px'}}>
                        {granularity === 'daily' ? (
                            <>
                                <Tile label="All" value={summary?.all || 0} bg="#f3faff"/>
                                <Tile label="Active" value={summary?.active || 0} bg="#FFF8E1"/>
                                <Tile label="Inactive" value={summary?.inactive || 0} bg="#f3faff"/>
                                <Tile label="Present" value={summary?.present || 0} bg="#F1F8E9"/>
                                <Tile label="Absent" value={summary?.absent || 0} bg="#f3faff"/>
                            </>
                        ) : (
                            <>
                                <Tile label="Billable" value={summary?.billable || 0} bg="#FFF8E1"/>
                                <Tile label="Unique Active" value={summary?.uniqueActive || 0} bg="#FFF8E1"/>
                                <Tile label="Unique Present" value={summary?.uniquePresent || 0} bg="#F1F8E9"/>
                                <Tile label="Peak Active" value={summary?.peakActive || 0} bg="#FFF3E0"/>
                                {(summary?.partialRows || 0) > 0 && (
                                    <Tile label="Partial Rows" value={summary.partialRows} bg="#FFF3E0"/>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Table */}
                <UCustomScrollBar>
                    <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-bordered">
                        {loader ? (
                            <table>
                                <tbody><TSkeleton col={granularity === 'daily' ? 8 : 10}/></tbody>
                            </table>
                        ) : list.length === 0 ? (
                            <UNoDataFound
                                image="/images/no-data-found.svg"
                                message="No billing data for this filter"
                            />
                        ) : granularity === 'daily' ? (
                            <DailyTable
                                list={list}
                                onDrill={(innerRow, extras) => setInnerDrillRow(buildInnerDrillCtx(innerRow, extras))}
                            />
                        ) : (
                            <MonthlyTable
                                list={list}
                                onDrill={(innerRow, extras) => setInnerDrillRow(buildInnerDrillCtx(innerRow, extras))}
                            />
                        )}
                    </div>
                </UCustomScrollBar>
            </div>
            {innerDrillRow && (
                <DrillDownModal
                    row={innerDrillRow}
                    granularity={granularity}
                    onClose={() => setInnerDrillRow(null)}
                />
            )}
        </SideModal>
    );
};

const Tile = ({label, value, bg}) => (
    <div className="u_flex u_direction-column u_align-center u_py-10 u_px-15" style={{backgroundColor: bg}}>
        <span className="u_small-font u_color-gray">{label}</span>
        <span className="u_text-bold u_color-title">{formatNumber(value)}</span>
    </div>
);

const ClickableCount = ({value, color, onClick, disabled}) => {
    const v = formatNumber(value);
    if (disabled || !onClick) return <span className={color || ''}>{v}</span>;
    return (
        <span
            className={`${color || ''} u_color-blue u_cp u_text-bold`.trim()}
            onClick={onClick}
        >
            {v}
        </span>
    );
};

const ProductMicroBadges = ({byProduct, granularity, onPick}) => {
    const activeKey = granularity === 'monthly' ? 'uniqueActive' : 'active';
    const entries = Object.entries(byProduct || {})
        .map(([k, v]) => ({k, count: v?.[activeKey] || 0}))
        .filter(p => p.count > 0)
        .sort((a, b) => b.count - a.count);
    if (entries.length === 0) return <span className="u_color-gray u_small-font">-</span>;
    return (
        <div className="u_flex u_flex-wrap" style={{gap: '4px'}}>
            {entries.map(p => (
                <span
                    key={p.k}
                    className="u_small-font u_color-blue u_cp u_px-5 u_radius-3"
                    style={{backgroundColor: '#f3faff'}}
                    onClick={() => onPick && onPick(p.k)}
                >
                    {PRODUCT_LABEL_MAP[p.k] || p.k} {formatNumber(p.count)}
                </span>
            ))}
        </div>
    );
};

const DailyTable = ({list, onDrill}) => (
    <table>
        <thead className="u_table-resource-header">
        <tr>
            <th className="u_text-left">Date (IST)</th>
            <th className="u_text-center">All</th>
            <th className="u_text-center">Active</th>
            <th className="u_text-center">Inactive</th>
            <th className="u_text-center">Present</th>
            <th className="u_text-center">Absent</th>
            <th className="u_text-left">By Product (Active)</th>
            <th className="u_text-center">More</th>
        </tr>
        </thead>
        <tbody>
        {list.map((innerRow, idx) => {
            const drillEnabled = !!innerRow?.s3Key;
            const fire = (extras = {}) => {
                if (!drillEnabled) return;
                onDrill && onDrill(innerRow, extras);
            };
            return (
                <tr key={`${innerRow?.date}-${idx}`}>
                    <td>
                        <div className="u_flex u_direction-column">
                            <span className="u_text-bold u_color-title">{formatISTDate(innerRow?.date)}</span>
                        </div>
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.all}
                            onClick={() => fire({status: 'all'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.active}
                            onClick={() => fire({status: 'active'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.inactive}
                            onClick={() => fire({status: 'inactive'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.present}
                            color="u_color-green"
                            onClick={() => fire({status: 'present'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.absent}
                            color="u_color-orange"
                            onClick={() => fire({status: 'absent'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td>
                        <ProductMicroBadges
                            byProduct={innerRow?.byProduct}
                            granularity="daily"
                            onPick={(product) => fire({status: 'active', product})}
                        />
                    </td>
                    <td className="u_text-center">
                        <CountBreakdownPopover
                            row={innerRow}
                            granularity="daily"
                            onDrill={fire}
                        />
                    </td>
                </tr>
            );
        })}
        </tbody>
    </table>
);

const MonthlyTable = ({list, onDrill}) => (
    <table>
        <thead className="u_table-resource-header">
        <tr>
            <th className="u_text-left">Month</th>
            <th className="u_text-center">Billable</th>
            <th className="u_text-center">Unique Active</th>
            <th className="u_text-center">Unique Inactive</th>
            <th className="u_text-center">Unique Present</th>
            <th className="u_text-center">Unique Absent</th>
            <th className="u_text-center">Avg / Peak Active</th>
            <th className="u_text-center">Days</th>
            <th className="u_text-left">By Product (Unique Active)</th>
            <th className="u_text-center">More</th>
        </tr>
        </thead>
        <tbody>
        {list.map((innerRow, idx) => {
            const drillEnabled = !!innerRow?.s3Key;
            const fire = (extras = {}) => {
                if (!drillEnabled) return;
                onDrill && onDrill(innerRow, extras);
            };
            const monthLabel = `${String(innerRow?.month || '').padStart(2, '0')}/${innerRow?.year || '-'}`;
            const monthLong = (innerRow?.year && innerRow?.month)
                ? moment(`${innerRow.year}-${String(innerRow.month).padStart(2, '0')}-01`).format('MMM YYYY')
                : '';
            return (
                <tr key={`${innerRow?.year}-${innerRow?.month}-${idx}`}>
                    <td>
                        <div className="u_flex u_direction-column">
                            <span className="u_text-bold u_color-title">{monthLong || monthLabel}</span>
                            <span className="u_small-font u_color-gray">{monthLabel}</span>
                        </div>
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.billable}
                            color="u_color-orange"
                            onClick={() => fire({status: 'active'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.uniqueActive}
                            onClick={() => fire({status: 'active'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.uniqueInactive}
                            onClick={() => fire({status: 'inactive'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.uniquePresent}
                            color="u_color-green"
                            onClick={() => fire({status: 'present'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center">
                        <ClickableCount
                            value={innerRow?.total?.uniqueAbsent}
                            onClick={() => fire({status: 'absent'})}
                            disabled={!drillEnabled}
                        />
                    </td>
                    <td className="u_text-center u_small-font">
                        {formatDecimal(innerRow?.total?.avgActive, 1)} / {formatNumber(innerRow?.total?.peakActive)}
                    </td>
                    <td className="u_text-center">
                        <span>{formatNumber(innerRow?.daysCounted ?? 0)}</span>
                        {innerRow?.isPartial && <PartialDataBadge failures={innerRow?.s3FetchFailures} cronGapDates={innerRow?.cronGapDates}/>}
                    </td>
                    <td>
                        <ProductMicroBadges
                            byProduct={innerRow?.byProduct}
                            granularity="monthly"
                            onPick={(product) => fire({status: 'active', product})}
                        />
                    </td>
                    <td className="u_text-center">
                        <CountBreakdownPopover
                            row={innerRow}
                            granularity="monthly"
                            onDrill={fire}
                        />
                    </td>
                </tr>
            );
        })}
        </tbody>
    </table>
);

export default CompanyDetailModal;
