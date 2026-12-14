/**
 * Company Wallet - balance + ledger history + manual credit/debit
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import SubHeader from "../../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import UTags from "ubs-framework/v2/UTags";
import UButton from "ubs-framework/v2/UButton";
import { getKeyName, getName, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { COLOR, FORMAT } from 'ubs-framework/v2/common/constant';
import { FilterSelect } from 'ubs-framework/v2/common/UFilters/FilterSelect/filter-select';
import UPopup from "ubs-framework/v2/UPopup";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import useUAlert from "ubs-framework/v2/UAlert";
import { notificationToast } from "ubs-framework/v2/common/function";
import * as Icon from 'ubs-icons';
import moment from 'moment';
import { walletBalanceRead, walletHistoryRead, walletEntryDelete, walletSettingFetch } from "../../../../store/action/billing-wallet";
import ManualEntryModal from "./components/manual-entry-modal";
import EntryViewModal from "./components/entry-view-modal";
import EllipsisCell from "./components/ellipsis-cell";
import RunDeductionModal from "./components/run-deduction-modal";
import ExportStatementModal from "./components/export-statement-modal";

// 1..7 = constant.ADMIN.WALLET_LEDGER_TYPE (backend)
const LEDGER_TYPE_OPTIONS = [
    { value: 1, label: "Razorpay Top-up", color: COLOR.u_green },
    { value: 2, label: "Manual Credit", color: COLOR.u_green },
    { value: 3, label: "Manual Debit", color: COLOR.u_red },
    { value: 4, label: "Invoice Deduction", color: COLOR.u_orange },
    { value: 5, label: "Adjustment", color: COLOR.u_blue },
    { value: 6, label: "Manual Refund", color: COLOR.u_red },
    { value: 7, label: "Charge Deduction", color: COLOR.u_orange }, // auto-deducted additional charge (system, immutable)
];

// only manual entries can be edited/deleted (backend enforces the same); 6 = Manual Refund
const MUTABLE_TYPES = [2, 3, 5, 6];

const CompanyWallet = () => {
    const alert = useUAlert();
    const dispatch = useDispatch();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const _C_W = useUAC("companyOverview", "wallet");
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral");
    // dedicated Wallet UAC; roles not yet synced (updateUACObjectAdmin script) fall back to the billing-setting gate
    const _P = Object.keys(_C_W || {}).length ? _C_W : _C_CSG;

    const dbId = _CD?._id;

    const [balance, setBalance] = useState({ balance: 0, currency: "INR" });
    const [balanceReady, setBalanceReady] = useState(false); // a failed read must never render as "0.00"
    const [hasEntries, setHasEntries] = useState(false); // unfiltered evidence — currency locks once ANY entry exists
    const [isWallet, setIsWallet] = useState(false);
    const [companyCredit, setCompanyCredit] = useState(null);
    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [loadError, setLoadError] = useState(null); // money page: failed reads show an error + retry, never fake data
    const [filter, setFilter] = useState({ limit: 20, currentPage: 1, type: null });
    const [entryModal, setEntryModal] = useState(null); // null | 'credit' | 'debit' | 'refund'
    const [deductionModal, setDeductionModal] = useState(false);
    const [exportModal, setExportModal] = useState(false);
    const [viewEntry, setViewEntry] = useState(null);
    const [editEntry, setEditEntry] = useState(null);
    const deletingRef = useRef(false); // in-flight guard (ref: header useMemo closures stay valid)

    const isFailed = (res) => res?.statusCode && res.statusCode !== 200;

    const fetchBalance = () => {
        // reset before each fetch — a failed RELOAD must show "-", never the last-good
        // balance sitting next to an error banner (stale money reads as current)
        setBalanceReady(false);
        dispatch(walletBalanceRead({ filter: { dbId } }, (res) => {
            if (isFailed(res)) {
                setLoadError(res?.message ?? res?.error ?? "Could not load the wallet balance - please retry");
                return;
            }
            const doc = res?.result ?? res;
            setBalance({ balance: doc?.balance ?? 0, currency: doc?.currency || "INR" });
            setBalanceReady(true);
        }));
    };

    const fetchSetting = () => {
        dispatch(walletSettingFetch({ filter: { dbId } }, (res) => {
            if (isFailed(res)) {
                setLoadError(res?.message ?? res?.error ?? "Could not load the wallet settings - please retry");
                return;
            }
            const doc = res?.result ?? res;
            setIsWallet(doc?.isWalletBaseBilling === true);
            setCompanyCredit(typeof doc?.creditLimit === 'number' ? doc.creditLimit : null);
        }));
    };

    const fetchHistory = () => {
        setLoader(true);
        const payload = {
            filter: { dbId, ...(filter.type ? { type: filter.type } : {}) },
            pagination: { limit: filter.limit, currentPage: filter.currentPage },
        };
        dispatch(walletHistoryRead(payload, (res) => {
            setLoader(false);
            if (isFailed(res)) {
                setLoadError(res?.message ?? res?.error ?? "Could not load the wallet history - please retry");
                return;
            }
            setList(res?.result ?? []);
            setTotalRecords(res?.totalRecords ?? 0);
            if ((res?.totalRecords ?? 0) > 0) setHasEntries(true);
        }));
    };

    const retry = () => {
        setLoadError(null);
        fetchSetting();
        fetchBalance();
        setFilter(f => ({ ...f })); // re-fires the history effect with the current page/filter
    };

    useEffect(() => {
        if (!dbId) return;
        setHasEntries(false);
        fetchSetting();
        fetchBalance();
    }, [dbId]);

    useEffect(() => {
        if (!dbId) return;
        fetchHistory();
    }, [dbId, filter]);

    const table = {
        pagination: (payload) => setFilter(f => ({ ...f, ...payload })),
    };

    const handle = {
        type: (value) => setFilter(f => ({ ...f, type: value ?? null, currentPage: 1 })),
        entrySuccess: () => {
            fetchBalance();
            setFilter(f => ({ ...f, currentPage: 1 }));
        },
        confirmDelete: (data) => {
            alert.comment({
                type: 'delete',
                title: 'Delete this entry?',
                description: `The ${(data?.amount ?? 0) < 0 ? 'debit' : 'credit'} of ${numberWithComaToFixed(Math.abs(data?.amount ?? 0), data?.currency || balance.currency)} will be reversed from the wallet balance. The row stays in history as deleted.`,
                fieldName: 'Reason',
                fieldValue: '',
                onSubmit: (reason) => handle.delete(data, reason),
            });
        },
        delete: (data, reason) => {
            if (deletingRef.current) return;
            // backend requires min 3 chars — catch it here instead of a server 400
            if (!reason || reason.trim().length < 3) {
                notificationToast("error", "Reason required", "Please give a short reason (at least 3 characters)");
                return;
            }
            deletingRef.current = true;
            dispatch(walletEntryDelete({ dbId, entryId: data._id, reason: reason?.trim() }, (res) => {
                deletingRef.current = false;
                if (res?.statusCode && res.statusCode !== 200) {
                    notificationToast("error", "Delete failed", res?.message ?? res?.error ?? "Could not delete the entry — please try again");
                    return;
                }
                notificationToast("success", "Deleted", "Entry deleted and balance adjusted");
                fetchBalance();
                // functional update — safe against the memoized header's stale closure (keeps the CURRENT page/filter)
                setFilter(f => ({ ...f }));
            }));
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
                param: 'type',
                render: data => <div className="u_flex u_align-center">
                    <UTags className='u_ib u_mb-5'
                        color={getKeyName(LEDGER_TYPE_OPTIONS, data?.type)?.color}
                        title={getKeyName(LEDGER_TYPE_OPTIONS, data?.type)?.label || '-'} />
                    {data?.isDeleted && <UTags className='u_ib u_mb-5 u_ml-5' color={COLOR.u_red} title="Deleted" />}
                </div>
            },
            {
                title: "Amount",
                param: 'amount',
                render: data => <span className={`u_text-bold ${(data?.amount ?? 0) < 0 ? "u_color-red" : "u_color-green"}`}>
                    {(data?.amount ?? 0) > 0 ? "+" : ""}{numberWithComaToFixed(data?.amount ?? 0, data?.currency || balance.currency)}
                </span>
            },
            {
                title: "Balance After",
                param: 'balanceAfter',
                render: data => numberWithComaToFixed(data?.balanceAfter ?? 0, data?.currency || balance.currency)
            },
            {
                title: "Reference",
                param: 'reference',
                render: data => <EllipsisCell value={data?.reference} />
            },
            {
                title: "Note",
                param: 'note',
                render: data => <EllipsisCell value={data?.note} />
            },
            {
                title: "By",
                param: 'createdBy',
                render: data => data?.createdByInfo ? getName(data.createdByInfo) : '-'
            },
            {
                title: "Action",
                param: 'action',
                render: data => <UTable.Action>
                    <UTable.ActionItem text="View" type='view' onClick={() => setViewEntry(data)} />
                    {_P?.update && !data?.isDeleted && MUTABLE_TYPES.includes(data?.type) &&
                        <UTable.ActionItem text="Edit" type='edit' onClick={() => setEditEntry(data)} />}
                    {_P?.delete && !data?.isDeleted && MUTABLE_TYPES.includes(data?.type) &&
                        <UTable.ActionItem text="Delete" type='delete' onClick={() => handle.confirmDelete(data)} />}
                </UTable.Action>
            },
        ];
        // dbId is in the deps because delete's closure captures it — companyDetail loads
        // async, and a header memoized with dbId=undefined would fail every delete
    }, [balance.currency, _P?.update, _P?.delete, dbId]);

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_bt-light">
                    <div className="u_flex u_align-center u_gap-10">
                        <SubHeader text="Wallet" />
                        <span className="u_small-font u_color-font u_ws-nowrap u_ml-10">Current Balance :</span>
                        <span className={`u_text-bold u_font-18 u_ws-nowrap ${balance.balance < 0 ? "u_color-red" : "u_color-title"}`}>
                            {balanceReady ? numberWithComaToFixed(balance.balance ?? 0, balance.currency) : '-'}
                        </span>
                        <span className="u_small-font u_color-font u_ws-nowrap">{balanceReady ? balance.currency : ''}</span>
                        {!loadError && !isWallet && <UTags className='u_ib' color={COLOR.u_orange} title="Not on wallet-based billing" />}
                        {(() => {
                            const effectiveCredit = companyCredit != null ? companyCredit : 0;
                            return (!loadError && isWallet && effectiveCredit > 0)
                                ? <UTags className='u_ib' color={COLOR.u_blue} title={`Credit Limit: ${numberWithComaToFixed(effectiveCredit, balance.currency)}`} />
                                : null;
                        })()}
                    </div>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end u_gap-10">
                            <FilterSelect
                                params={{
                                    options: LEDGER_TYPE_OPTIONS,
                                    value: getKeyName(LEDGER_TYPE_OPTIONS, filter.type),
                                    onChange: (e) => handle.type(e?.value),
                                    placeholder: 'Type',
                                    isClearable: true
                                }}
                                type="type"
                            />
                            {isWallet && _P?.read && <UPopup params={{ className: "u_tooltip" }} desc={<span>Export a CA-ready wallet statement (CSV)</span>}>
                                <span className="u_icon-rollover u_flex u_cp" onClick={() => setExportModal(true)}>
                                    <Icon.Download size={18} className="u_m-auto" fill={COLOR.u_blue} />
                                </span>
                            </UPopup>}
                            {isWallet && _P?.create && <UButton variant="white" cn="u_ws-nowrap u_btn__filter" title="Preview and run the monthly wallet deduction" onClick={() => setDeductionModal(true)}>
                                <span className="u_flex u_align-center"><Icon.Deduction size={14} /><span className="u_ml-5">Run Deduction</span></span>
                            </UButton>}
                            {isWallet && _P?.create && <UButton variant="blue" cn="u_ws-nowrap u_btn__filter" title="New Entry" onClick={() => setEntryModal('credit')}>
                                <span className="u_flex u_align-center"><Icon.Plus size={13} fill={COLOR.u_white} /><span className="u_ml-5">New Entry</span></span>
                            </UButton>}
                        </div>
                    </div>
                </div>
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
                    skeletonColumn={8}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover u_table-resource-no-sticky'}
                    rowClassName={(data) => data?.isDeleted ? 'u_color-red' : ''}
                    onPagination={table.pagination}
                    totalRecords={totalRecords}
                    limit={filter.limit}
                    currentPage={filter.currentPage}
                />
            </div>
            {exportModal && <ExportStatementModal
                dbId={dbId}
                companyName={_CD?.company || ''}
                typeOptions={LEDGER_TYPE_OPTIONS}
                onClose={() => setExportModal(false)}
            />}
            {entryModal && <ManualEntryModal
                direction={entryModal}
                dbId={dbId}
                balance={balance.balance}
                defaultCurrency={balance.currency}
                currencyLocked={hasEntries}
                onClose={() => setEntryModal(null)}
                onSuccess={handle.entrySuccess}
            />}
            {editEntry && <ManualEntryModal
                entry={editEntry}
                dbId={dbId}
                balance={balance.balance}
                onClose={() => setEditEntry(null)}
                onSuccess={() => { fetchBalance(); setFilter(f => ({ ...f })); }}
            />}
            {viewEntry && <EntryViewModal
                entry={viewEntry}
                typeOptions={LEDGER_TYPE_OPTIONS}
                onClose={() => setViewEntry(null)}
            />}
            {deductionModal && <RunDeductionModal
                dbId={dbId}
                onClose={() => setDeductionModal(false)}
                onSuccess={handle.entrySuccess}
            />}
        </React.Fragment>
    );
};

export default CompanyWallet;
