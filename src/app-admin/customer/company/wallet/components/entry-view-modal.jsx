import React from 'react';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UTags from "ubs-framework/v2/UTags";
import { ActivityItem, Impact, money } from "./activity-timeline";
import AttachmentThumbs from "./attachment-thumbs";
import * as Icon from 'ubs-icons';
import { getKeyName, getName, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { COLOR, FORMAT } from 'ubs-framework/v2/common/constant';
import moment from 'moment';

const ACTIVITY_META = {
    created: { label: 'Created', icon: (p) => <Icon.Plus {...p} />, color: COLOR.u_green, cls: 'u_color-green' },
    updated: { label: 'Updated', icon: (p) => <Icon.Edit {...p} />, color: COLOR.u_blue, cls: 'u_color-blue' },
    deleted: { label: 'Deleted', icon: (p) => <Icon.Delete {...p} />, color: COLOR.u_red, cls: 'u_color-red' },
};

// one row per change: WHAT happened is the primary line (amounts bold, impact colored)
const changeRows = (act, currency) => {
    const rows = [];
    if (act?.after?.amount !== undefined) {
        const from = Number(act?.before?.amount ?? 0), to = Number(act?.after?.amount ?? 0);
        rows.push(<React.Fragment>
            Amount <span className="u_fw-600">{money(from, currency)}</span> → <span className="u_fw-600">{money(to, currency)}</span>
            <Impact delta={to - from} currency={currency} />
        </React.Fragment>);
    }
    if (act?.after?.reference !== undefined) rows.push(<React.Fragment>Reference "{act?.before?.reference || '-'}" → "{act?.after?.reference || '-'}"</React.Fragment>);
    if (act?.after?.note !== undefined) rows.push(<React.Fragment>Note updated</React.Fragment>);
    if (act?.after?.attachmentsAdded?.length) rows.push(<React.Fragment>{act.after.attachmentsAdded.length} attachment{act.after.attachmentsAdded.length > 1 ? 's' : ''} added</React.Fragment>);
    if (act?.after?.attachmentsRemoved?.length) rows.push(<React.Fragment>{act.after.attachmentsRemoved.length} attachment{act.after.attachmentsRemoved.length > 1 ? 's' : ''} removed</React.Fragment>);
    return rows;
};

const Detail = ({ label, children, wide = false }) => (
    <div className={`${wide ? "u_col-12" : "u_col-4"} u_mb-10`}>
        <p className="u_font-12 u_color-font u_pb-2">{label}</p>
        <p className="u_font-14 u_fw-600 u_color-title">{children}</p>
    </div>
);

const EntryViewModal = ({ entry, typeOptions, onClose }) => {
    if (!entry) return null;

    const type = getKeyName(typeOptions, entry?.type);
    const currency = entry?.currency || 'INR';
    const isNegative = (entry?.amount ?? 0) < 0;
    const attachments = (entry?.attachments || []).filter(a => a?.url);
    const activity = entry?.activity || [];

    // deleting reverses the entry's (final) amount — reversal impact + reason
    const deleteRows = (act) => [
        <React.Fragment>Entry reversed<Impact delta={-(Number(entry?.amount) || 0)} currency={currency} /></React.Fragment>,
        <React.Fragment>Reason: {act?.reason || entry?.deleteReason || '-'}</React.Fragment>,
    ];

    return (
        <UModal open onClose={onClose} maxWidth={560} header={<h4>Wallet Entry</h4>} footer={''}>
            <div className="u_p-20">

                {entry?.isDeleted && (
                    <div className="u_bg-red-1 u_radius-4 u_p-10 u_mb-15">
                        <p className="u_font-12 u_fw-700 u_color-red">
                            Deleted{entry?.deletedByInfo ? ` by ${getName(entry.deletedByInfo)}` : ''}{entry?.deletedAt ? ` · ${moment(entry.deletedAt).format(FORMAT.DATE_TIME)}` : ''} — amount reversed from the wallet.
                        </p>
                        {entry?.deleteReason && <p className="u_font-12 u_color-red u_pt-2">Reason: {entry.deleteReason}</p>}
                    </div>
                )}

                {/* summary */}
                <div className="u_flex u_content-between u_align-center u_pb-15 u_bb-light">
                    <div className="u_flex u_flex-col">
                        <span className={`u_fw-700 u_font-18 ${isNegative ? "u_color-red" : "u_color-green"}`}>
                            {!isNegative ? "+" : "-"}{money(entry?.amount, currency)}
                        </span>
                        <span className="u_font-12 u_color-font u_pt-2">
                            {entry?.createdAt ? moment(entry.createdAt).format(FORMAT.DATE_TIME) : '-'}
                        </span>
                    </div>
                    <div className="u_flex u_flex-col u_align-end">
                        <UTags className="u_ib" color={type?.color} title={type?.label || '-'} />
                        <span className="u_font-12 u_color-font u_pt-5">
                            Balance After : <span className="u_fw-600 u_color-title">{numberWithComaToFixed(entry?.balanceAfter ?? 0, currency)}</span>
                        </span>
                    </div>
                </div>

                {/* details */}
                <div className="u_row u_pt-15">
                    <Detail label="Currency">{currency}</Detail>
                    <Detail label="Created By">{entry?.createdByInfo ? getName(entry.createdByInfo) : '-'}</Detail>
                    <Detail label="Reference">{entry?.reference || '-'}</Detail>
                    {entry?.note && <Detail label="Note" wide>{entry.note}</Detail>}
                </div>

                {/* attachments — shared read-only thumbs, click opens the common viewer */}
                {!!attachments.length && (
                    <div className="u_pb-15 u_bb-light">
                        <p className="u_font-12 u_color-font u_pb-5">Attachments</p>
                        <AttachmentThumbs attachments={attachments} />
                    </div>
                )}

                {/* activity — one compact line per event: what · who · when */}
                <div className="u_pt-15">
                    <p className="u_font-12 u_fw-700 u_color-title u_pb-10">Activity</p>
                    <div className="u_pl-10 u_bl-light">
                        <ActivityItem meta={ACTIVITY_META.created} byInfo={entry?.createdByInfo} at={entry?.createdAt} />
                        {activity.map((act, i) => (
                            <ActivityItem key={`act-${i}`} meta={ACTIVITY_META[act?.action] || ACTIVITY_META.updated} byInfo={act?.byInfo} at={act?.at}
                                rows={act?.action === 'deleted' ? deleteRows(act) : changeRows(act, currency)} />
                        ))}
                    </div>
                </div>
            </div>
        </UModal>
    );
};

export default EntryViewModal;
