import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import {billingEmployeeCountList, billingEmployeeCountListLegalEntities, downloadReport} from "../../../store/action/reports";
import {PAGINATION} from "../../../common/constant";
import Pagination from "ubs-framework/v2/common/UPagination";
import Filters from "./components/filters";
import List from "./components/list";
import DrillDownModal from "./components/drill-down-modal";

const FILTER_TYPE = "BILLING_EMPLOYEE_COUNT_FILTER";

// Keep in sync with the reducer's initialState.
const PIVOT_MAX_DAYS = 31;
const buildDefaultFilter = () => ({
    granularity: "monthly",
    search: "",
    groupBy: "company",
    products: [],
    subCompanyId: "",
    status: [],
    fromDate: new Date(moment().subtract(7, 'days').startOf('day').format('YYYY-MM-DD')),
    toDate: new Date(moment().subtract(1, 'day').startOf('day').format('YYYY-MM-DD')),
    from: {month: moment().month() + 1, year: moment().year()},
    to: {month: moment().month() + 1, year: moment().year()},
    sortBy: "",
    order: "desc",
    dbId: "",
    isPartial: false,
    hasS3: null,
    currentPage: PAGINATION.CURRENT_PAGE,
    limit: PAGINATION.LIMIT,
});

const BillingEmployeeCountReport = () => {
    const _BECF = useSelector(e => e.auth.billingEmployeeCountFilter);
    const dispatch = useDispatch();

    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [meta, setMeta] = useState(null);
    const [drillRow, setDrillRow] = useState(null);
    const [downloadLoader, setDownloadLoader] = useState(false);
    const [downloadError, setDownloadError] = useState(null);
    const [legalEntityList, setLegalEntityList] = useState([]);
    const [legalEntityLoading, setLegalEntityLoading] = useState(false);
    // Cached so header chip can render while the dbId-scoped fetch is in flight.
    const [selectedCompanySnap, setSelectedCompanySnap] = useState(null);

    const onGranularityChange = (granularity) => {
        if (granularity === _BECF?.granularity) return;
        dispatch({type: FILTER_TYPE, payload: {granularity, currentPage: 1}});
    };

    const onDateChange = (type, value) => {
        dispatch({type: FILTER_TYPE, payload: {[type]: value, currentPage: 1}});
    };

    const onMonthChange = (type, value) => {
        dispatch({type: FILTER_TYPE, payload: {[type]: value, currentPage: 1}});
    };

    const onFilterChange = (value, name) => {
        const patch = {[name]: value, currentPage: 1};
        // Group By Legal Entity hides the standalone filter — clear residual subCompanyId.
        if (name === 'groupBy' && value === 'legalEntity') {
            patch.subCompanyId = '';
        }
        dispatch({type: FILTER_TYPE, payload: patch});
    };

    const onChangePagination = (data) => {
        dispatch({type: FILTER_TYPE, payload: {limit: data?.limit, currentPage: data?.currentPage}});
    };

    // Set dbId filter to switch into single-company mode (no modal).
    const onCompanyClick = useCallback((row) => {
        if (!row?.dbId) return;
        setSelectedCompanySnap({
            dbId: row.dbId,
            company: row.company || '',
            orgId: row.orgId || '',
            category: row.category || null,
            dbName: row.dbName || '',
        });
        // Sub-company IDs are tenant-scoped — clear on tenant change.
        dispatch({type: FILTER_TYPE, payload: {dbId: row.dbId, subCompanyId: "", currentPage: 1}});
    }, [dispatch]);

    const onClearCompany = useCallback(() => {
        setSelectedCompanySnap(null);
        // legalEntity grouping has no meaning without a tenant — fall back to 'company'.
        const patch = {dbId: "", subCompanyId: "", currentPage: 1};
        if (_BECF?.groupBy === 'legalEntity') patch.groupBy = 'company';
        dispatch({type: FILTER_TYPE, payload: patch});
    }, [dispatch, _BECF?.groupBy]);

    // CompanySelect picker callback — option: { label, orgId, value }.
    const onChangeCompany = useCallback((option) => {
        if (!option || !option.value) return;
        if (_BECF?.dbId === option.value) return;
        setSelectedCompanySnap({
            dbId: option.value,
            company: option.label || '',
            orgId: option.orgId || '',
            category: null,
            dbName: '',
        });
        dispatch({type: FILTER_TYPE, payload: {dbId: option.value, subCompanyId: "", currentPage: 1}});
    }, [dispatch, _BECF?.dbId]);

    const onResetFilters = useCallback(() => {
        setSelectedCompanySnap(null);
        // Replace (not merge) so toggles like isPartial/hasS3 reset to defaults.
        dispatch({type: FILTER_TYPE, payload: buildDefaultFilter()});
    }, [dispatch]);

    const buildPayload = useCallback(() => {
        const payload = {
            granularity: _BECF?.granularity || 'daily',
            limit: _BECF?.limit || 20,
            currentPage: _BECF?.currentPage || 1,
            order: _BECF?.order || 'desc',
        };

        if (_BECF?.search) payload.search = _BECF.search;
        // Defensive fallback — backend Joi rejects legalEntity grouping without dbId.
        let effectiveGroupBy = _BECF?.groupBy || 'company';
        if (effectiveGroupBy === 'legalEntity' && !_BECF?.dbId) {
            effectiveGroupBy = 'company';
        }
        payload.groupBy = effectiveGroupBy;
        if (Array.isArray(_BECF?.status) && _BECF.status.length > 0) payload.status = _BECF.status;
        if (_BECF?.sortBy) payload.sortBy = _BECF.sortBy;
        if (_BECF?.dbId) payload.dbId = _BECF.dbId;
        // Drop subCompanyId when groupBy=legalEntity (each row IS already an entity).
        if (_BECF?.dbId && _BECF?.subCompanyId && effectiveGroupBy !== 'legalEntity') {
            payload.subCompanyId = _BECF.subCompanyId;
        }
        // Only forward when explicitly true — false would filter OUT non-partial rows.
        if (_BECF?.granularity === 'monthly' && _BECF?.isPartial === true) payload.isPartial = true;
        // hasS3 tri-state: null = unset, true = drillable, false = missing-s3 only.
        if (_BECF?.hasS3 === true) payload.hasS3 = true;
        else if (_BECF?.hasS3 === false) payload.hasS3 = false;

        if (payload.granularity === 'daily') {
            if (_BECF?.fromDate) payload.fromDate = moment(_BECF.fromDate).format('YYYY-MM-DD');
            if (_BECF?.toDate) payload.toDate = moment(_BECF.toDate).format('YYYY-MM-DD');
            // Pivot = date-column matrix. Single-tenant + groupBy='company' stays flat.
            const wantPivot = _BECF?.fromDate && _BECF?.toDate && (
                (effectiveGroupBy === 'company' && !_BECF?.dbId)
                || effectiveGroupBy === 'product'
                || effectiveGroupBy === 'legalEntity'
            );
            if (wantPivot) {
                payload.pivot = true;
            }
        } else {
            if (_BECF?.from?.year && _BECF?.from?.month) payload.from = _BECF.from;
            if (_BECF?.to?.year && _BECF?.to?.month) payload.to = _BECF.to;
        }

        return payload;
    }, [_BECF]);

    const handleDownload = useCallback(() => {
        setDownloadLoader(true);
        setDownloadError(null);
        // Backend caps at 50k rows; returns 412 if exceeded.
        const payload = buildPayload();
        delete payload.currentPage;
        delete payload.limit;
        // Download is flat-only; XLSX shape adapts to groupBy server-side.
        delete payload.pivot;
        dispatch(downloadReport('downloadBillingEmployeeCount', payload, (res) => {
            setDownloadLoader(false);
            if (res?.statusCode !== 200) {
                setDownloadError(res?.message || res?.error || 'Download failed');
            }
        }));
    }, [dispatch, buildPayload]);

    const handleProductDownload = useCallback((row, done) => {
        dispatch(downloadReport('downloadBillingEmployeeCountProducts', {dbId: row?.dbId, year: row?.year, month: row?.month}, done));
    }, [dispatch]);

    const getList = useCallback(() => {
        setLoader(true);
        dispatch(billingEmployeeCountList(buildPayload(), (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.payload?.rows || []);
                setMeta(res?.payload?.meta || null);
                setTotalRecords(res?.payload?.meta?.totalCount || 0);
            } else {
                setLoader(false);
                setList([]);
                setMeta(null);
                setTotalRecords(0);
            }
        }));
    }, [dispatch, buildPayload]);

    useEffect(() => {
        getList();
    }, [
        _BECF?.granularity,
        _BECF?.currentPage,
        _BECF?.limit,
        _BECF?.sortBy,
        _BECF?.order,
        _BECF?.dbId,
        _BECF?.subCompanyId,
        _BECF?.groupBy,
        _BECF?.isPartial,
        _BECF?.hasS3,
        JSON.stringify(_BECF?.status),
        _BECF?.fromDate ? new Date(_BECF.fromDate).toISOString() : '',
        _BECF?.toDate ? new Date(_BECF.toDate).toISOString() : '',
        JSON.stringify(_BECF?.from),
        JSON.stringify(_BECF?.to),
    ]);

    // Lazy-load sub-companies on tenant change; failures yield empty list (graceful).
    useEffect(() => {
        if (!_BECF?.dbId) {
            setLegalEntityList([]);
            return;
        }
        const targetDbId = _BECF.dbId;
        setLegalEntityLoading(true);
        dispatch(billingEmployeeCountListLegalEntities(targetDbId, (res) => {
            setLegalEntityLoading(false);
                // Bail if user switched tenants mid-fetch — stale results would be wrong.
            if (_BECF?.dbId !== targetDbId) return;
            if (res?.statusCode === 200) {
                setLegalEntityList(res?.payload?.list || []);
            } else {
                setLegalEntityList([]);
            }
        }));
    }, [dispatch, _BECF?.dbId]);

    // Hydrate the company snapshot from the first row when dbId is set without one cached.
    const headerSelectedCompany = useMemo(() => {
        if (!_BECF?.dbId) return null;
        if (selectedCompanySnap && selectedCompanySnap.dbId === _BECF.dbId) return selectedCompanySnap;
        const fromRow = list.find(r => r?.dbId?.toString() === _BECF.dbId.toString());
        if (fromRow) {
            return {
                dbId: _BECF.dbId,
                company: fromRow.company || '',
                orgId: fromRow.orgId || '',
                category: fromRow.category || null,
                dbName: fromRow.dbName || '',
            };
        }
        return {dbId: _BECF.dbId, company: '', orgId: '', category: null, dbName: ''};
    }, [_BECF?.dbId, selectedCompanySnap, list]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Filters
                    totalRecords={totalRecords}
                    granularity={_BECF?.granularity}
                    groupBy={_BECF?.groupBy || 'company'}
                    subCompanyId={_BECF?.subCompanyId || ''}
                    legalEntityList={legalEntityList}
                    legalEntityLoading={legalEntityLoading}
                    status={_BECF?.status}
                    fromDate={_BECF?.fromDate}
                    toDate={_BECF?.toDate}
                    from={_BECF?.from}
                    to={_BECF?.to}
                    sortBy={_BECF?.sortBy}
                    order={_BECF?.order}
                    isPartial={_BECF?.isPartial}
                    hasS3={_BECF?.hasS3}
                    pivotActive={!!meta?.pivot}
                    isPivot={!!meta?.pivot}
                    summary={meta?.summary}
                    selectedCompany={headerSelectedCompany}
                    partialRows={meta?.summary?.partialRows || 0}
                    onGranularityChange={onGranularityChange}
                    onDateChange={onDateChange}
                    onMonthChange={onMonthChange}
                    onFilterChange={onFilterChange}
                    onResetFilters={onResetFilters}
                    onClearCompany={onClearCompany}
                    onChangeCompany={onChangeCompany}
                    onDownload={handleDownload}
                    downloadLoader={downloadLoader}
                    downloadError={downloadError}
                />

                <List
                    list={list}
                    loader={loader}
                    granularity={_BECF?.granularity}
                    isCompanySelected={Boolean(_BECF?.dbId)}
                    groupBy={meta?.groupBy || _BECF?.groupBy || 'company'}
                    pivot={!!meta?.pivot}
                    dateList={meta?.dateList || []}
                    onDrill={setDrillRow}
                    onCompanyClick={onCompanyClick}
                    onProductDownload={_BECF?.granularity === 'monthly' && _BECF?.dbId ? handleProductDownload : null}
                />

                <Pagination
                    onChange={onChangePagination}
                    pageCount={totalRecords}
                    currentPage={_BECF?.currentPage || 1}
                    limit={_BECF?.limit || 20}
                />
            </div>

            {drillRow && (
                <DrillDownModal
                    row={drillRow}
                    granularity={drillRow?.granularity || _BECF?.granularity}
                    onClose={() => setDrillRow(null)}
                />
            )}
        </React.Fragment>
    );
};

export default BillingEmployeeCountReport;
