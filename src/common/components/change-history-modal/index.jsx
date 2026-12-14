import React from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UAvatar from "ubs-framework/v2/UAvatar";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';

/**
 * Change-history modal (wallet billing settings, company billing card, billing details).
 * Events, newest first:
 *   { _id, at: Date|string, byInfo: {firstName,lastName,email}|null,
 *     changes: [{label, from, to} | {label, text}],   // formatted display strings
 *     headline?: string }                              // e.g. "Billing setting created (Manual)"
 * Layout: events grouped by day; each event is a card with WHO + WHEN on top and
 * the changes as aligned "field | before -> after" rows (or one text line).
 */
const actorName = (info) => info
    ? (`${info.firstName || ''} ${info.lastName || ''}`.trim() || info.email || 'Unknown')
    : 'Unknown';

const dayLabel = (at) => {
    if (!at) return 'Time not recorded';
    const d = moment(at);
    if (d.isSame(moment(), 'day')) return 'Today';
    if (d.isSame(moment().subtract(1, 'day'), 'day')) return 'Yesterday';
    return d.format('DD MMM YYYY');
};

const groupByDay = (events) => events.reduce((groups, event) => {
    const label = dayLabel(event.at);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.events.push(event);
    else groups.push({ label, events: [event] });
    return groups;
}, []);

const ChangeRow = ({ change }) => (
    <div className="u_row u_align-start u_py-5">
        <p className="u_col-3 u_font-12 u_color-font">{change.label}</p>
        {change.text !== undefined ? (
            <p className="u_col-9 u_font-14 u_color-title u_ws-pre-line u_word-break-word">{change.text}</p>
        ) : (
            <>
                <p className="u_col-4 u_font-14 u_color-font u_word-break-word">{change.from}</p>
                <span className="u_col-1 u_flex u_content-center u_pt-5"><Icon.ArrowRightLine fill={COLOR.u_green} size={12} /></span>
                <p className="u_col-4 u_font-14 u_color-title u_fw-600 u_word-break-word">{change.to}</p>
            </>
        )}
    </div>
);

const ChangeHistoryModal = ({ open, title, loading, events, emptyText, onClose }) => {
    if (!open) return null;

    return (
        <UModal open onClose={onClose} maxWidth={820} header={<h4>{title}</h4>} footer={''}>
            <div className="u_px-20 u_pb-20">
                {loading && <div className="u_pt-20"><TSkeleton /></div>}

                {!loading && !events.length && (
                    <div className="u_flex u_direction-column u_align-center u_py-30">
                        <span className="u_flex u_align-center u_content-center u_round-radius u_bg-blue-1 u_p-10"><Icon.History fill={COLOR.u_blue} size={20} /></span>
                        <p className="u_font-14 u_color-font u_mt-10 u_text-center">{emptyText}</p>
                    </div>
                )}

                {!loading && groupByDay(events).map(group => (
                    <div key={group.label}>
                        <p className="u_font-12 u_fw-600 u_color-font u_pt-20 u_pb-10">{group.label}</p>
                        {group.events.map(event => {
                            const who = actorName(event.byInfo);
                            const count = (event.changes || []).length;
                            return (
                                <div key={event._id} className="u_b-light u_radius-8 u_mb-10">
                                    <div className="u_flex u_align-center u_content-between u_gap-15 u_bg-thead u_bb-light u_radius-top-8 u_px-15 u_py-10">
                                        <div className="u_flex u_align-center u_gap-10">
                                            <UAvatar name={who} width={28} />
                                            <p className="u_font-14 u_color-title u_fw-600">{who}</p>
                                            {count > 0 && <p className="u_font-12 u_color-font">{`${count} ${count === 1 ? 'change' : 'changes'}`}</p>}
                                        </div>
                                        <p className="u_font-12 u_color-font u_flex-shrink">{event.at ? moment(event.at).format('hh:mm A') : ''}</p>
                                    </div>
                                    <div className="u_px-15 u_py-10">
                                        {event.headline && <p className="u_font-14 u_color-title u_fw-600 u_pb-5">{event.headline}</p>}
                                        {(event.changes || []).map((change, i) => <ChangeRow key={i} change={change} />)}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </UModal>
    );
};

ChangeHistoryModal.propTypes = {
    open: PropTypes.bool,
    title: PropTypes.string,
    loading: PropTypes.bool,
    events: PropTypes.array,
    emptyText: PropTypes.string,
    onClose: PropTypes.func,
};

ChangeHistoryModal.defaultProps = {
    open: false,
    title: "Change History",
    loading: false,
    events: [],
    emptyText: "No changes recorded yet.",
    onClose: () => { },
};

export default ChangeHistoryModal;
