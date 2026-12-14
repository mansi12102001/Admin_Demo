import React from 'react';
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import {COLOR} from "ubs-framework/v2/common/constant";

// Tooltip splits the two failure modes so ops fix the right thing (re-fetch S3 vs re-trigger daily cron).
const PartialDataBadge = ({failures = [], cronGapDates = []}) => {
    const failureCount = Array.isArray(failures) ? failures.length : 0;
    const gapCount = Array.isArray(cronGapDates) ? cronGapDates.length : 0;
    const totalMissing = failureCount + gapCount;
    if (totalMissing === 0) return null;

    const tooltip = (
        <span>
            {totalMissing} day{totalMissing > 1 ? 's' : ''} missing
            {failureCount > 0 && (
                <>
                    <div className="u_small-font u_mt-5 u_text-bold">S3 fetch failed:</div>
                    {failures.slice(0, 5).map((f, i) => (
                        <div key={`f-${i}`} className="u_small-font">
                            {f?.date || f?.s3Key || '-'}
                        </div>
                    ))}
                    {failureCount > 5 && <div className="u_small-font">…and {failureCount - 5} more</div>}
                </>
            )}
            {gapCount > 0 && (
                <>
                    <div className="u_small-font u_mt-5 u_text-bold">Daily cron never ran:</div>
                    {cronGapDates.slice(0, 5).map((d, i) => (
                        <div key={`g-${i}`} className="u_small-font">{d}</div>
                    ))}
                    {gapCount > 5 && <div className="u_small-font">…and {gapCount - 5} more</div>}
                </>
            )}
        </span>
    );

    return (
        <UPopup params={{className: "u_tooltip"}} desc={tooltip}>
            <span className="u_ml-5 u_cp">
                <UTags title={`Partial (${totalMissing})`} color={COLOR.u_orange}/>
            </span>
        </UPopup>
    );
};

export default PartialDataBadge;
