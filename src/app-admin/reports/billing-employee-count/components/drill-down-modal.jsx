import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import moment from 'moment';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UButton from "ubs-framework/v2/UButton";
import UPopup from "ubs-framework/v2/UPopup";
import UTags from 'ubs-framework/v2/UTags';
import UAvatar from "ubs-framework/v2/UAvatar";
import UAlertMessage from 'ubs-framework/v2/UAlertMessage';
import UFilterSearch from "ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch";
import {FilterSelect} from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import * as UTable from "ubs-framework/v2/common/UTable";
import * as Icon from 'ubs-icons';
import {COLOR} from "ubs-framework/v2/common/constant";
import {getName, getThumbor} from "ubs-framework/v2/common/function";
import {constant} from "../../../../common/constant";
import {
    createBillingDailyReader,
    getMonthlyUniqueUsers,
    getMonthlyUniqueByProduct,
    getMonthlyUniqueBySubCompany,
    getMonthlyUniqueBySubCompanyProduct,
    getMonthlyParentResidueUsers,
    getMonthChurnUsers,
} from "../utils/billingDailyReader";
import {
    BILLING_PRODUCT_ITEMS,
    DAILY_STATUS_TABS,
    MONTHLY_STATUS_TABS,
    DRILL_PAGE_SIZE,
    FRESH_DAYS_THRESHOLD,
    STALE_DAYS_THRESHOLD,
} from "../utils/constants";
import {
    billingEmployeeCountSignDrillUrl,
    billingEmployeeCountResolveUsers,
    downloadReport,
} from "../../../../store/action/reports";

// In-memory only — never persist (userIds are PII).
const STORE_CACHE = new Map();       // s3Key → parsed gzipped store
const USER_INFO_CACHE = new Map();   // userId → resolved user record

const formatName = (info) => {
    if (!info) return '';
    return getName(info) || info?.email || '';
};

const ALL_PRODUCTS_OPTION = {value: '', label: 'All Products'};

const PRODUCT_LABEL_MAP = BILLING_PRODUCT_ITEMS.reduce((acc, p) => {
    acc[p.value] = p.label;
    return acc;
}, {});

const DrillDownModal = ({row, granularity, onClose}) => {
    const dispatch = useDispatch();

    // row.status/product carry over from the originating cell click.
    const validDailyStatuses = DAILY_STATUS_TABS.map(t => t.value);
    const validMonthlyStatuses = MONTHLY_STATUS_TABS.map(t => t.value);
    const allowedStatuses = granularity === 'daily' ? validDailyStatuses : validMonthlyStatuses;
    const requestedStatus = row?.status && allowedStatuses.includes(row.status) ? row.status : null;
    const initialStatus = requestedStatus || (granularity === 'daily' ? 'all' : 'active');
    const initialProduct = typeof row?.product === 'string' ? row.product : '';

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [store, setStore] = useState(null);
    const [statusTab, setStatusTab] = useState(initialStatus);
    const [productFilter, setProductFilter] = useState(initialProduct);
    const [page, setPage] = useState(1);
    // pageSize must be state — UPagination's per-page dropdown updates it via onChange.
    const [pageSize, setPageSize] = useState(DRILL_PAGE_SIZE);
    const [search, setSearch] = useState('');
    const [namesVersion, setNamesVersion] = useState(0);
    const [resolvingNames, setResolvingNames] = useState(false);
    const [usersDownloadLoader, setUsersDownloadLoader] = useState(false);
    const [usersDownloadError, setUsersDownloadError] = useState(null);
    const retriedRef = useRef(false);
    const inFlightResolveRef = useRef(null);

    const statusOptions = granularity === 'daily' ? DAILY_STATUS_TABS : MONTHLY_STATUS_TABS;
    const productOptions = useMemo(() => [ALL_PRODUCTS_OPTION, ...BILLING_PRODUCT_ITEMS], []);
    const selectedStatus = statusOptions.find(o => o.value === statusTab) || statusOptions[0];
    const selectedProduct = productOptions.find(o => o.value === productFilter) || ALL_PRODUCTS_OPTION;

    const fetchStore = () => {
        setLoading(true);
        setError(null);

        if (!row?.s3Key) {
            setError("Drill-down data is unavailable for this row.");
            setLoading(false);
            return;
        }

        if (STORE_CACHE.has(row.s3Key)) {
            setStore(STORE_CACHE.get(row.s3Key));
            setLoading(false);
            return;
        }

        dispatch(billingEmployeeCountSignDrillUrl(row.s3Key, async (signRes) => {
            if (signRes?.statusCode !== 200 || !signRes?.payload?.url) {
                setError(signRes?.error || "Could not sign drill-down URL.");
                setLoading(false);
                return;
            }

            try {
                const r = await fetch(signRes.payload.url);
                if (r.status === 403 && !retriedRef.current) {
                    // Signed URL expired between sign + fetch — retry once.
                    retriedRef.current = true;
                    dispatch(billingEmployeeCountSignDrillUrl(row.s3Key, async (sign2) => {
                        try {
                            if (sign2?.statusCode !== 200 || !sign2?.payload?.url) {
                                setError(sign2?.error || "URL expired. Please retry.");
                                setLoading(false);
                                return;
                            }
                            const r2 = await fetch(sign2.payload.url);
                            if (!r2.ok) throw new Error(`S3 fetch failed (${r2.status})`);
                            const parsed = await r2.json();
                            STORE_CACHE.set(row.s3Key, parsed);
                            setStore(parsed);
                            setLoading(false);
                        } catch (err2) {
                            // Log message only — full err can carry the signed S3 URL with AWS sig.
                            // eslint-disable-next-line no-console
                            console.error("DrillDownModal retry fetch error:", err2?.message || 'fetch failed');
                            setError("Could not load user breakdown. Try again.");
                            setLoading(false);
                        }
                    }));
                    return;
                }
                if (!r.ok) {
                    throw new Error(`S3 fetch failed (${r.status})`);
                }
                const parsed = await r.json();
                STORE_CACHE.set(row.s3Key, parsed);
                setStore(parsed);
                setLoading(false);
            } catch (err) {
                // eslint-disable-next-line no-console
                console.error("DrillDownModal fetch error:", err?.message || 'fetch failed');
                setError("Could not load user breakdown. Try again.");
                setLoading(false);
            }
        }));
    };

    useEffect(() => {
        retriedRef.current = false;
        fetchStore();
        setPage(1);
        setSearch('');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [row?.s3Key]);

    const handleDownloadUsers = () => {
        if (usersDownloadLoader) return;
        if (!row?.dbId) {
            setUsersDownloadError('Cannot download - missing company context');
            return;
        }
        const payload = {dbId: row.dbId, granularity};
        if (granularity === 'daily') {
            if (!row?.date) {
                setUsersDownloadError('Cannot download - missing snapshot date');
                return;
            }
            payload.date = row.date;
        } else {
            if (!row?.year || !row?.month) {
                setUsersDownloadError('Cannot download - missing month context');
                return;
            }
            payload.year = row.year;
            payload.month = row.month;
        }
        setUsersDownloadLoader(true);
        setUsersDownloadError(null);
        dispatch(downloadReport('downloadBillingEmployeeCountUsers', payload, (res) => {
            setUsersDownloadLoader(false);
            if (res?.statusCode !== 200) {
                setUsersDownloadError(res?.message || res?.error || 'Download failed');
            }
        }));
    };

    // Reset to page 1 when tab/product/search changes
    useEffect(() => {
        setPage(1);
    }, [statusTab, productFilter, search]);

    // Set when drill opens from a sub-company cell; modal has no own picker.
    const subCompanyId = typeof row?.subCompanyId === 'string' ? row.subCompanyId : '';

    const monthChurnSource = useMemo(() => {
        if (!store || granularity === 'daily' || (statusTab !== 'joiners' && statusTab !== 'leavers')) return null;
        return getMonthChurnUsers(store, statusTab, {subCompanyId, product: productFilter}).source;
    }, [store, granularity, statusTab, subCompanyId, productFilter]);

    const userIds = useMemo(() => {
        if (!store) return [];
        try {
            if (granularity !== 'daily' && (statusTab === 'joiners' || statusTab === 'leavers')) {
                return getMonthChurnUsers(store, statusTab, {subCompanyId, product: productFilter}).users;
            }
            // Joiners/leavers: scope by sub-co or product when active (4-axis not stored — wider scope wins).
            if (statusTab === 'joiners') {
                if (subCompanyId && Array.isArray(store.addedUsersBySubCompany?.[subCompanyId])) {
                    return store.addedUsersBySubCompany[subCompanyId];
                }
                if (productFilter && Array.isArray(store.addedUsersByProduct?.[productFilter])) {
                    return store.addedUsersByProduct[productFilter];
                }
                return Array.isArray(store.addedUsers) ? store.addedUsers : [];
            }
            if (statusTab === 'leavers') {
                if (subCompanyId && Array.isArray(store.removedUsersBySubCompany?.[subCompanyId])) {
                    return store.removedUsersBySubCompany[subCompanyId];
                }
                if (productFilter && Array.isArray(store.removedUsersByProduct?.[productFilter])) {
                    return store.removedUsersByProduct[productFilter];
                }
                return Array.isArray(store.removedUsers) ? store.removedUsers : [];
            }

            if (granularity === 'daily') {
                const reader = createBillingDailyReader(store);
                if (subCompanyId) {
                    return productFilter
                        ? reader.getCompanyProductUsers(subCompanyId, productFilter, statusTab)
                        : reader.getCompanyUsers(subCompanyId, statusTab);
                }
                return productFilter
                    ? reader.getProductUsers(productFilter, statusTab)
                    : reader.getTotalUsers(statusTab);
            }
            // Monthly billable = set union; set-union readers back every cell + drill exactly.
            if (row?.isParentResidue) {
                return getMonthlyParentResidueUsers(store, statusTab);
            }
            if (subCompanyId) {
                return productFilter
                    ? getMonthlyUniqueBySubCompanyProduct(store, subCompanyId, productFilter, statusTab)
                    : getMonthlyUniqueBySubCompany(store, subCompanyId, statusTab);
            }
            return productFilter
                ? getMonthlyUniqueByProduct(store, productFilter, statusTab)
                : getMonthlyUniqueUsers(store, statusTab);
        } catch (err) {
            // eslint-disable-next-line no-console
            console.error("Drill-down resolve error:", err);
            return [];
        }
    }, [store, statusTab, productFilter, subCompanyId, granularity, row?.isParentResidue]);

    const trimmedSearch = (search || '').trim().toLowerCase();

    // Keep unresolved IDs visible during search so the table doesn't collapse mid-resolve.
    const filteredIds = useMemo(() => {
        if (!trimmedSearch) return userIds;
        const out = [];
        for (let i = 0; i < userIds.length; i++) {
            const uid = userIds[i];
            const info = USER_INFO_CACHE.get(uid);
            if (!info) { out.push(uid); continue; } // not yet resolved
            const hay = `${info.firstName || ''} ${info.lastName || ''} ${info.email || ''}`.toLowerCase();
            if (hay.includes(trimmedSearch)) out.push(uid);
        }
        return out;
        // namesVersion forces a recompute when the cache hydrates more names.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userIds, trimmedSearch, namesVersion]);

    const total = filteredIds.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const visibleIds = filteredIds.slice(startIdx, startIdx + pageSize);

    useEffect(() => {
        if (!visibleIds.length) return;

        const missing = visibleIds.filter(id => !USER_INFO_CACHE.has(id));
        if (!missing.length) return;

        const token = Symbol('resolve');
        inFlightResolveRef.current = token;

        setResolvingNames(true);
        dispatch(billingEmployeeCountResolveUsers(missing, row?.dbId, (res) => {
            if (inFlightResolveRef.current !== token) return;
            const users = (res?.statusCode === 200 && Array.isArray(res?.payload?.users)) ? res.payload.users : [];

            // Cache keys are strings — must match the userId strings in S3 dict.users.
            for (const u of users) {
                if (u?._id) USER_INFO_CACHE.set(String(u._id), {...u, _id: String(u._id)});
            }
            // Mark unresolved (deleted users) to prevent refetch loops.
            for (const id of missing) {
                if (!USER_INFO_CACHE.has(id)) {
                    USER_INFO_CACHE.set(id, {_id: id, firstName: '', lastName: '', email: ''});
                }
            }
            setNamesVersion(v => v + 1);
            setResolvingNames(false);
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visibleIds.join('|')]);

    const tableData = useMemo(() => {
        return visibleIds.map(uid => ({
            _id: uid,
            _info: USER_INFO_CACHE.get(uid) || null,
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visibleIds.join('|'), namesVersion]);

    // Banner fires when joiner/leaver data wasn't captured — empty list would otherwise
    // read as a healthy "0 joiners" (billing-reconciliation false-positive). For monthly,
    // either array missing is enough to flag — partial captures are still misleading.
    const showJoinerLeaverMissingBanner =
        (statusTab === 'joiners' || statusTab === 'leavers') &&
        !!store &&
        (granularity === 'daily'
            ? !store.prevSnapshotS3Key
            : monthChurnSource !== 'month');

    const tableHeader = useMemo(() => ([
        {
            title: 'Employee',
            param: 'employee',
            render: (data) => {
                const info = data?._info;
                const name = formatName(info);
                if (info && !name && !info?.email) {
                    return (
                        <div className="u_flex u_align-center">
                            <UAvatar name="Deleted user" width={30} thumb={48} s3Url={constant.S3_URL} thumbor={getThumbor()}/>
                            <div className="u_pl-10 u_flex u_direction-column">
                                <span className="u_color-gray u_text-bold u_one-line">Deleted user</span>
                                <span className="u_small-font u_color-gray u_one-line">Account no longer exists</span>
                            </div>
                        </div>
                    );
                }
                if (!info) {
                    return (
                        <div className="u_flex u_align-center">
                            <UAvatar name="?" width={30} thumb={48} s3Url={constant.S3_URL} thumbor={getThumbor()}/>
                            <div className="u_pl-10 u_flex u_direction-column">
                                <span className="u_color-gray u_one-line">Resolving...</span>
                            </div>
                        </div>
                    );
                }
                return (
                    <div className="u_flex u_align-center">
                        <UAvatar
                            name={`${info?.firstName || ''} ${info?.lastName || ''}`.trim() || info?.email || '?'}
                            width={30}
                            thumb={48}
                            image={info?.profileImage}
                            s3Url={constant.S3_URL}
                            thumbor={getThumbor()}
                        />
                        <div className="u_pl-10 u_flex u_direction-column">
                            <span className="u_color-title u_text-bold u_one-line">{name}</span>
                            {info?.email && <span className="u_small-font u_color-gray u_one-line">{info.email}</span>}
                        </div>
                    </div>
                );
            },
        },
        {
            // Org's HR employee ID — picked server-side: user_info.employeeId
            // (HR-set "EMP-001") > user_info.employeeCode > tenant_db_users.
            title: 'Employee ID',
            param: 'employeeId',
            render: (data) => {
                const id = data?._info?.employeeId;
                if (!id) return <span className="u_color-gray">-</span>;
                return <span className="u_color-title">{id}</span>;
            },
        },
        {
            title: 'Joined On',
            param: 'addedAt',
            render: (data) => {
                const addedAt = data?._info?.addedAt;
                const role = data?._info?.role;
                if (!addedAt && !role) return <span className="u_color-gray">-</span>;
                return (
                    <div className="u_flex u_direction-column">
                        {addedAt
                            ? <span className="u_color-title">{moment.utc(addedAt).add(330, 'minutes').format('DD MMM YYYY')}</span>
                            : <span className="u_color-gray">-</span>}
                        {role && <span className="u_small-font u_color-gray">{role}</span>}
                    </div>
                );
            },
        },
        {
            // Compact display so power users with all 9 modules don't blow
            // column width: ≤3 inline · 4-to-N "N products" · all 9 "All Products".
            // Full list on hover.
            title: 'Products',
            param: 'products',
            render: (data) => {
                const products = data?._info?.products;
                if (!Array.isArray(products) || products.length === 0) {
                    return <span className="u_color-gray">-</span>;
                }
                const labels = products.map(p => PRODUCT_LABEL_MAP[p] || p);
                const total = BILLING_PRODUCT_ITEMS.length;

                if (products.length >= total) {
                    return (
                        <UPopup params={{className: 'u_tooltip u_tooltip-full'}} desc={<span>{labels.join(', ')}</span>}>
                            <span className="u_color-title u_text-bold u_cp">All Products</span>
                        </UPopup>
                    );
                }
                if (products.length > 3) {
                    return (
                        <UPopup params={{className: 'u_tooltip u_tooltip-full'}} desc={<span>{labels.join(', ')}</span>}>
                            <span className="u_color-title u_cp">{products.length} products</span>
                        </UPopup>
                    );
                }
                return <span className="u_color-title">{labels.join(', ')}</span>;
            },
        },
        {
            // Server-merged max(users, tenant_db_users, user_info) — honest
            // "last seen via any client" signal.
            title: 'Last Active',
            param: 'lastActiveAt',
            render: (data) => {
                const last = data?._info?.lastActiveAt;
                if (!last) return <span className="u_color-gray">-</span>;
                const ageDays = moment().diff(moment(last), 'days');
                const tone = ageDays >= STALE_DAYS_THRESHOLD ? 'u_color-gray' : ageDays >= FRESH_DAYS_THRESHOLD ? 'u_color-orange' : 'u_color-title';
                return (
                    <div className="u_flex u_direction-column">
                        <span className={`u_text-bold ${tone}`}>{moment(last).fromNow()}</span>
                        <span className="u_small-font u_color-gray">{moment.utc(last).add(330, 'minutes').format('DD MMM YYYY')}</span>
                    </div>
                );
            },
        },
    ]), []);

    const onPagination = (data) => {
        if (data?.currentPage) setPage(data.currentPage);
        if (data?.limit && data.limit !== pageSize) setPageSize(data.limit);
    };

    const headerChips = [];
    if (granularity === 'daily') {
        // Include the IST date so multiple drill opens remain unambiguous in the title.
        const dateLabel = row?.date ? moment.utc(row.date).add(330, 'minutes').format('DD MMM YYYY') : null;
        headerChips.push({title: dateLabel ? `Daily · ${dateLabel}` : 'Daily', color: COLOR.u_blue});
    } else {
        headerChips.push({
            title: `Monthly · ${String(row?.month || '').padStart(2, '0')}/${row?.year || '-'}`,
            color: COLOR.u_blue,
        });
    }
    if (row?.orgId) headerChips.push({title: row.orgId, color: COLOR.u_icon_bg});
    if (subCompanyId) headerChips.push({title: 'Sub-company scope', color: COLOR.u_orange});
    if (initialProduct) headerChips.push({title: `Product: ${PRODUCT_LABEL_MAP[initialProduct] || initialProduct}`, color: COLOR.u_orange});

    const headerNode = (
        <div className="u_flex u_align-center u_flex-wrap u_w-100" style={{gap: '8px'}}>
            <h5 className="u_color-title">{row?.company || '-'}</h5>
            {headerChips.map((c, i) => (
                <UTags key={i} title={c.title} color={c.color}/>
            ))}
        </div>
    );

    return (
        <UModal
            open
            onClose={onClose}
            header={headerNode}
            maxWidth={900}
            position="right"
            closeOnOutsideClick
        >
            <div className="u_p-20 u_h-full u_flex u_direction-column">
                <div className="u_flex u_align-center u_content-between u_flex-wrap u_mb-15" style={{gap: '10px'}}>
                    <div className="u_flex u_align-center u_flex-wrap" style={{gap: '6px'}}>
                        <span className="u_text-bold u_color-title u_font-14">
                            {total.toLocaleString('en-IN')} user{total === 1 ? '' : 's'}
                        </span>
                        {/* Daily delta only when a prev-day baseline existed — array presence alone would falsely claim "no change". */}
                        {granularity === 'daily' && !!store?.prevSnapshotS3Key && (
                            <>
                                {(store?.addedUsers?.length || 0) > 0 && (
                                    <span className="u_small-font u_color-green">· +{store.addedUsers.length} added</span>
                                )}
                                {(store?.removedUsers?.length || 0) > 0 && (
                                    <span className="u_small-font u_color-orange">· -{store.removedUsers.length} removed</span>
                                )}
                                {(store?.addedUsers?.length || 0) === 0 && (store?.removedUsers?.length || 0) === 0 && (
                                    <span className="u_small-font u_color-gray">· no change since previous day</span>
                                )}
                            </>
                        )}
                        {resolvingNames && (
                            <span className="u_small-font u_color-gray">· resolving names...</span>
                        )}
                    </div>

                    <div className="u_flex u_align-center u_filter-modal">
                        <div className="u_form-group u_flex u_align-center">
                            <div className="u_filter" style={{minWidth: '180px'}}>
                                <UFilterSearch
                                    search={search}
                                    placeholder="Search by name or email"
                                    minLength={0}
                                    onSearch={setSearch}
                                />
                            </div>
                            <div className="u_filter" style={{minWidth: '140px'}}>
                                <FilterSelect
                                    params={{
                                        options: statusOptions,
                                        value: selectedStatus,
                                        onChange: (e) => setStatusTab(e?.value || statusOptions[0].value),
                                        isClearable: false,
                                        placeholder: 'Status',
                                    }}
                                    type=""
                                />
                            </div>
                            <div className="u_filter" style={{minWidth: '140px'}}>
                                <FilterSelect
                                    params={{
                                        options: productOptions,
                                        value: selectedProduct,
                                        onChange: (e) => setProductFilter(e?.value || ''),
                                        isClearable: false,
                                        placeholder: 'Product',
                                    }}
                                    type=""
                                />
                            </div>
                            <UPopup params={{className: 'u_tooltip u_tooltip-full'}} desc={<span>Download all users (XLSX)</span>}>
                                <span
                                    className={`u_icon-rollover u_cp u_ml-10 ${(usersDownloadLoader || filteredIds.length === 0) ? 'u_disabled' : ''}`.trim()}
                                    onClick={handleDownloadUsers}
                                >
                                    {usersDownloadLoader
                                        ? <Icon.Preloader className="u_spin" fill={COLOR.u_blue} size={16}/>
                                        : <Icon.Download fill={COLOR.u_blue} size={16}/>}
                                </span>
                            </UPopup>
                        </div>
                    </div>
                </div>

                {usersDownloadError && (
                    <div className="u_color-orange u_small-font u_mb-5">{usersDownloadError}</div>
                )}

                {error ? (
                    <div className="u_flex u_direction-column u_align-center u_content-center u_flex-1">
                        <span className="u_color-orange u_text-bold u_mb-10">{error}</span>
                        <UButton onClick={fetchStore}>Retry</UButton>
                    </div>
                ) : (
                    <div className="u_flex-1 u_h-full">
                        {!loading && !error && showJoinerLeaverMissingBanner && (
                            <UAlertMessage
                                icon={<Icon.Info size={16} fill={COLOR.u_orange}/>}
                                className="u_p-10 u_mb-10 u_alert-message-warning"
                            >
                                <span className="u_small-font">
                                    {granularity === 'daily'
                                        ? 'Day-over-day added / removed users were not captured for this snapshot. Re-trigger this date\'s report to populate the breakdown.'
                                        : monthChurnSource === 'bookend'
                                            ? 'This month was computed before every join / leave event was stored, so this list only shows the net first-day vs last-day difference. Re-trigger this month\'s report to see every user.'
                                            : 'Joiner / Leaver users were not captured for this month. Re-trigger this month\'s report to populate the breakdown.'}
                                </span>
                            </UAlertMessage>
                        )}
                        <UTable.Table
                            header={tableHeader}
                            data={tableData}
                            onPagination={onPagination}
                            totalRecords={total}
                            currentPage={safePage}
                            limit={pageSize}
                            dataLoading={loading}
                            skeletonColumn={5}
                            scrollHeight={'u_h-calc-52'}
                            className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky u_h-full"
                        />
                    </div>
                )}
            </div>
        </UModal>
    );
};

export default DrillDownModal;
