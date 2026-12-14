import React from 'react';
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";
import UAvatar from "ubs-framework/v2/UAvatar";
import * as Icon from 'ubs-icons';
import { COLOR } from "ubs-framework/v2/common/constant";
import { copyToClipboard, showToastSuccess } from "ubs-framework/v2/common/function";
import { BILLING_MODE_SHORT, GST_TREATMENT, GST_TREATMENT_OPTIONS } from "./const";
import { contactFromView, contactName, phoneNumberPart, taxLine, toForm, verificationChip } from "./form";
import { Card, KeyValue } from "./sections/common";

const TONE_COLOR = { green: COLOR.u_green, red: COLOR.u_red, orange: COLOR.u_orange, grey: COLOR.u_font };
const dash = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : v);
const phoneText = (v) => (phoneNumberPart(v).replace(/[^0-9]/g, "") ? String(v).replace("-", " ") : "");

const telHref = (v) => `tel:${String(v || "").replace(/[^0-9+]/g, "")}`;

const CopyButton = ({ value, what }) => (value ? (
    <UPopup params={{ className: "u_tooltip" }} desc={<span>{`Copy ${what}`}</span>}>
        <span className="u_flex u_cp u_flex-shrink" aria-label={`Copy ${what}`} onClick={() => { copyToClipboard(String(value)); showToastSuccess(`${what.charAt(0).toUpperCase()}${what.slice(1)} copied`); }}>
            <Icon.Copy fill={COLOR.u_blue} size={14} />
        </span>
    </UPopup>
) : null);

const ContactLine = ({ icon, label, href, value, copyWhat }) => (
    <div className="u_flex u_align-center u_gap-10 u_mt-5">
        <span className="u_flex u_flex-shrink">{icon}</span>
        {label && <span className="u_font-12 u_color-font u_minw-50 u_maxw-50">{label}</span>}
        <a className="u_font-14 u_color-blue u_word-break-word" href={href}>{value}</a>
        {copyWhat && <CopyButton value={value} what={copyWhat} />}
    </div>
);

const RuleRow = ({ label, desc, children, last }) => (
    <div className={`u_flex u_align-start u_content-between u_gap-20 u_py-10 ${last ? "" : "u_bb-light"}`}>
        <div className="u_flex-1">
            <p className="u_font-14 u_color-title">{label}</p>
            {desc && <p className="u_font-12 u_color-font u_mt-5">{desc}</p>}
        </div>
        <div className="u_flex-shrink u_text-right u_maxw-260">{children}</div>
    </div>
);

const ContactRow = ({ c, primary, last }) => {
    const name = contactName(c) || c.email;
    const work = phoneText(c.workPhone);
    const mobile = phoneText(c.mobile);
    return (
        <div className={`u_flex u_align-start u_gap-15 u_py-15 ${last ? "" : "u_bb-light"}`}>
            <UAvatar name={name} width={36} />
            <div className="u_flex-1">
                <div className="u_flex u_align-center u_gap-10 u_flex-wrap">
                    <span className="u_font-14 u_color-title u_fw-600">{name}</span>
                    {primary && <UTags className="u_ib" color={COLOR.u_blue} title="Primary" />}
                    {c.receivesInvoice !== false ? <UTags className="u_ib" color={COLOR.u_green} title="Gets invoices" /> : <UTags className="u_ib" color={COLOR.u_font} title="No invoice mails" showFullTitle />}
                </div>
                {c.designation && <p className="u_font-12 u_color-font u_mt-5">{c.designation}</p>}
                {c.email && <ContactLine icon={<Icon.Mail fill={COLOR.u_font} size={14} />} href={`mailto:${c.email}`} value={c.email} copyWhat="email" />}
                {work && <ContactLine icon={<Icon.Mobile fill={COLOR.u_font} size={14} />} label="Work" href={telHref(c.workPhone)} value={work} />}
                {mobile && <ContactLine icon={<Icon.Mobile fill={COLOR.u_font} size={14} />} label="Mobile" href={telHref(c.mobile)} value={mobile} />}
            </div>
        </div>
    );
};

const yesNoText = (v) => (v === true ? "Yes" : v === false ? "No" : "-");

const ClassificationCards = ({ classification }) => {
    const c = classification || {};
    const p = c.companyProfile || {};
    const listed = p.isListed === true ? (p.stockTicker || "Yes") : yesNoText(p.isListed);
    return (
        <>
            <div className="u_col-6 u_flex u_direction-column">
                <Card fill title="Classification" desc="How we segment this customer. Not shown on invoices.">
                    <div className="u_row">
                        <KeyValue label="Industry">{dash(c.industry?.name)}</KeyValue>
                        <KeyValue label="Business category">{dash(c.businessCategory?.name)}</KeyValue>
                        <KeyValue label="Company classification">{dash(c.companyClassification?.name)}</KeyValue>
                        <KeyValue label="Business model">{dash(c.businessModel?.name)}</KeyValue>
                        <KeyValue label="Secondary business model">{dash(c.secondaryBusinessModel?.name)}</KeyValue>
                    </div>
                </Card>
            </div>
            <div className="u_col-6 u_flex u_direction-column">
                <Card fill title="Company profile" desc="Legal entity and research facts about this customer.">
                    <div className="u_row">
                        <KeyValue label="Entity type">{dash(c.entityType?.name)}</KeyValue>
                        <KeyValue label="Listed on stock market">{listed}</KeyValue>
                        <KeyValue label="Shark Tank India">{yesNoText(p.isSharkTank)}</KeyValue>
                        {p.isSharkTank === true && p.sharkTankDetail && <KeyValue label="Shark Tank detail" col={12}>{p.sharkTankDetail}</KeyValue>}
                    </div>
                    <div className="u_bt-light u_pt-15">
                        <p className="u_font-12 u_color-font u_mb-5">Research notes</p>
                        {p.researchNotes
                            ? <div className="u_bg-thead u_radius-8 u_px-15 u_py-10 u_maxh-150 u_overflow-auto"><p className="u_font-14 u_color-title u_ws-pre-line u_word-break-word">{p.researchNotes}</p></div>
                            : <p className="u_font-14 u_color-font">No research notes.</p>}
                    </div>
                </Card>
            </div>
        </>
    );
};

const BillingDetailView = ({ view, isCompany, billingMode, isNonEssEnabled, classification, countries, states, formatDate }) => {
    const d = view?.detail || {};
    const a = d.billingAddress || {};
    const treatment = GST_TREATMENT_OPTIONS.find(o => o.value === d.gstTreatment)?.label;
    const countryName = (countries || []).find(c => String(c._id) === String(a.countryId))?.name || "";
    const stateName = (states || []).find(s => String(s._id) === String(a.stateId))?.name || "";
    const streets = [a.address1, a.address2].map(v => String(v || "").trim()).filter(Boolean);
    const hasAddress = streets.length > 0 || [a.city, a.zip, stateName, countryName].some(v => String(v || "").trim());
    const contacts = (d.contacts || []).map((c, i) => contactFromView(c, `v${i}`));
    const primary = contacts.find(c => c.isPrimary);
    const others = contacts.filter(c => !c.isPrimary);
    const invoiceEmails = [...new Set(contacts.filter(c => c.receivesInvoice !== false && c.email).map(c => c.email))];
    const chip = d.gstin ? verificationChip({ form: toForm(view), savedDetail: d, pendingVerification: null, formatDate }) : null;
    const tagEl = chip && <UTags className="u_ib" color={TONE_COLOR[chip.tone]} title={chip.text} showFullTitle />;
    const line = taxLine(view?.tax, false).replace("Tax on invoices: ", "");
    const fullAddress = [...streets, [a.city, [stateName, a.zip].filter(Boolean).join(" ")].filter(Boolean).join(", "), countryName].map(v => String(v || "").trim()).filter(Boolean).join(", ");

    return (
        <>
            <div className="u_bg-white u_b-light u_radius-8 u_mb-20 u_p-20 u_flex u_align-center u_content-between u_gap-20 u_flex-wrap">
                <div className="u_flex u_align-center u_gap-15">
                    <UAvatar name={d.legalName || "-"} width={52} />
                    <div>
                        <div className="u_flex u_align-center u_gap-10">
                            <h4>{dash(d.legalName)}</h4>
                            <CopyButton value={d.legalName} what="legal name" />
                        </div>
                        <p className="u_font-14 u_color-font u_mt-5">{d.displayName && d.displayName !== d.legalName ? `Bills as ${d.displayName}` : "Billing name is the legal name"}</p>
                        <div className="u_flex u_align-center u_gap-10 u_mt-10 u_flex-wrap">
                            {treatment && <UTags className="u_ib" color={COLOR.u_purple} title={treatment} showFullTitle />}
                            {d.currency?.code && <UTags className="u_ib" color={COLOR.u_font} title={d.currency.code} />}
                            {isCompany && <UTags className="u_ib" color={COLOR.u_blue} title={BILLING_MODE_SHORT[billingMode] || BILLING_MODE_SHORT[1]} />}
                        </div>
                    </div>
                </div>
                <div className="u_bg-blue-1 u_radius-8 u_px-20 u_py-15 u_minw-240">
                    <p className="u_font-12 u_color-font">Tax on invoices</p>
                    <p className="u_font-16 u_color-title u_fw-700 u_mt-5">{dash(line)}</p>
                </div>
            </div>

            <div className="u_row">
                <div className="u_col-6 u_flex u_direction-column">
                    <Card fill title="GST and tax" desc="How this customer is taxed on our invoices.">
                        <div className="u_row">
                            <KeyValue label="GST treatment">{dash(treatment)}</KeyValue>
                            <KeyValue label="PAN"><div className="u_flex u_align-center u_gap-10"><span>{dash(d.pan)}</span><CopyButton value={d.pan} what="PAN" /></div></KeyValue>
                            {d.gstin && (
                                <KeyValue label="GSTIN" col={12}>
                                    <div className="u_flex u_align-center u_gap-10 u_flex-wrap">
                                        <span>{d.gstin}</span>
                                        <CopyButton value={d.gstin} what="GSTIN" />
                                        {chip && (chip.tooltip ? <UPopup params={{ className: "u_tooltip" }} desc={<span>{chip.tooltip}</span>}>{tagEl}</UPopup> : tagEl)}
                                    </div>
                                </KeyValue>
                            )}
                            {d.gstTreatment !== GST_TREATMENT.OVERSEAS && <KeyValue label="Place of supply">{dash(d.placeOfSupply?.stateName)}</KeyValue>}
                            <KeyValue label="Currency">{dash([d.currency?.code, d.currency?.country && `(${d.currency.country})`].filter(Boolean).join(" "))}</KeyValue>
                        </div>
                    </Card>
                </div>
                <div className="u_col-6 u_flex u_direction-column">
                    <Card fill title="Billing address" desc="Printed in the bill-to block of our invoices." right={hasAddress ? <CopyButton value={fullAddress} what="address" /> : null}>
                        {hasAddress ? (
                            <div className="u_row">
                                <KeyValue label="Street" col={12}>
                                    {streets.length ? streets.map((l, i) => <p key={i} className="u_font-14 u_color-title">{l}</p>) : "-"}
                                </KeyValue>
                                <KeyValue label="Country">{dash(countryName)}</KeyValue>
                                <KeyValue label="State">{dash(stateName)}</KeyValue>
                                <KeyValue label="City">{dash(a.city)}</KeyValue>
                                <KeyValue label="PIN code">{dash(a.zip)}</KeyValue>
                                {a.attention && <KeyValue label="Attention" col={12}>{a.attention}</KeyValue>}
                            </div>
                        ) : <p className="u_font-14 u_color-font">No billing address yet.</p>}
                    </Card>
                </div>
                <div className="u_col-6 u_flex u_direction-column">
                    <Card fill title={contacts.length ? `Contacts (${contacts.length})` : "Contacts"} desc={isCompany ? "Proforma invoice mails go to contacts with Gets invoices (the owner when none)." : "Billing mails use the company profile's contacts."}>
                        {contacts.length ? (
                            <>
                                {primary && <ContactRow c={primary} primary last={!others.length} />}
                                {others.map((c, i) => <ContactRow key={c.id} c={c} last={i === others.length - 1} />)}
                            </>
                        ) : (
                            <div className="u_flex u_align-center u_gap-15">
                                <span className="u_flex u_align-center u_content-center u_round-radius u_bg-blue-1 u_p-10 u_flex-shrink"><Icon.MultiUser fill={COLOR.u_blue} size={18} /></span>
                                <div>
                                    <p className="u_font-14 u_color-title u_fw-600">No billing contacts yet</p>
                                    <p className="u_font-12 u_color-font u_mt-5">Until one is added, invoice mails go to the company owner.</p>
                                </div>
                            </div>
                        )}
                    </Card>
                </div>
                <div className="u_col-6 u_flex u_direction-column">
                    <Card fill title="Billing rules" desc="Extra rules applied when invoices are created.">
                        {isCompany && (
                            <RuleRow label="Billing scope" desc="Who invoices are billed to.">
                                <UTags className="u_ib" color={COLOR.u_blue} title={BILLING_MODE_SHORT[billingMode] || BILLING_MODE_SHORT[1]} />
                            </RuleRow>
                        )}
                        {isCompany && (
                            <RuleRow label="Non-ESS employees" desc="Users without ESS access counted in billable seats.">
                                <UTags className="u_ib" color={isNonEssEnabled ? COLOR.u_green : COLOR.u_font} title={isNonEssEnabled ? "Billed" : "Not billed"} />
                            </RuleRow>
                        )}
                        <RuleRow label="Round invoice totals" desc={d.rounding !== false ? "Totals are rounded to a whole amount, e.g. 1,234.56 becomes 1,235." : "Totals keep paise or cents, e.g. 1,234.56 stays 1,234.56."}>
                            <UTags className="u_ib" color={d.rounding !== false ? COLOR.u_green : COLOR.u_font} title={d.rounding !== false ? "Yes" : "No"} />
                        </RuleRow>
                        <RuleRow label="Proforma invoice mails" desc={isCompany ? (invoiceEmails.length ? "Sent to the contacts with Gets invoices." : "No contact has Gets invoices, so the company owner gets them.") : "Billing mails use the company profile's contacts."} last>
                            {isCompany && invoiceEmails.length
                                ? invoiceEmails.map(e => <p key={e} className="u_font-14 u_color-title u_word-break-word">{e}</p>)
                                : <p className="u_font-14 u_color-title">{isCompany ? "Company owner" : "Company profile"}</p>}
                        </RuleRow>
                        <div className="u_bt-light u_pt-15 u_mt-5">
                            <p className="u_font-12 u_color-font u_mb-5">Remarks (internal, never on invoices)</p>
                            {d.remarks
                                ? <div className="u_bg-thead u_radius-8 u_px-15 u_py-10 u_maxh-150 u_overflow-auto"><p className="u_font-14 u_color-title u_ws-pre-line u_word-break-word">{d.remarks}</p></div>
                                : <p className="u_font-14 u_color-font">No remarks.</p>}
                        </div>
                    </Card>
                </div>
                {isCompany && <ClassificationCards classification={classification} />}
            </div>
        </>
    );
};

export { ClassificationCards };
export default BillingDetailView;
