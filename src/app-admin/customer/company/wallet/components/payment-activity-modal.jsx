/**
 * Payment link audit trail — who created it (admin or system/cron), when it was
 * emailed/resent, cancelled, paid or expired — every step with its exact time.
 * Rows created before the trail existed fall back to the fields we do have.
 */
import React from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UTags from "ubs-framework/v2/UTags";
import * as Icon from 'ubs-icons';
import { getKeyName, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { COLOR, FORMAT } from 'ubs-framework/v2/common/constant';
import moment from 'moment';
import { ActivityItem, money } from "./activity-timeline";

const ACTIVITY_META = {
    created: { label: 'Created', icon: (p) => <Icon.Plus {...p} />, color: COLOR.u_green, cls: 'u_color-green' },
    sent: { label: 'Sent', icon: (p) => <Icon.Mail {...p} />, color: COLOR.u_blue, cls: 'u_color-blue' },
    cancelled: { label: 'Cancelled', icon: (p) => <Icon.Close {...p} />, color: COLOR.u_red, cls: 'u_color-red' },
    paid: { label: 'Paid', icon: (p) => <Icon.CheckMark {...p} />, color: COLOR.u_green, cls: 'u_color-green' },
    expired: { label: 'Expired', icon: (p) => <Icon.History {...p} />, color: COLOR.u_orange, cls: 'u_color-orange' },
    failed: { label: 'Failed', icon: (p) => <Icon.Info {...p} />, color: COLOR.u_red, cls: 'u_color-red' },
};

// primary line(s) per event — what happened, amounts bold
const eventRows = (act, row, purposeLabel) => {
    const currency = row?.currency || 'INR';
    // status applied by an admin's manual "Refresh status from Razorpay" (not a webhook)
    const viaSync = act?.meta?.via === 'manual-sync'
        ? <React.Fragment>Applied via manual status refresh from Razorpay</React.Fragment>
        : null;
    switch (act?.action) {
        case 'created':
            return [<React.Fragment>{purposeLabel} link created · <span className="u_fw-600">{money(act?.meta?.amount ?? row?.amount, currency)}</span></React.Fragment>];
        case 'sent':
            return [<React.Fragment>Emailed to <span className="u_fw-600">{(act?.meta?.to || []).join(', ') || '-'}</span></React.Fragment>];
        case 'cancelled':
            return [<React.Fragment>Link cancelled — it can no longer be paid</React.Fragment>, viaSync].filter(Boolean);
        case 'paid': {
            const rows = [<React.Fragment>Payment received · <span className="u_fw-600 u_color-green">{money(act?.meta?.amount ?? row?.amount, currency)}</span></React.Fragment>];
            if (act?.meta?.razorpayPaymentId) rows.push(<React.Fragment>Razorpay payment ID: {act.meta.razorpayPaymentId}</React.Fragment>);
            if (viaSync) rows.push(viaSync);
            return rows;
        }
        case 'expired':
            return [<React.Fragment>Link expired without payment</React.Fragment>, viaSync].filter(Boolean);
        case 'failed':
            return [<React.Fragment>{act?.meta?.reason || 'Payment failed'}</React.Fragment>];
        default:
            return [];
    }
};

// links created before the audit trail existed — rebuild what we can from stored fields
const legacyItems = (row) => {
    const items = [{ action: 'created', byInfo: row?.createdByInfo, at: row?.createdAt, meta: {} }];
    if ((row?.sentTo || []).length) items.push({ action: 'sent', byInfo: null, at: null, meta: { to: row.sentTo } });
    if (row?.status === 3) items.push({ action: 'paid', byInfo: null, at: row?.paidAt, meta: { amount: row?.amount, razorpayPaymentId: row?.razorpayPaymentId } });
    if (row?.status === 4) items.push({ action: 'expired', byInfo: null, at: row?.updatedAt, meta: {} });
    if (row?.status === 5) items.push({ action: 'cancelled', byInfo: null, at: row?.updatedAt, meta: {} });
    if (row?.status === 6) items.push({ action: 'failed', byInfo: null, at: row?.updatedAt, meta: {} });
    return items;
};

const PaymentActivityModal = ({ row, purposeOptions, statusOptions, onClose }) => {
    if (!row) return null;

    const purposeLabel = getKeyName(purposeOptions, row?.purpose)?.label || 'Payment';
    const status = getKeyName(statusOptions, row?.status);
    const items = (row?.activity || []).length ? row.activity : legacyItems(row);

    return (
        <UModal open onClose={onClose} maxWidth={560} header={<h4>Link Activity</h4>} footer={''}>
            <div className="u_p-20">
                {/* summary */}
                <div className="u_flex u_content-between u_align-center u_pb-15 u_bb-light">
                    <div className="u_flex u_flex-col">
                        <span className="u_fw-700 u_font-18 u_color-title">{numberWithComaToFixed(row?.amount ?? 0, row?.currency || 'INR')}</span>
                        <span className="u_font-12 u_color-font u_pt-2">{row?.referenceId || '-'}</span>
                    </div>
                    <div className="u_flex u_flex-col u_align-end">
                        <UTags className="u_ib" color={status?.color || COLOR.u_font} title={status?.label || '-'} />
                        <span className="u_font-12 u_color-font u_pt-5">
                            Expires : {row?.expireBy ? moment(row.expireBy).format(FORMAT.DATE_TIME) : '-'}
                        </span>
                    </div>
                </div>

                {/* timeline — every step: what · who · exact time */}
                <div className="u_pt-15">
                    <div className="u_pl-10 u_bl-light">
                        {items.map((act, i) => (
                            <ActivityItem key={`act-${i}`}
                                meta={ACTIVITY_META[act?.action] || ACTIVITY_META.created}
                                byInfo={act?.byInfo}
                                at={act?.at}
                                rows={eventRows(act, row, purposeLabel)}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </UModal>
    );
};

export default PaymentActivityModal;
