/**
 * Shared audit-trail building blocks (wallet ledger entries + payment links).
 * Hierarchy rule: the CHANGE is the primary line (14px dark, amounts bold,
 * balance impact colored); who + when is the secondary muted line.
 */
import React from 'react';
import { getName, numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import { FORMAT } from 'ubs-framework/v2/common/constant';
import moment from 'moment';

export const money = (value, currency) => numberWithComaToFixed(Math.abs(Number(value) || 0), currency);

// signed balance impact — green when money comes in, red when it goes out
export const Impact = ({ delta, currency }) => {
    if (!delta) return null;
    const positive = delta > 0;
    return <span className={`u_fw-600 ${positive ? 'u_color-green' : 'u_color-red'}`}> {positive ? '+' : '-'}{money(delta, currency)}</span>;
};

// meta = {label, icon: (props) => node, color, cls}; by:null renders as "System"
export const ActivityItem = ({ meta, byInfo, at, rows = [] }) => {
    const primaryRows = rows.length ? rows : [<span className={`u_fw-600 ${meta.cls}`}>{meta.label}</span>];
    return (
        <div className="u_flex u_pb-15">
            <span className="u_flex u_flex-shrink u_pt-2 u_mr-10">{meta.icon({ size: 13, fill: meta.color })}</span>
            <div className="u_flex u_flex-col">
                {primaryRows.map((row, i) => (
                    <p key={`r-${i}`} className="u_font-14 u_color-title">{row}</p>
                ))}
                <p className="u_font-12 u_color-font u_pt-2">
                    {meta.label} by <span className="u_fw-600">{byInfo ? getName(byInfo) : 'System'}</span> · {at ? moment(at).format(FORMAT.DATE_TIME) : 'time not recorded'}
                </p>
            </div>
        </div>
    );
};
