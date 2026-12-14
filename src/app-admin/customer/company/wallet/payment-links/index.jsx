/**
 * Billing → Payment Links — Razorpay top-up links for a company.
 * List (status/purpose/sent-to/expiry) + Generate (quote preview) + copy/resend/cancel.
 * Non-wallet companies see an explanation instead of the Generate action.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import SubHeader from "../../../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import UTags from "ubs-framework/v2/UTags";
import UButton from "ubs-framework/v2/UButton";
import { getKeyName, notificationToast, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { COLOR, FORMAT } from 'ubs-framework/v2/common/constant';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import useUAC from "ubs-framework/v2/hooks/useUAC";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from 'ubs-icons';
import moment from 'moment';
import { walletPaymentList, walletPaymentResend, walletPaymentSyncStatus, walletPaymentCancel, walletSettingFetch } from "../../../../../store/action/billing-wallet";
import PaymentQuoteModal from "../components/payment-quote-modal";
import PaymentActivityModal from "../components/payment-activity-modal";
import EllipsisCell from "../components/ellipsis-cell";

// 1..6 = constant.ADMIN.BILLING_PAYMENT_STATUS (backend)
const STATUS_OPTIONS = [
    { value: 1, label: "Created", color: COLOR.u_blue },
    { value: 2, label: "Sent", color: COLOR.u_blue },
    { value: 3, label: "Paid", color: COLOR.u_green },
    { value: 4, label: "Expired", color: COLOR.u_orange },
    { value: 5, label: "Cancelled", color: COLOR.u_red },
    { value: 6, label: "Failed", color: COLOR.u_red },
];

const TYPE_OPTIONS = [
    { value: 'WALLET:1', module: 'WALLET', purpose: 1, label: "Initial Top-up", color: COLOR.u_blue },
    { value: 'WALLET:2', module: 'WALLET', purpose: 2, label: "Renewal Top-up", color: COLOR.u_blue },
    { value: 'WALLET:3', module: 'WALLET', purpose: 3, label: "Shortfall", color: COLOR.u_orange },
    { value: 'WALLET:4', module: 'WALLET', purpose: 4, label: "Manual Link", color: COLOR.u_font },
    { value: 'WALLET:5', module: 'WALLET', purpose: 5, label: "Additional Charge", color: COLOR.u_orange },
    { value: 'INVOICE:1', module: 'INVOICE', purpose: 1, label: "Subscription Invoice", color: COLOR.u_green },
    { value: 'INVOICE:2', module: 'INVOICE', purpose: 2, label: "Catch-up Invoice", color: COLOR.u_orange },
    { value: 'INVOICE:3', module: 'INVOICE', purpose: 3, label: "Overage Invoice", color: COLOR.u_orange },
];

const typeOf = (row) => TYPE_OPTIONS.find(t => t.module === (row?.module || 'WALLET') && t.purpose === row?.purpose);

// only CREATED / SENT links can be resent or cancelled
const OPEN_STATUSES = [1, 2];

const isUnsent = (row) => row?.status === 1 && !(row?.sentTo || []).length;

const PaymentLinks = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_W = useUAC("companyOverview", "wallet");
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral");
    // dedicated Wallet UAC; roles not yet synced (updateUACObjectAdmin script) fall back to the billing-setting gate
    const _P = Object.keys(_C_W || {}).length ? _C_W : _C_CSG;

    const dbId = _CD?._id;

    const [billingMethod, setBillingMethod] = useState(null);
    const isWallet = billingMethod === 'wallet';
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [loadError, setLoadError] = useState(null); // failed reads show an error + retry, never an empty "success" table
    const [filter, setFilter] = useState({ limit: 20, currentPage: 1, status: null, type: null });
    const [quoteModal, setQuoteModal] = useState(false);
    const [activityRow, setActivityRow] = useState(null);
    const actingRef = useRef(false); // in-flight guard for resend/cancel (header useMemo closures stay valid)

    const isFailed = (res) => res?.statusCode && res.statusCode !== 200;

    const fetchList = () => {
        setLoader(true);
        const selectedType = getKeyName(TYPE_OPTIONS, filter.type);
        const payload = {
            filter: {
                dbId,
                ...(filter.status ? { status: filter.status } : {}),
                ...(selectedType ? { module: selectedType.module, purpose: selectedType.purpose } : {}),
            },
            pagination: { limit: filter.limit, currentPage: filter.currentPage },
        };
        dispatch(walletPaymentList(payload, (res) => {
            setLoader(false);
            if (isFailed(res)) {
                setLoadError(res?.message ?? res?.error ?? "Could not load the payment links - please retry");
                return;
            }
            setLoadError(null);
            setList(res?.result ?? []);
            setTotalRecords(res?.totalRecords ?? 0);
        }));
    };

    const fetchSetting = () => {
        dispatch(walletSettingFetch({ filter: { dbId } }, (res) => {
            if (isFailed(res)) {
                setLoadError(res?.message ?? res?.error ?? "Could not load the wallet settings - please retry");
                return;
            }
            setLoadError(null);
            const doc = res?.result ?? res;
            setBillingMethod(doc?.isWalletBaseBilling === true ? 'wallet' : doc?.isInvoiceBaseBilling === true ? 'invoice' : 'manual');
        }));
    };

    const retry = () => {
        setLoadError(null);
        fetchSetting();
        setFilter(f => ({ ...f })); // re-fires the list effect with the current page/filter
    };

    useEffect(() => {
        if (!dbId) return;
        fetchSetting();
    }, [dbId]);

    useEffect(() => {
        if (!dbId) return;
        fetchList();
    }, [dbId, filter]);

    const table = {
        pagination: (payload) => setFilter(f => ({ ...f, ...payload })),
    };

    const handle = {
        status: (value) => setFilter(f => ({ ...f, status: value ?? null, currentPage: 1 })),
        type: (value) => setFilter(f => ({ ...f, type: value ?? null, currentPage: 1 })),
        copy: (url) => {
            navigator.clipboard?.writeText(url).then(
                () => notificationToast("success", "Copied", "Payment link copied to clipboard"),
                () => notificationToast("error", "Copy failed", "Select and copy the link manually")
            );
        },
        resend: (data) => {
            if (actingRef.current) return;
            actingRef.current = true;
            dispatch(walletPaymentResend({ dbId, paymentId: data._id }, (res) => {
                actingRef.current = false;
                if (res?.statusCode && res.statusCode !== 200) {
                    notificationToast("error", "Resend failed", res?.message ?? res?.error ?? "Could not resend the link — please try again");
                    return;
                }
                notificationToast("success", "Sent", `Payment link emailed to ${(res?.result?.sentTo || []).join(', ') || 'the company'}`);
                setFilter(f => ({ ...f }));
            }));
        },
        // manual reconciliation — pulls the LIVE status from Razorpay (for a missed webhook);
        // a paid link credits the wallet through the same idempotent pipeline as the webhook
        syncStatus: (data) => {
            if (actingRef.current) return;
            actingRef.current = true;
            dispatch(walletPaymentSyncStatus({ dbId, paymentId: data._id }, (res) => {
                actingRef.current = false;
                if (res?.statusCode && res.statusCode !== 200) {
                    notificationToast("error", "Refresh failed", res?.message ?? res?.error ?? "Could not fetch the status from Razorpay - please try again");
                    return;
                }
                const sync = res?.result || {};
                const label = getKeyName(STATUS_OPTIONS, sync?.status)?.label || '-';
                if (sync?.changed) {
                    const paidNote = sync?.status === 3 ? (data?.module === 'INVOICE' ? ' - invoice settled' : ' - wallet credited') : '';
                    notificationToast("success", "Status updated", `Razorpay says this link is now ${label}${paidNote}`);
                } else {
                    notificationToast("success", "Already up to date", `Razorpay status: ${sync?.providerStatus || 'unchanged'} - no change applied`);
                }
                setFilter(f => ({ ...f }));
            }));
        },
        confirmCancel: (data) => {
            alert.show({
                title: 'Cancel this payment link?',
                description: `<h6>The ${numberWithComaToFixed(data?.amount ?? 0, data?.currency || 'INR')} link (${data?.referenceId || ''}) will stop working — the company can no longer pay it. This cannot be undone.${data?.module === 'INVOICE' ? ' An invoice link can only be cancelled when its invoice is settled, partially paid, deleted or the company has left invoice billing — otherwise delete the invoice instead.' : ''}</h6>`,
                icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill={COLOR.u_red} size={30} /></span>,
                onSubmit: () => handle.cancel(data),
            });
        },
        cancel: (data) => {
            if (actingRef.current) return;
            actingRef.current = true;
            dispatch(walletPaymentCancel({ dbId, paymentId: data._id }, (res) => {
                actingRef.current = false;
                if (res?.statusCode && res.statusCode !== 200) {
                    notificationToast("error", "Cancel failed", res?.message ?? res?.error ?? "Could not cancel the link — please try again");
                    return;
                }
                notificationToast("success", "Cancelled", "Payment link cancelled");
                setFilter(f => ({ ...f }));
            }));
        },
        generated: () => {
            // new link created from the quote modal — jump to page 1 so it is visible
            setFilter(f => ({ ...f, currentPage: 1 }));
        },
    };

    const header = useMemo(() => {
        return [
            {
                title: "Date",
                param: 'createdAt',
                render: data => data?.createdAt ? moment(data.createdAt).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Type",
                param: 'purpose',
                render: data => <UTags className='u_ib'
                    color={typeOf(data)?.color || COLOR.u_font}
                    title={typeOf(data)?.label || '-'} />
            },
            {
                title: "Amount",
                param: 'amount',
                render: data => <span className="u_text-bold">{numberWithComaToFixed(data?.amount ?? 0, data?.currency || 'INR')}</span>
            },
            {
                title: "Status",
                param: 'status',
                render: data => <div className="u_flex u_align-center">
                    <UTags className='u_ib'
                        color={getKeyName(STATUS_OPTIONS, data?.status)?.color || COLOR.u_font}
                        title={getKeyName(STATUS_OPTIONS, data?.status)?.label || '-'} />
                    {isUnsent(data) && <UTags className='u_ib u_ml-5' color={COLOR.u_red} title="Not emailed yet" />}
                </div>
            },
            {
                title: "Note",
                param: 'note',
                render: data => <EllipsisCell value={data?.meta?.note || ''} />
            },
            {
                title: "Sent To",
                param: 'sentTo',
                render: data => <EllipsisCell value={(data?.sentTo || []).join(', ')} />
            },
            {
                title: "Expires",
                param: 'expireBy',
                render: data => data?.expireBy ? moment(data.expireBy).format(FORMAT.DATE_TIME) : '-'
            },
            {
                title: "Reference",
                param: 'referenceId',
                render: data => <EllipsisCell value={data?.referenceId} />
            },
            {
                title: "Action",
                param: 'action',
                render: data => <UTable.Action>
                    <UTable.ActionItem text="Activity" type='history' onClick={() => setActivityRow(data)} />
                    {data?.shortUrl && <UTable.ActionItem text="Copy link" type='copy' onClick={() => handle.copy(data.shortUrl)} />}
                    {_P?.create && OPEN_STATUSES.includes(data?.status) &&
                        <UTable.ActionItem text="Refresh status from Razorpay" type='reload' onClick={() => handle.syncStatus(data)} />}
                    {_P?.create && OPEN_STATUSES.includes(data?.status) &&
                        <UTable.ActionItem text={isUnsent(data) ? "Send email" : "Resend email"} type='email' onClick={() => handle.resend(data)} />}
                    {_P?.create && OPEN_STATUSES.includes(data?.status) &&
                        <UTable.ActionItem text="Cancel link" type='cancel' onClick={() => handle.confirmCancel(data)} />}
                </UTable.Action>
            },
        ];
        // dbId is in the deps because the render closures capture it — companyDetail loads
        // async, and a header memoized with dbId=undefined sends "Invalid Company Id" forever
    }, [_P?.create, dbId]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_bt-light">
                    <div className="u_flex u_align-center u_gap-10">
                        <SubHeader text="Payment Links" />
                        {!loadError && billingMethod === 'invoice' && <UTags className='u_ib' color={COLOR.u_green} title="Invoice-based billing" />}
                        {!loadError && billingMethod === 'manual' && <UTags className='u_ib' color={COLOR.u_orange} title="Not on system billing" />}
                    </div>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end u_gap-10">
                            <FilterSelect
                                params={{
                                    options: TYPE_OPTIONS,
                                    value: getKeyName(TYPE_OPTIONS, filter.type),
                                    onChange: (e) => handle.type(e?.value),
                                    placeholder: 'Type',
                                    isClearable: true
                                }}
                                type="filter"
                            />
                            <FilterSelect
                                params={{
                                    options: STATUS_OPTIONS,
                                    value: getKeyName(STATUS_OPTIONS, filter.status),
                                    onChange: (e) => handle.status(e?.value),
                                    placeholder: 'Status',
                                    isClearable: true
                                }}
                                type="status"
                            />
                            {isWallet && _P?.create && <UButton variant="blue" cn="u_ws-nowrap u_btn__filter" title="Generate Link" onClick={() => setQuoteModal(true)}>
                                <span className="u_flex u_align-center"><Icon.Plus size={13} fill={COLOR.u_white} /><span className="u_ml-5">Generate Link</span></span>
                            </UButton>}
                        </div>
                    </div>
                </div>
                {!loadError && billingMethod === 'manual' && (
                    <div className="u_p-10 u_bg-orange-1 u_radius-4 u_m-10">
                        <p className="u_font-12 u_color-font">
                            This company is on manual billing, so new payment links cannot be created here.
                            To use payment links, open Billing &gt; Settings and switch the billing method to Wallet Based or Invoice Based.
                        </p>
                    </div>
                )}
                {!loadError && billingMethod === 'invoice' && (
                    <div className="u_p-10 u_bg-blue-1 u_radius-4 u_m-10">
                        <p className="u_font-12 u_color-font">
                            Subscription (term) and overage links are created automatically by the billing engine.
                            Catch-up links are generated from <span className="u_color-title">Billing &gt; Settings</span> after you review the pending charges.
                            Every link here can be copied, resent or refreshed; to void an invoice link, delete its invoice — the link is cancelled automatically.
                        </p>
                    </div>
                )}
                {loadError && (
                    <div className="u_flex u_align-center u_content-between u_bg-red-1 u_radius-4 u_p-10 u_m-10">
                        <p className="u_font-12 u_fw-600 u_color-red">{loadError}</p>
                        <UButton cn="u_maxw-100" variant="white" title="Retry" onClick={retry}>Retry</UButton>
                    </div>
                )}
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={loader}
                    skeletonColumn={9}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky'}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    limit={filter.limit}
                    currentPage={filter.currentPage}
                />
            </div>
            {quoteModal && <PaymentQuoteModal
                dbId={dbId}
                onClose={() => setQuoteModal(false)}
                onSuccess={handle.generated}
            />}
            {activityRow && <PaymentActivityModal
                row={activityRow}
                purposeOptions={TYPE_OPTIONS.filter(t => t.module === (activityRow?.module || 'WALLET')).map(t => ({ value: t.purpose, label: t.label, color: t.color }))}
                statusOptions={STATUS_OPTIONS}
                onClose={() => setActivityRow(null)}
            />}
        </React.Fragment>
    );
};

export default PaymentLinks;
