import React from 'react';
import moment from 'moment';
import Select, {components as ReactSelectComponents} from 'react-select';
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from 'ubs-framework/v2/UTags';
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UFilters from "ubs-framework/v2/common/UFilters/UFilters/UFilters";
import {COLOR} from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import CompanySelect from "../../../../common/components/company-select";
import {GRANULARITY_OPTIONS, GROUP_BY_OPTIONS_DEFAULT, GROUP_BY_OPTIONS_COMPANY_SELECTED} from "../utils/constants";

// Keep in sync with services/admin/reports/validation.js status enum.
const STATUS_OPTIONS = [
    {value: 'active', label: 'Active'},
    {value: 'inactive', label: 'Inactive'},
    {value: 'present', label: 'Present'},
    {value: 'absent', label: 'Absent'},
];

// Per-mode narrowing — keep in sync with billingEmployeeCount.js SORT_FIELD_MAP_*.
const DAILY_SORT_OPTIONS = [
    {value: '', label: 'Date (newest first)'},
    {value: 'date', label: 'Date'},
    {value: 'company', label: 'Company'},
    {value: 'active', label: 'Active count'},
    {value: 'inactive', label: 'Inactive count'},
    {value: 'present', label: 'Present count'},
    {value: 'absent', label: 'Absent count'},
];
// Pivot = one row per company; only alpha + latest-day metrics make sense here.
const PIVOT_SORT_OPTIONS = [
    {value: '', label: 'Latest Active (high to low)'},
    {value: 'latestActive', label: 'Latest Active'},
    {value: 'latestTotal', label: 'Latest Total'},
    {value: 'company', label: 'Company'},
];
const MONTHLY_SORT_OPTIONS = [
    {value: '', label: 'Month (newest first)'},
    {value: 'month', label: 'Month'},
    {value: 'company', label: 'Company'},
    {value: 'billable', label: 'Billable'},
    {value: 'uniqueActive', label: 'Unique Active'},
    {value: 'uniqueInactive', label: 'Unique Inactive'},
    {value: 'uniquePresent', label: 'Unique Present'},
    {value: 'uniqueAbsent', label: 'Unique Absent'},
];

const PIVOT_MAX_DAYS = 31;
const SHOW_HEADER_SUMMARY = false;

// Tri-state `hasS3`: '' → null, 'has' → true, 'missing' → false.
const S3_DRILL_OPTIONS = [
    {value: '', label: 'Any drill availability'},
    {value: 'has', label: 'Drillable only'},
    {value: 'missing', label: 'Missing s3 only'},
];

const PARTIAL_OPTIONS = [
    {value: '', label: 'All rows'},
    {value: 'only', label: 'Only partial-data rows'},
];
// Use UTC midnight (not local) so the pivot day-cap matches BE's IST-anchored math
// regardless of admin browser timezone.
const calendarDaysBetween = (from, to) => {
    if (!from || !to) return 0;
    const f = new Date(from); f.setUTCHours(0, 0, 0, 0);
    const t = new Date(to); t.setUTCHours(0, 0, 0, 0);
    return Math.floor((t.getTime() - f.getTime()) / (24 * 60 * 60 * 1000)) + 1;
};

const formatNumber = (n) => (typeof n === 'number' ? n.toLocaleString('en-IN') : (n ?? 0));

// Group By Product → "9 Products" / Legal Entity → "5 Legal Entities" / default → companies.
const buildRowCountLabel = (count, groupBy) => {
    const n = formatNumber(count || 0);
    if (groupBy === 'product') return `${n} ${count === 1 ? 'Product' : 'Products'}`;
    if (groupBy === 'legalEntity') return `${n} ${count === 1 ? 'Legal Entity' : 'Legal Entities'}`;
    return `${n} ${count === 1 ? 'Company' : 'Companies'}`;
};

const buildHeadline = ({granularity, summary, totalRecords, isCompanySelected, selectedCompany, isPivot, groupBy}) => {
    const s = summary || {};
    const companyCount = totalRecords || 0;
    const rowCountLabel = buildRowCountLabel(companyCount, groupBy);

    // Company-selected + Group By Company → company name; otherwise the rowCountLabel.
    if (isCompanySelected && groupBy === 'company') {
        if (granularity === 'daily') {
            return {
                primaryNumber: selectedCompany?.company || 'Selected Company',
                primaryLabel: '',
                kpiChips: [
                    {label: 'Total', value: s.all || 0, colorClass: 'u_color-title'},
                    {label: 'Active', value: s.active || 0, colorClass: 'u_color-green'},
                    {label: 'Present', value: s.present || 0, colorClass: 'u_color-green'},
                ],
            };
        }
        return {
            primaryNumber: selectedCompany?.company || 'Selected Company',
            primaryLabel: '',
            // Billable / Inactive / Present — three distinct signals (no Billable/Active duplicate).
            kpiChips: [
                {label: 'Billable', value: s.billable || 0, colorClass: 'u_color-green'},
                {label: 'Inactive', value: s.uniqueInactive || 0, colorClass: 'u_color-gray'},
                {label: 'Present', value: s.uniquePresent || 0, colorClass: 'u_color-title'},
            ],
        };
    }

    if (granularity === 'monthly' && groupBy === 'company') {
        return {
            primaryNumber: rowCountLabel,
            primaryLabel: '',
            kpiChips: [
                {label: 'Billable', value: s.billable || 0, colorClass: 'u_color-green'},
                {label: 'Inactive', value: s.uniqueInactive || 0, colorClass: 'u_color-gray'},
                {label: 'Present', value: s.uniquePresent || 0, colorClass: 'u_color-title'},
            ],
        };
    }

    if (isPivot) {
        // Pivot summary: latestTotal / latestActive / latestPresent across all groupings.
        return {
            primaryNumber: rowCountLabel,
            primaryLabel: '',
            kpiChips: [
                {label: 'Total', value: s.latestTotal || 0, colorClass: 'u_color-title'},
                {label: 'Active', value: s.latestActive || 0, colorClass: 'u_color-green'},
                {label: 'Present', value: s.latestPresent || 0, colorClass: 'u_color-green'},
            ],
        };
    }

    // Monthly chips = sum across tenants (HRMS+PMS user counted ONCE, not thrice).
    if (granularity === 'monthly') {
        return {
            primaryNumber: rowCountLabel,
            primaryLabel: '',
            kpiChips: [
                {label: 'Billable', value: s.billable || 0, colorClass: 'u_color-green'},
                {label: 'Inactive', value: s.uniqueInactive || 0, colorClass: 'u_color-gray'},
                {label: 'Present', value: s.uniquePresent || 0, colorClass: 'u_color-title'},
            ],
        };
    }
    return {
        primaryNumber: rowCountLabel,
        primaryLabel: '',
        kpiChips: [
            {label: 'Total', value: s.all || 0, colorClass: 'u_color-title'},
            {label: 'Active', value: s.active || 0, colorClass: 'u_color-green'},
            {label: 'Present', value: s.present || 0, colorClass: 'u_color-green'},
        ],
    };
};

const Filters = ({
    totalRecords,
    granularity,
    groupBy,
    subCompanyId,
    legalEntityList,
    legalEntityLoading,
    status,
    fromDate,
    toDate,
    from,
    to,
    sortBy,
    order,
    isPartial,
    hasS3,
    pivotActive,
    isPivot: isPivotProp,
    summary,
    selectedCompany,
    partialRows,
    onGranularityChange,
    onDateChange,
    onMonthChange,
    onFilterChange,
    onResetFilters,
    onClearCompany,
    onChangeCompany,
    onDownload,
    downloadLoader,
    downloadError,
}) => {
    const isMonthly = granularity === 'monthly';
    // isPivot = server-confirmed (meta.pivot); group-by-product/legalEntity also pivots on daily.
    const isPivot = !!pivotActive;
    const isPivotConfirmed = !!isPivotProp;
    const isCompanySelected = !!selectedCompany;
    const sortOptions = isMonthly
        ? MONTHLY_SORT_OPTIONS
        : (isPivot ? PIVOT_SORT_OPTIONS : DAILY_SORT_OPTIONS);

    const selectedGranularity = GRANULARITY_OPTIONS.find(opt => opt.value === granularity) || GRANULARITY_OPTIONS[0];
    const selectedStatus = Array.isArray(status)
        ? STATUS_OPTIONS.filter(opt => status.includes(opt.value))
        : [];
    const selectedSort = sortOptions.find(opt => opt.value === (sortBy || '')) || sortOptions[0];

    // Legal Entity option is tenant-scoped — only shown when a company is selected.
    const groupByOptions = isCompanySelected ? GROUP_BY_OPTIONS_COMPANY_SELECTED : GROUP_BY_OPTIONS_DEFAULT;
    const selectedGroupBy = groupByOptions.find(opt => opt.value === (groupBy || 'company')) || groupByOptions[0];

    const legalEntityOptions = [
        {value: '', label: 'All legal entities'},
        ...((legalEntityList || []).map(le => ({value: (le?._id || '').toString(), label: le?.name || ''}))).filter(o => o.value && o.label),
    ];
    const selectedLegalEntity = legalEntityOptions.find(opt => opt.value === (subCompanyId || '')) || legalEntityOptions[0];

    const s3DrillValue = hasS3 === true ? 'has' : (hasS3 === false ? 'missing' : '');
    const selectedS3Drill = S3_DRILL_OPTIONS.find(o => o.value === s3DrillValue) || S3_DRILL_OPTIONS[0];

    const partialValue = isPartial === true ? 'only' : '';
    const selectedPartial = PARTIAL_OPTIONS.find(o => o.value === partialValue) || PARTIAL_OPTIONS[0];

    const handleDailyChange = (type, date) => {
        if (!isPivot) {
            onDateChange(type, date || null);
            return;
        }
        if (!date) {
            onDateChange(type, null);
            return;
        }
        if (type === 'fromDate' && toDate) {
            const span = calendarDaysBetween(date, toDate);
            if (span > PIVOT_MAX_DAYS) {
                const newTo = moment(date).add(PIVOT_MAX_DAYS - 1, 'days').toDate();
                onDateChange('fromDate', date);
                onDateChange('toDate', newTo);
                return;
            }
        }
        if (type === 'toDate' && fromDate) {
            const span = calendarDaysBetween(fromDate, date);
            if (span > PIVOT_MAX_DAYS) {
                const newFrom = moment(date).subtract(PIVOT_MAX_DAYS - 1, 'days').toDate();
                onDateChange('toDate', date);
                onDateChange('fromDate', newFrom);
                return;
            }
        }
        onDateChange(type, date);
    };

    const handleMonthlyChange = (type, date) => {
        if (!date) {
            onMonthChange(type, null);
            return;
        }
        onMonthChange(type, {month: date.getMonth() + 1, year: date.getFullYear()});
    };


    const headline = buildHeadline({
        granularity,
        summary,
        totalRecords,
        isCompanySelected,
        selectedCompany,
        isPivot: isPivotConfirmed,
        groupBy: groupBy || 'company',
    });

    // CompanySelect option shape — mirrors getSearchedOrganization output.
    const companyOption = isCompanySelected && selectedCompany?.dbId
        ? {
            label: selectedCompany?.company || selectedCompany?.orgId || 'Selected Company',
            orgId: selectedCompany?.orgId || '',
            value: selectedCompany.dbId,
        }
        : '';

    const showPartialPill = SHOW_HEADER_SUMMARY && isMonthly && (partialRows || 0) > 0;

    return (
        <div className="u_layout-header">
            <div className="u_flex u_align-center u_content-between u_w-100 u_px-20 u_py-10">
                <div className="u_header-filters-title">
                    <div className="u_flex u_align-center u_flex-wrap">
                        <h5 className="u_mr-10">
                            {headline.primaryNumber}{headline.primaryLabel ? <> <span>{headline.primaryLabel}</span></> : null}
                        </h5>
                        {SHOW_HEADER_SUMMARY && headline.kpiChips && headline.kpiChips.length > 0 && (
                            <span className="u_ml-5 u_flex u_align-center" style={{gap: '8px'}}>
                                {headline.kpiChips.map((chip, idx) => (
                                    <React.Fragment key={idx}>
                                        {idx > 0 && <span className="u_color-gray u_font-14">·</span>}
                                        <span className={`u_font-14 u_fw-600 ${chip.colorClass}`.trim()}>
                                            {chip.label}: {formatNumber(chip.value)}
                                        </span>
                                    </React.Fragment>
                                ))}
                            </span>
                        )}
                        <span className="u_ml-5">
                            <UPopup
                                params={{className: 'u_tooltip u_tooltip-full'}}
                                desc={
                                    <span>
                                        <b>Daily statuses</b><br/>
                                        Active — users with platform access. Inactive — removed / never-onboarded.
                                        Present — active users who clocked in. Absent — active without clock-in.
                                        <br/><br/>
                                        <b>Monthly billing model</b><br/>
                                        <b>Billable (Unique Active)</b> - distinct users active on ANY day this month.
                                        <br/><br/>
                                        Daily snapshot runs ~5 AM IST for the previous IST day.
                                        Partial flag = some daily data missing.
                                    </span>
                                }
                            >
                                <span className="u_rollover u_cp u_flex u_ml-5">
                                    <Icon.InfoTooltip size={16} fill={COLOR.u_icon_bg}/>
                                </span>
                            </UPopup>
                        </span>
                        {showPartialPill && (
                            <span className="u_ml-10">
                                <UPopup
                                    params={{className: 'u_tooltip'}}
                                    desc={
                                        <span>
                                            {partialRows} row(s) have incomplete data.<br/>
                                            Click to {isPartial === true ? 'clear filter' : 'show only partial rows'}.
                                        </span>
                                    }
                                >
                                    <span
                                        className="u_cp"
                                        onClick={() => onFilterChange(isPartial === true ? null : true, 'isPartial')}
                                    >
                                        <UTags title={`Partial: ${partialRows}`} color={COLOR.u_orange}/>
                                    </span>
                                </UPopup>
                            </span>
                        )}
                    </div>
                </div>

                <div className="u_flex u_align-center u_filter-modal">
                    <div className="u_form-group u_flex u_align-center">
                        <div className={`u_filter u_filter-select u_w-200 ${isCompanySelected ? 'active' : ''}`}>
                            <CompanySelect
                                change={(option) => {
                                    if (!option) {
                                        onClearCompany();
                                        return;
                                    }
                                    onChangeCompany(option);
                                }}
                                company={companyOption}
                                params={{
                                    placeholder: 'All companies',
                                    isClearable: true,
                                    menuPlacement: 'auto',
                                    menuPosition: 'fixed',
                                }}
                            />
                        </div>
                        {SHOW_HEADER_SUMMARY && <span className="u_small-font u_color-gray u_mr-5">View:</span>}
                        <div className="u_filter">
                            <FilterSelect
                                params={{
                                    options: GRANULARITY_OPTIONS,
                                    value: selectedGranularity,
                                    onChange: (e) => onGranularityChange(e?.value || 'daily'),
                                    isClearable: false,
                                    placeholder: 'Granularity',
                                }}
                                type=""
                            />
                        </div>

                        {!isMonthly ? (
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
                                <React.Fragment>
                                    <FilterSelect
                                        params={{
                                            options: groupByOptions,
                                            value: selectedGroupBy,
                                            onChange: (e) => onFilterChange(e?.value || 'company', 'groupBy'),
                                            isClearable: false,
                                            placeholder: 'Group By',
                                        }}
                                        type="groupBy"
                                    />

                                    {isCompanySelected && groupBy !== 'legalEntity' && (legalEntityLoading || (legalEntityList || []).length > 0) && (
                                        <FilterSelect
                                            params={{
                                                options: legalEntityOptions,
                                                value: selectedLegalEntity,
                                                onChange: (e) => onFilterChange(e?.value || '', 'subCompanyId'),
                                                isClearable: false,
                                                placeholder: legalEntityLoading ? 'Loading legal entities...' : 'Filter by legal entity',
                                                isDisabled: legalEntityLoading,
                                            }}
                                            type="legalEntity"
                                        />
                                    )}

                                    {/* Raw react-select — FilterSelect's SingleValue override breaks multi-select chip rendering. */}
                                    <div className={`u_filter u_filter-select ${selectedStatus?.length > 0 ? 'active' : ''}`}>
                                        <Select
                                            classNamePrefix="u_select"
                                            options={STATUS_OPTIONS}
                                            value={selectedStatus}
                                            onChange={(selected) => {
                                                const values = selected ? selected.map(s => s.value) : [];
                                                onFilterChange(values, 'status');
                                            }}
                                            isMulti
                                            isClearable
                                            placeholder="Select Status"
                                            menuPlacement="auto"
                                            menuPosition="fixed"
                                            components={{
                                                MultiValue: (props) => (
                                                    <ReactSelectComponents.MultiValue {...props}>
                                                        <p className="u_tile-name u_one-line">{props.data.label}</p>
                                                    </ReactSelectComponents.MultiValue>
                                                ),
                                            }}
                                        />
                                    </div>

                                    <FilterSelect
                                        params={{
                                            options: sortOptions,
                                            value: selectedSort,
                                            onChange: (e) => onFilterChange(e?.value ?? '', 'sortBy'),
                                            isClearable: false,
                                            placeholder: 'Sort by',
                                        }}
                                        type="sortBy"
                                    />

                                    {isMonthly && (
                                        <FilterSelect
                                            params={{
                                                options: PARTIAL_OPTIONS,
                                                value: selectedPartial,
                                                onChange: (e) => onFilterChange(e?.value === 'only', 'isPartial'),
                                                isClearable: false,
                                                placeholder: 'All rows',
                                            }}
                                            type="partial"
                                        />
                                    )}

                                    <FilterSelect
                                        params={{
                                            options: S3_DRILL_OPTIONS,
                                            value: selectedS3Drill,
                                            onChange: (e) => {
                                                const v = e?.value;
                                                if (v === 'has') onFilterChange(true, 'hasS3');
                                                else if (v === 'missing') onFilterChange(false, 'hasS3');
                                                else onFilterChange(null, 'hasS3');
                                            },
                                            isClearable: false,
                                            placeholder: 'Any drill availability',
                                        }}
                                        type="s3Drill"
                                    />

                                    <div className="u_flex u_content-center u_py-10 u_bt-light u_mt-10">
                                        <div
                                            className="u_flex u_align-center u_cp"
                                            style={{gap: '6px'}}
                                            onClick={onResetFilters}
                                        >
                                            <Icon.Reload size={14} fill={COLOR.u_icon_bg}/>
                                            <span className="u_small-font u_color-gray">Reset all filters</span>
                                        </div>
                                    </div>
                                </React.Fragment>
                            }
                            offset={9999}
                            filtersLength={{
                                // Pass labels/booleans (not ObjectIds) — UFilters counts truthy keys for the badge.
                                groupBy: (groupBy && groupBy !== 'company') ? selectedGroupBy?.label : undefined,
                                sortBy: sortBy || undefined,
                                status: status?.length > 0 ? status : undefined,
                                subCompanyId: (subCompanyId && groupBy !== 'legalEntity') ? selectedLegalEntity?.label : undefined,
                                isPartial: (isMonthly && isPartial === true) ? true : undefined,
                                hasS3: (hasS3 === true || hasS3 === false) ? hasS3 : undefined,
                            }}
                        />

                        {onDownload && (
                            <UPopup params={{className: "u_tooltip"}} desc={<span>Download As XLS</span>}>
                                <div
                                    className={`u_icon-rollover u_filters-icon u_cp u_ml-10 ${(downloadLoader || (totalRecords || 0) === 0) ? 'u_disabled' : ''}`.trim()}
                                    onClick={() => {
                                        if (downloadLoader || (totalRecords || 0) === 0) return;
                                        onDownload();
                                    }}
                                >
                                    {downloadLoader
                                        ? <Icon.Preloader className="u_spin" fill={COLOR.u_icon_bg} size={18}/>
                                        : <Icon.Download fill={COLOR.u_icon_bg} size={18}/>}
                                </div>
                            </UPopup>
                        )}
                    </div>
                </div>
            </div>
            {downloadError && (
                <div className="u_flex u_align-center u_w-100 u_px-20 u_pb-5">
                    <span className="u_color-orange u_small-font">{downloadError}</span>
                </div>
            )}
        </div>
    );
};

export default Filters;
