import React from 'react';
import * as Icon from 'ubs-icons';
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UButton from "ubs-framework/v2/UButton";
import UTags from "ubs-framework/v2/UTags";
import UAvatar from "ubs-framework/v2/UAvatar";
import { COLOR } from "ubs-framework/v2/common/constant";

const show = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : v);

const statusColor = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "active") return COLOR.u_green;
    if (s.includes("cancel")) return COLOR.u_red;
    return COLOR.u_orange;
};

const Fact = ({ label, children, col = 4, tone }) => (
    <div className={`u_col-${col} u_mb-10`}>
        <p className="u_font-12 u_color-font u_mb-5">{label}</p>
        <div className={`u_font-14 u_fw-600 u_word-break-word ${tone || "u_color-title"}`}>{children}</div>
    </div>
);

const GstinVerifyModal = ({ result, changes, formatDate, formatDateTime, onUse, onClose }) => {
    const d = result?.data || {};
    const decoded = result?.decoded || {};
    const fetchedAt = result?.verification?.sourceFetchedAt;
    const checkedAt = result?.verification?.verifiedAt;
    const inactive = !!d.status && String(d.status).toLowerCase() !== "active";
    const list = changes || [];
    const nature = (d.businessNature || []).filter(Boolean);
    const tradeDiffers = d.tradeName && String(d.tradeName).trim().toLowerCase() !== String(d.legalName || "").trim().toLowerCase();
    const recordLine = [fetchedAt && `Portal record dated ${formatDate(fetchedAt)}`, checkedAt && `checked ${formatDateTime(checkedAt)}`].filter(Boolean).join(", ");

    return (
        <UModal open onClose={onClose} maxWidth={860}
            header={<div>
                <h4>GST portal details</h4>
                <p className="u_font-12 u_color-font u_mt-5">Official GSTN registration record for {show(d.gstin)}</p>
            </div>}
            footer={<div className="u_flex u_align-center u_content-between u_gap-15 u_px-20 u_py-10">
                <p className="u_font-12 u_color-font u_flex-1">Nothing is saved until you press Save.</p>
                <div className="u_flex u_align-center u_gap-10 u_flex-shrink">
                    <div className="u_minw-110 u_maxw-110"><UButton variant="white" title="Close" onClick={onClose}>Close</UButton></div>
                    <div className="u_minw-180 u_maxw-180"><UButton variant="blue" title="Use these details" onClick={onUse}>Use these details</UButton></div>
                </div>
            </div>}>
            <div className="u_px-20 u_py-15">
                <div className={`u_flex u_align-center u_gap-15 u_radius-8 u_px-15 u_py-10 u_mb-15 ${inactive ? "u_bg-red-1" : "u_bg-green-1"}`}>
                    <span className="u_flex u_flex-shrink">
                        {inactive ? <Icon.Warning fill={COLOR.u_red} size={24} /> : <Icon.Success size={26} />}
                    </span>
                    <div className="u_flex-1">
                        <p className="u_font-14 u_color-title u_fw-700">
                            {inactive ? `This GSTIN is ${d.status} on the GST portal` : "Registration found on the GST portal"}
                        </p>
                        <p className="u_font-12 u_color-font u_mt-5">
                            {inactive ? "Do not charge GST to a cancelled or suspended registration. Check with the customer before you use these details." : (recordLine || "Details come straight from the GSTN record for this GSTIN.")}
                        </p>
                        {inactive && recordLine && <p className="u_font-12 u_color-font u_mt-5">{recordLine}</p>}
                    </div>
                    {d.status && <UTags className="u_ib u_flex-shrink" color={statusColor(d.status)} title={d.status} showFullTitle />}
                </div>

                <div className="u_b-light u_radius-8 u_overflow-hidden u_mb-15">
                    <div className="u_bg-thead u_bb-light u_px-15 u_py-10 u_flex u_align-center u_content-between u_gap-20">
                        <div className="u_flex u_align-center u_gap-10 u_flex-1">
                            <UAvatar name={d.legalName || d.gstin || "-"} width={36} />
                            <div className="u_flex-1">
                                <h5 className="u_word-break-word">{show(d.legalName)}</h5>
                                <p className="u_font-12 u_color-font u_mt-5">{tradeDiffers ? `Trade name: ${d.tradeName}` : "Trade name is the same as the legal name"}</p>
                            </div>
                        </div>
                        <div className="u_bg-white u_b-light u_radius-8 u_px-15 u_py-5 u_flex-shrink">
                            <p className="u_font-12 u_color-font">GSTIN</p>
                            <p className="u_font-14 u_color-title u_fw-700">{show(d.gstin)}</p>
                        </div>
                    </div>
                    <div className="u_px-15 u_pt-10">
                        <div className="u_row">
                            <Fact label="PAN">{show(decoded.pan)}</Fact>
                            <Fact label="State">{decoded.stateName ? `${decoded.stateCode} - ${decoded.stateName}` : "-"}</Fact>
                            <Fact label="Taxpayer type">{show(d.taxpayerType)}</Fact>
                            <Fact label="Constitution">{show(d.constitution)}</Fact>
                            <Fact label="Registered on">{show(d.registeredOn)}</Fact>
                            <Fact label="Cancelled on" tone={d.cancelledOn ? "u_color-red" : ""}>{show(d.cancelledOn)}</Fact>
                            {nature.length > 0 && (
                                <div className="u_col-12 u_mb-10">
                                    <p className="u_font-12 u_color-font u_mb-5">Nature of business</p>
                                    <div className="u_flex u_align-center u_gap-10 u_flex-wrap">
                                        {nature.map(n => <UTags key={n} className="u_ib" color={COLOR.u_blue} title={n} showFullTitle />)}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="u_b-light u_radius-8 u_px-15 u_py-10 u_mb-15 u_flex u_align-start u_gap-10">
                    <span className="u_flex u_align-center u_content-center u_round-radius u_bg-blue-1 u_p-5 u_flex-shrink">
                        <Icon.Location fill={COLOR.u_blue} size={16} />
                    </span>
                    <div className="u_flex-1">
                        <p className="u_font-12 u_color-font u_mb-5">Principal place of business</p>
                        <p className="u_font-14 u_color-title u_fw-600 u_word-break-word">{show(d.address)}</p>
                        {(d.stateJurisdiction || d.centreJurisdiction) && (
                            <div className="u_bt-light u_mt-10 u_pt-10">
                                {d.stateJurisdiction && <p className="u_font-12 u_color-font u_mb-5">State jurisdiction: <span className="u_color-title">{d.stateJurisdiction}</span></p>}
                                {d.centreJurisdiction && <p className="u_font-12 u_color-font">Centre jurisdiction: <span className="u_color-title">{d.centreJurisdiction}</span></p>}
                            </div>
                        )}
                    </div>
                </div>

                <div className="u_b-light u_radius-8 u_overflow-hidden">
                    <div className="u_bg-thead u_bb-light u_px-15 u_py-10 u_flex u_align-center u_content-between u_gap-15">
                        <div>
                            <h6>What changes in the form</h6>
                            <p className="u_font-12 u_color-font u_mt-5">{list.length ? `${list.length} ${list.length === 1 ? "field" : "fields"} will be filled from this record. Other fields stay as they are.` : "The form already matches this record."}</p>
                        </div>
                    </div>
                    {list.length ? (
                        <>
                            <div className="u_px-15 u_py-5 u_bb-light">
                                <div className="u_row">
                                    <p className="u_col-3 u_font-12 u_color-font">Field</p>
                                    <p className="u_col-4 u_font-12 u_color-font">In the form now</p>
                                    <p className="u_col-5 u_font-12 u_color-font">From the GST portal</p>
                                </div>
                            </div>
                            {list.map(c => (
                                <div key={c.path} className="u_px-15 u_py-5 u_bb-light">
                                    <div className="u_row u_align-center">
                                        <p className="u_col-3 u_font-14 u_color-font">{c.label}</p>
                                        <p className="u_col-4 u_font-14 u_color-font u_word-break-word">{c.current || "-"}</p>
                                        <div className="u_col-5 u_flex u_align-center u_gap-10">
                                            <span className="u_flex u_flex-shrink"><Icon.ArrowRightLine fill={COLOR.u_green} size={12} /></span>
                                            <span className="u_font-14 u_color-title u_fw-600 u_word-break-word">{c.shown}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {!list.some(c => c.path === "displayName") && (
                                <p className="u_font-12 u_color-font u_px-20 u_py-10">The billing name is kept as it is. It is only filled when empty.</p>
                            )}
                        </>
                    ) : (
                        <div className="u_flex u_align-center u_gap-10 u_px-20 u_py-15">
                            <Icon.CheckMarkFilled fill={COLOR.u_green} size={18} />
                            <p className="u_font-14 u_color-title">Nothing to change. The form already matches the portal.</p>
                        </div>
                    )}
                </div>
            </div>
        </UModal>
    );
};

export default GstinVerifyModal;
