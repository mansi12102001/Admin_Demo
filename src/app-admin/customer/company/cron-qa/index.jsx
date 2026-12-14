import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import UTags from "ubs-framework/v2/UTags";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import * as Icon from 'ubs-icons';
import { COLOR } from "ubs-framework/v2/common/constant";
import moment from "moment";
import SubHeader from "../../../../common/components/sub-header";
import { cronQAList, cronQAPreview, cronQARun } from "../../../../store/action/billing-wallet";

const BILLING_LABEL = { 1: 'Manual', 2: 'Wallet Based', 3: 'Invoice Based' };

const CronQA = () => {
    const dispatch = useDispatch();

    const _CD = useSelector((e) => e.auth.companyDetail);
    const dbId = _CD?._id;
    const dbIdRef = useRef(dbId);
    dbIdRef.current = dbId;

    const [meta, setMeta] = useState({ loading: true, error: "", rows: [], billingType: null, company: null, defaults: null, isTestMode: false });
    const [openKey, setOpenKey] = useState(null);
    const [params, setParams] = useState({});
    const [busy, setBusy] = useState({ key: null, mode: null });
    const [outcome, setOutcome] = useState({});
    const [confirm, setConfirm] = useState(null);
    const [onlyRelevant, setOnlyRelevant] = useState(true);

    const load = (companyId) => {
        setMeta(m => ({ ...m, loading: true, error: "" }));
        dispatch(cronQAList({ filter: { dbId: companyId } }, (res) => {
            if (String(companyId) !== String(dbIdRef.current)) return;
            if (res?.statusCode !== 200) {
                setMeta({ loading: false, error: res?.message ?? res?.error ?? "Could not load the cron list.", rows: [], billingType: null, company: null, defaults: null, isTestMode: false });
                return;
            }
            setMeta({
                loading: false, error: "",
                rows: res?.result ?? [],
                billingType: res?.billingType ?? null,
                company: res?.company ?? null,
                defaults: res?.defaults ?? null,
                isTestMode: res?.isTestMode === true,
            });
            const d = res?.defaults ?? {};
            setParams({
                date: d?.snapshotDate ? moment(d.snapshotDate).format('YYYY-MM-DD') : '',
                month: d?.countMonth?.month ?? '',
                year: d?.countMonth?.year ?? '',
            });
        }));
    };

    useEffect(() => {
        if (dbId) load(dbId);
    }, [dbId]);

    const valueOf = (row, field) => params[`${row.key}.${field}`] ?? params[field] ?? '';
    const setValue = (row, field, value) => setParams(p => ({ ...p, [`${row.key}.${field}`]: value }));

    const paramPayload = (row) => {
        const out = {};
        for (const field of (row.params || [])) {
            const value = valueOf(row, field);
            if (value === '' || value === null || value === undefined) continue;
            out[field] = field === 'date' ? value : Number(value);
        }
        return out;
    };

    const handle = {
        preview: (row) => {
            setBusy({ key: row.key, mode: 'preview' });
            setOutcome(o => ({ ...o, [row.key]: null }));
            dispatch(cronQAPreview({ filter: { dbId }, cronKey: row.key, ...paramPayload(row) }, (res) => {
                setBusy({ key: null, mode: null });
                if (res?.statusCode !== 200) {
                    setOutcome(o => ({ ...o, [row.key]: { kind: 'error', message: res?.message ?? res?.error ?? "Preview failed." } }));
                    return;
                }
                setOutcome(o => ({ ...o, [row.key]: { kind: 'preview', data: res?.result } }));
            }));
        },
        run: (row, confirmed = false) => {
            setBusy({ key: row.key, mode: 'run' });
            const previewed = outcome[row.key]?.kind === 'preview' ? outcome[row.key]?.data?.expectedTotal : undefined;
            dispatch(cronQARun({
                filter: { dbId }, cronKey: row.key, ...paramPayload(row),
                ...(previewed !== undefined && previewed !== null ? { expectedTotal: previewed } : {}),
                ...(confirmed ? { confirmRun: true } : {}),
            }, (res) => {
                setBusy({ key: null, mode: null });
                if (res?.statusCode === 200) {
                    setConfirm(null);
                    setOutcome(o => ({ ...o, [row.key]: { kind: 'run', data: res?.result, tookMs: res?.tookMs } }));
                    return;
                }
                if (res?.data?.requiresRunConfirm === true) {
                    setConfirm({ row, message: res?.message ?? res?.error ?? "", info: res.data });
                    return;
                }
                setConfirm(null);
                setOutcome(o => ({ ...o, [row.key]: { kind: 'error', message: res?.message ?? res?.error ?? "Run failed." } }));
            }));
        },
    };

    const rows = useMemo(() => {
        const all = meta.rows || [];
        return onlyRelevant ? all.filter(r => r.appliesToThisCompany) : all;
    }, [meta.rows, onlyRelevant]);

    if (meta.loading) return <div className="u_layout-list u_p-20"><TSkeleton /></div>;

    if (meta.error) {
        return (
            <div className="u_layout-list u_p-20">
                <div className="u_p-10 u_bg-red-1 u_radius-4">
                    <p className="u_font-12 u_color-red">{meta.error}</p>
                </div>
            </div>
        );
    }

    return (
        <React.Fragment>
            <div className="u_layout-list">
                <div className="u_header-filters u_bt-light">
                    <SubHeader text={`Cron / QA — ${meta.company?.name || ''}`} />
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end u_gap-10">
                            <UTags className="u_ib" color={COLOR.u_blue} title={`Billing: ${BILLING_LABEL[meta.billingType] || '—'}`} />
                            {meta.isTestMode && <UTags className="u_ib" color={COLOR.u_orange} title="Test Mode" />}
                            <UButton cn="u_maxw-220" variant="white"
                                type={onlyRelevant ? "Show all billing crons" : "Show only relevant"}
                                onClick={() => setOnlyRelevant(v => !v)} />
                        </div>
                    </div>
                </div>

                <UCustomScrollBar>
                    <div className="u_p-20">
                        <div className="u_p-10 u_bg-blue-1 u_radius-4 u_mb-20">
                            <p className="u_font-12 u_color-font">
                                <span className="u_text-bold">Preview never changes anything</span> — it shows what the cron sees for this company and what it would do.
                                <span className="u_text-bold"> Run does the real thing</span>: real emails, and where a cron creates a payment link, a real link.
                                Everything here is scoped to <span className="u_text-bold">{meta.company?.name || 'this company'}</span> only.
                            </p>
                        </div>

                        {!rows.length && (
                            <p className="u_font-12 u_color-font">No cron applies to this company's billing method. Switch to "Show all billing crons" to read the rest.</p>
                        )}

                        {rows.map(row => {
                            const isOpen = openKey === row.key;
                            const res = outcome[row.key];
                            const running = busy.key === row.key;
                            return (
                                <div key={row.key} className="u_bg-white u_radius-4 u_b-light u_mb-15">
                                    <div className="u_p-15 u_flex u_align-center u_content-between u_cp" onClick={() => setOpenKey(isOpen ? null : row.key)}>
                                        <div>
                                            <div className="u_flex u_align-center u_gap-10">
                                                <span className="u_font-14 u_color-title u_text-bold">{row.title}</span>
                                                {row.sendsMail && <UTags className="u_ib" color={COLOR.u_orange} title="Sends email" />}
                                                {row.touchesMoney && <UTags className="u_ib" color={COLOR.u_red} title="Money" />}
                                                {row.readOnly && <UTags className="u_ib" color={COLOR.u_green} title="Read only" />}
                                                {!row.appliesToThisCompany && <UTags className="u_ib" color={COLOR.u_gray} title="Not for this company" />}
                                            </div>
                                            <p className="u_font-12 u_color-font u_mt-5">
                                                {row.isScheduled
                                                    ? `Runs on schedule ${row.schedule} (${row.appName})`
                                                    : 'NOT scheduled on the server yet — only runs when someone runs it'}
                                                {' · '}{row.appliesTo}
                                            </p>
                                        </div>
                                        <Icon.DownArrow size={14} fill={COLOR.u_icon_bg} />
                                    </div>

                                    {isOpen && (
                                        <div className="u_px-15 u_pb-15">
                                            <p className="u_font-12 u_color-font u_mb-10">{row.does}</p>
                                            <p className="u_font-12 u_color-font u_mb-10"><span className="u_text-bold">Why it matters: </span>{row.whyItMatters}</p>

                                            <p className="u_font-12 u_color-title u_text-bold u_mb-5">Where the effect shows up</p>
                                            {(row.effectAppears || []).map((line, i) => <p key={i} className="u_font-12 u_color-font u_mb-5">• {line}</p>)}

                                            <p className="u_font-12 u_color-title u_text-bold u_mt-10 u_mb-5">What it changes</p>
                                            {(row.changes || []).map((line, i) => <p key={i} className="u_font-12 u_color-font u_mb-5">• {line}</p>)}

                                            <p className="u_font-12 u_color-title u_text-bold u_mt-10 u_mb-5">It only runs when</p>
                                            {(row.preconditions || []).map((line, i) => <p key={i} className="u_font-12 u_color-font u_mb-5">• {line}</p>)}

                                            <p className="u_font-12 u_color-title u_text-bold u_mt-10 u_mb-5">How to test it</p>
                                            {(row.testCase || []).map((line, i) => <p key={i} className="u_font-12 u_color-font u_mb-5">{i + 1}. {line}</p>)}

                                            {row.panelHint && (
                                                <div className="u_p-10 u_bg-blue-1 u_radius-4 u_mt-10">
                                                    <p className="u_font-12 u_color-font">{row.panelHint}</p>
                                                </div>
                                            )}

                                            {(row.params || []).length > 0 && (
                                                <div className="u_row u_mt-15">
                                                    {(row.params || []).includes('date') && (
                                                        <div className="u_col-4">
                                                            <UInput label="Snapshot date" asterisk>
                                                                <input type="date" name={`${row.key}-date`} placeholder=" " className="u_login-input" autoComplete="off"
                                                                    value={valueOf(row, 'date')} onChange={(e) => setValue(row, 'date', e.target.value)} />
                                                            </UInput>
                                                        </div>
                                                    )}
                                                    {(row.params || []).includes('month') && (
                                                        <div className="u_col-4">
                                                            <UInput label="Month (1-12)" asterisk>
                                                                <input type="number" min="1" max="12" name={`${row.key}-month`} placeholder=" " className="u_login-input" autoComplete="off"
                                                                    value={valueOf(row, 'month')} onChange={(e) => setValue(row, 'month', e.target.value)} />
                                                            </UInput>
                                                        </div>
                                                    )}
                                                    {(row.params || []).includes('year') && (
                                                        <div className="u_col-4">
                                                            <UInput label="Year" asterisk>
                                                                <input type="number" min="2020" max="2100" name={`${row.key}-year`} placeholder=" " className="u_login-input" autoComplete="off"
                                                                    value={valueOf(row, 'year')} onChange={(e) => setValue(row, 'year', e.target.value)} />
                                                            </UInput>
                                                        </div>
                                                    )}
                                                    <div className="u_col-12">
                                                        <p className="u_small-font u_color-font">
                                                            Left as-is, this targets the period the nightly cron would pick
                                                            {(row.params || []).includes('date') ? ' (yesterday IST).' : ' (last complete month).'}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="u_flex u_align-center u_gap-10 u_mt-15">
                                                <UButton cn="u_maxw-160" variant="white" type="Preview"
                                                    disabled={running} loading={running && busy.mode === 'preview'}
                                                    onClick={() => handle.preview(row)} />
                                                <UButton cn="u_maxw-200" variant={row.touchesMoney ? "red" : "blue"}
                                                    type={row.readOnly ? "Run check" : "Run for this company"}
                                                    disabled={running} loading={running && busy.mode === 'run'}
                                                    onClick={() => handle.run(row)} />
                                            </div>
                                            {row.touchesMoney && res?.kind !== 'preview' && (
                                                <p className="u_small-font u_color-font u_mt-5">
                                                    Preview first — the previewed total is what stops this run if the numbers move in between.
                                                </p>
                                            )}

                                            {res?.kind === 'error' && (
                                                <div className="u_p-10 u_bg-red-1 u_radius-4 u_mt-10">
                                                    <p className="u_font-12 u_color-red">{res.message}</p>
                                                </div>
                                            )}

                                            {res?.kind === 'preview' && (
                                                <div className="u_p-10 u_bg-blue-1 u_radius-4 u_mt-10">
                                                    <p className="u_font-12 u_color-title u_text-bold u_mb-5">Preview for {res.data?.targetLabel}</p>
                                                    {(res.data?.gates || []).map((g, i) => (
                                                        <p key={i} className={`u_font-12 u_mb-5 ${g.ok ? 'u_color-green' : 'u_color-red'}`}>
                                                            {g.ok ? '✓' : '✕'} {g.label}{g.detail ? ` — ${g.detail}` : ''}
                                                        </p>
                                                    ))}
                                                    <p className="u_font-12 u_color-font u_mt-10"><span className="u_text-bold">Would do: </span>{res.data?.willDo}</p>
                                                    {(res.data?.current?.openLinks || []).map((l, i) => (
                                                        <p key={i} className="u_font-12 u_color-font u_mt-5">
                                                            • {l.module} {l.referenceId}{l.invoiceNumber ? ` (${l.invoiceNumber})` : ''} — {l.verdict}
                                                        </p>
                                                    ))}
                                                    {res.data?.current?.nextStage !== undefined && (
                                                        <p className="u_font-12 u_color-font u_mt-5">
                                                            Stage {res.data.current.currentStage} → {res.data.current.nextStage}
                                                            {res.data.current.daysOverdue !== null ? ` · ${res.data.current.daysOverdue} day(s) overdue` : ''}
                                                            {res.data.current.amountDue !== null && res.data.current.amountDue !== undefined ? ` · ${res.data.current.amountDue} ${res.data.current.currency}` : ''}
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {res?.kind === 'run' && (
                                                <div className="u_p-10 u_bg-green-1 u_radius-4 u_mt-10">
                                                    <p className="u_font-12 u_color-title u_text-bold u_mb-5">Result: {res.data?.outcome}{res.tookMs ? ` (${res.tookMs} ms)` : ''}</p>
                                                    <p className="u_font-12 u_color-font">{res.data?.detail}</p>
                                                    {(res.data?.changed || []).length > 0 && (
                                                        <React.Fragment>
                                                            <p className="u_font-12 u_color-title u_text-bold u_mt-10 u_mb-5">Changed</p>
                                                            {res.data.changed.map((c, i) => <p key={i} className="u_font-12 u_color-font u_mb-5">• {c}</p>)}
                                                        </React.Fragment>
                                                    )}
                                                    {(res.data?.rows || []).map((r, i) => (
                                                        <p key={i} className="u_font-12 u_color-font u_mt-5">• {r.module} {r.referenceId}: {r.outcome}{r.error ? ` — ${r.error}` : ''}</p>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </UCustomScrollBar>
            </div>

            {confirm && (
                <UModal open onClose={() => busy.key ? null : setConfirm(null)}
                    maxWidth={560} header={<h4>Run {confirm.row.title}?</h4>}
                    footer={<div className="u_flex u_content-end u_align-center u_gap-10 u_p-10">
                        <UButton cn="u_maxw-120" disabled={!!busy.key} variant="white" type="cancel" onClick={() => setConfirm(null)} />
                        <UButton cn="u_maxw-200" disabled={!!busy.key} loading={busy.mode === 'run'} variant="red" type="Yes, run it for real"
                            onClick={() => handle.run(confirm.row, true)} />
                    </div>}>
                    <div className="u_p-20">
                        <p className="u_font-14 u_color-title u_mb-10">{confirm.message}</p>
                        <p className="u_font-12 u_color-font">
                            This runs against <span className="u_text-bold">{meta.company?.name || 'this company'}</span> only.
                            {confirm.info?.sendsMail ? " The company's billing recipients will receive a real email." : ""}
                            {confirm.info?.touchesMoney ? " A real payment link can be created at the gateway." : ""}
                        </p>
                    </div>
                </UModal>
            )}
        </React.Fragment>
    );
};

export default CronQA;
