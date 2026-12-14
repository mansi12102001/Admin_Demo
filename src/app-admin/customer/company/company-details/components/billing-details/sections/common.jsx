import React from 'react';
import FieldHelp from "../../../../../../../common/components/field-help";

const MENU_STYLES = { menuPortal: (base) => ({ ...base, zIndex: 100001 }) };
const closeOnOuterScroll = (e) => !(e?.target instanceof Element && e.target.closest(".u_select__menu"));

export const portalMenu = () => ({ menuPortalTarget: document.body, menuPosition: "fixed", menuPlacement: "auto", maxMenuHeight: 240, closeMenuOnScroll: closeOnOuterScroll, styles: MENU_STYLES });

export const FieldError = ({ message }) => (message ? <div className="u_color-red u_font-12 u_mt-5">{message}</div> : null);

export const FieldHint = ({ message, tone }) => (message ? <div className={`${tone === "warn" ? "u_color-orange" : "u_color-font"} u_font-12 u_mt-5`}>{message}</div> : null);

export const Card = ({ title, desc, right, help, children, bodyClass, fill }) => (
    <div className={`u_bg-white u_b-light u_radius-8 u_mb-20 ${fill ? "u_flex-1" : ""}`}>
        {title && (
            <div className="u_bg-thead u_bb-light u_radius-top-8 u_px-20 u_py-15 u_flex u_align-center u_content-between u_gap-15">
                <div className="u_flex-1">
                    <div className="u_flex u_align-center u_gap-4">
                        <h5>{title}</h5>
                        {help && <FieldHelp desc={help} />}
                    </div>
                    {desc && <p className="u_font-12 u_color-font u_mt-5">{desc}</p>}
                </div>
                {right}
            </div>
        )}
        <div className={bodyClass ?? "u_p-20"}>{children}</div>
    </div>
);

export const Field = ({ col = 4, error, hint, hintTone, help, children }) => (
    <div className={`u_col-${col} u_mb-20`}>
        <div className="u_flex u_align-center u_gap-4">
            <div className="u_flex-1">{children}</div>
            {help && <FieldHelp desc={help} />}
        </div>
        <FieldError message={error} />
        {!error && <FieldHint message={hint} tone={hintTone} />}
    </div>
);

export const SubHeading = ({ children }) => <h6 className="u_mb-15 u_color-title">{children}</h6>;

export const KeyValue = ({ label, col = 6, children }) => (
    <div className={`u_col-${col} u_mb-20`}>
        <p className="u_font-12 u_color-font u_mb-5">{label}</p>
        <div className="u_font-14 u_color-title u_word-break-word">{children}</div>
    </div>
);
