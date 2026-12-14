import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import { useDispatch } from "react-redux";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import UAvatar from "ubs-framework/v2/UAvatar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import { notificationToast } from "ubs-framework/v2/common/function";
import { walletCompanyBlockFetch, walletCompanyBlockUpdate } from "../../../../../../store/action/billing-wallet";

// quick-pick reasons (editable after picking) — shown to the company's employees on
// the blocked screen, so keep them client-facing and plain
const PRESET_REASONS = [
    "Payment is pending - services are on hold until the dues are cleared.",
    "Terms of use / policy violation is under review.",
    "Blocked on the company's own request.",
    "Contract ended - the account has been closed.",
];

export const normalizeCompanyName = (value) => String(value || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Company block/unblock confirm modal — the ONE flow for the merged "company access"
 * concept (company header control + company-list Status toggle both open this).
 * Self-contained: fetches the CURRENT state on open (PRIMARY on the backend), so a
 * stale row/screen can never drive the wrong direction. Blocking needs the company
 * name typed exactly + a reason note (min 5); unblocking needs the note only.
 * The reason is shown to every employee on the blocked screen.
 */
const actorName = (info) => info
    ? (`${info.firstName || ''} ${info.lastName || ''}`.trim() || info.email || 'Unknown')
    : 'Unknown';

const formatDateTime = (value) => moment(value).format('DD/MM/YYYY, hh:mm:ss A');

const CompanyBlockModal = ({ open, dbId, companyName, onClose, onDone }) => {
    const dispatch = useDispatch();

    const [info, setInfo] = useState({ loading: true, error: "", isManualBlocked: false, isLegacyDisabled: false, note: '', blockedAt: null, blockedByInfo: null, activity: [] });
    const [form, setForm] = useState({ saving: false, note: "", confirmName: "", endPlans: false, error: "" });
    // blocked company: 'unblock' (default) | 'editReason' (change the shown reason without unblocking)
    const [editReason, setEditReason] = useState(false);

    const fetchInfo = () => {
        setInfo(v => ({ ...v, loading: true, error: "" }));
        dispatch(walletCompanyBlockFetch({ dbId }, (res) => {
            if (res?.statusCode && res.statusCode !== 200) {
                setInfo(v => ({ ...v, loading: false, error: res?.message ?? res?.error ?? "Could not load the block status" }));
                return;
            }
            setInfo({ loading: false, error: "", ...(res?.result ?? {}) });
        }));
    };

    useEffect(() => {
        if (!open || !dbId) return;
        setForm({ saving: false, note: "", confirmName: "", endPlans: false, error: "" });
        setEditReason(false);
        fetchInfo();
    }, [open, dbId]);

    // fat-finger / misuse guard: BLOCKING requires typing the exact company name;
    // unblock / reason edit are restorative and only need the note
    const nameConfirmed = info.isManualBlocked
        || (!!normalizeCompanyName(companyName) && normalizeCompanyName(form.confirmName) === normalizeCompanyName(companyName));

    const close = () => !form.saving && onClose();

    const startEditReason = () => {
        setEditReason(true);
        setForm(v => ({ ...v, note: info.note || "", error: "" }));
    };

    const confirm = () => {
        const note = form.note.trim();
        if (note.length < 5) {
            setForm(v => ({ ...v, error: "Please write a short note (at least 5 characters) explaining why." }));
            return;
        }
        if (!nameConfirmed) {
            setForm(v => ({ ...v, error: `Type the company name (${companyName}) exactly to confirm the block.` }));
            return;
        }
        setForm(v => ({ ...v, saving: true, error: "" }));
        const payload = editReason
            ? { dbId, block: true, noteOnly: true, note }
            : { dbId, block: !info.isManualBlocked, note, endPlans: !info.isManualBlocked && form.endPlans === true };
        dispatch(walletCompanyBlockUpdate(payload, (res) => {
            if (res?.statusCode && res.statusCode !== 200) {
                // inline in the modal - enforcement screens never toast errors.
                // 412/409 mean OUR view is stale (another admin acted) - resync.
                setForm(v => ({ ...v, saving: false, error: res?.message ?? res?.error ?? "Could not update the block status" }));
                if (res?.statusCode === 412 || res?.statusCode === 409) fetchInfo();
                return;
            }
            notificationToast("success",
                editReason ? "Reason updated" : (info.isManualBlocked ? "Unblocked" : "Blocked"),
                editReason ? "The blocked screen now shows the new reason" : (info.isManualBlocked ? "Company access has been restored" : "Company access has been blocked"));
            onClose();
            if (onDone) onDone();
        }));
    };

    if (!open) return null;

    const isBlockMode = !info.isManualBlocked; // fresh block
    const showPresets = isBlockMode || editReason;

    return (
        <UModal open onClose={close} maxWidth={520}
            header={<h4>{info.loading ? "Company access" : (editReason ? "Update the block reason" : (info.isManualBlocked ? "Unblock this company?" : "Block this company?"))}</h4>}
            footer={<div className="u_flex u_gap-10 u_content-end u_p-15">
                <UButton disabled={form.saving} variant="white" type="cancel" cn="u_maxw-120" onClick={close} />
                {!info.loading && !info.error && (
                    <UButton disabled={form.saving || !nameConfirmed} loading={form.saving}
                        variant={isBlockMode ? "red" : "blue"}
                        type={editReason ? "Save Reason" : (info.isManualBlocked ? "Confirm Unblock" : "Confirm Block")}
                        cn="u_maxw-180"
                        onClick={confirm} />
                )}
            </div>}>
            <div className="u_p-20">
                {companyName && (
                    <div className="u_flex u_align-center u_gap-10 u_b-light u_radius-8 u_bg-layout u_p-15 u_mb-15">
                        <span className="u_flex-shrink u_lh-0"><UAvatar name={companyName} width={40}/></span>
                        <div className="u_flex-1 u_minw-5">
                            <div className="u_font-12 u_color-font">Company</div>
                            <div className="u_font-18 u_fw-700 u_color-title u_word-breakall">{companyName}</div>
                        </div>
                    </div>
                )}

                {info.loading && <TSkeleton />}

                {!info.loading && info.error && (
                    <div className="u_flex u_direction-column u_align-start u_gap-10">
                        <div className="u_color-red u_font-14">{info.error}</div>
                        <UButton variant="white" type="Retry" cn="u_maxw-120" onClick={fetchInfo} />
                    </div>
                )}

                {!info.loading && !info.error && <>
                    {info.isManualBlocked && (
                        <div className="u_bg-lightred u_radius-4 u_p-15 u_mb-15">
                            <div className="u_flex u_align-center u_content-between u_mb-5">
                                <div className="u_font-14 u_fw-700 u_color-red">This company is currently blocked</div>
                                {!editReason && (
                                    <span className="u_font-12 u_color-blue u_cp" onClick={startEditReason}>Edit reason</span>
                                )}
                            </div>
                            {info.isLegacyDisabled && !info.note
                                ? <div className="u_font-12 u_color-title">Blocked with the old Status control (no note was recorded). Unblocking fully restores access.</div>
                                : <>
                                    <div className="u_font-12 u_color-title">
                                        Blocked by {actorName(info.blockedByInfo)}{info.blockedAt ? ` on ${formatDateTime(info.blockedAt)}` : ''}
                                    </div>
                                    {info.note && <div className="u_font-12 u_color-font u_mt-5">Reason: {info.note}</div>}
                                </>}
                        </div>
                    )}

                    <div className="u_color-font u_font-14 u_mb-15">
                        {editReason
                            ? "Only the reason changes - the company stays blocked. Employees see the new reason on the blocked screen right away."
                            : (info.isManualBlocked
                                ? "Every user of this company will get their Superworks access back immediately. Ended plans are not restarted - set them up again if needed."
                                : "Every user of this company - including the owner - will immediately lose access to all Superworks apps. Users already signed in see the blocked screen with your reason; after signing out, the company no longer appears in their workspace list. Billing and renewals pause while the company is blocked. Payments do not lift this block.")}
                    </div>

                    {isBlockMode && !editReason && (
                        <div className="u_mb-15">
                            <UInput label={`Type the company name to confirm`} asterisk>
                                <input
                                    type="text"
                                    name="confirmName"
                                    placeholder=" "
                                    className="u_login-input"
                                    value={form.confirmName}
                                    onChange={(e) => setForm(v => ({ ...v, confirmName: e.target.value, error: "" }))}
                                    autoComplete="off"
                                />
                            </UInput>
                            <div className="u_color-font u_font-12 u_mt-5">
                                Type <span className="u_fw-600 u_color-title">{companyName}</span> to enable the block button.
                            </div>
                        </div>
                    )}

                    {showPresets && (
                        <div className="u_mb-10">
                            <div className="u_font-12 u_fw-600 u_color-title u_mb-5">Quick reasons (click to use, then edit if needed)</div>
                            <div className="u_flex u_flex-wrap u_gap-10">
                                {PRESET_REASONS.map((preset, i) => (
                                    <span key={i}
                                        className={`u_font-12 u_radius-4 u_px-10 u_py-4 u_cp ${form.note === preset ? 'u_bg-lightblue u_color-blue u_fw-600' : 'u_bg-lightblue u_color-title'}`}
                                        onClick={() => setForm(v => ({ ...v, note: preset, error: "" }))}>
                                        {preset}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <UInput label={editReason ? "New reason" : (info.isManualBlocked ? "Why are you unblocking?" : "Why are you blocking?")} textarea asterisk
                        hasError={form.error || false}>
                        <textarea
                            maxLength={500}
                            name="blockNote"
                            placeholder=" "
                            className="u_textarea u_textarea-two-rows"
                            value={form.note}
                            onChange={(e) => setForm(v => ({ ...v, note: e.target.value, error: "" }))}
                            autoComplete="off"
                        />
                    </UInput>
                    <div className="u_color-font u_font-12 u_mt-5 u_mb-15">
                        {(isBlockMode || editReason)
                            ? "Shown to the company's employees on the blocked screen, and saved in the activity trail with your name and time."
                            : "This note is saved in the activity trail with your name and time."}
                    </div>

                    {isBlockMode && !editReason && (
                        <div className="u_mb-15">
                            <UCheckBox
                                id="endPlansOnBlock"
                                label="Also end all active and future plans"
                                checked={form.endPlans}
                                onChange={(e) => setForm(v => ({ ...v, endPlans: e.target.checked }))}
                            />
                            <div className="u_color-font u_font-12 u_mt-5">
                                Sets the end date of every running and upcoming plan to today (each one is logged). Unblocking does NOT restart them.
                            </div>
                        </div>
                    )}

                    {(info.activity || []).length > 0 && (
                        <>
                            <div className="u_font-12 u_fw-600 u_color-title u_mb-5">Recent block activity</div>
                            {info.activity.slice(0, 5).map((row) => (
                                <div key={row._id} className="u_py-10 u_bb-light">
                                    <div className="u_font-14 u_color-title u_mb-5">
                                        <span className={`u_fw-600 ${row.blocked ? 'u_color-red' : 'u_color-green'}`}>{row.blocked ? 'Blocked' : 'Unblocked'}</span>
                                        {row.note ? ` - ${row.note}` : ''}
                                    </div>
                                    <div className="u_font-12 u_color-font">
                                        By {actorName(row.actionByInfo)}
                                        {" \u00B7 "}{row.actionAt ? formatDateTime(row.actionAt) : ''}
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </>}
            </div>
        </UModal>
    );
};

CompanyBlockModal.propTypes = {
    open: PropTypes.bool,
    dbId: PropTypes.string,
    companyName: PropTypes.string,
    onClose: PropTypes.func,
    onDone: PropTypes.func,
};

CompanyBlockModal.defaultProps = {
    open: false,
    dbId: null,
    companyName: '',
    onClose: () => { },
    onDone: null,
};

export default CompanyBlockModal;
