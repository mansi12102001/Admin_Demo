import React, { useEffect, useRef } from 'react';
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import { notificationToast } from "ubs-framework/v2/common/function";
import { COLOR } from "ubs-framework/v2/common/constant";

const MAX_FILES = 3;
const MAX_FILE_MB = 3;
const ACCEPT = ".png, .jpg, .jpeg, .pdf";

/**
 * Project-standard attachment picker (same UI as credit-requests):
 * image thumbnails + PDF tiles, hover-delete, `u_attach-more` add tile.
 * `files` = [{ fileObj, url, isPdf }]
 */
const AttachmentPicker = ({ files = [], setFiles, existingCount = 0, disabled = false, label = 'Attachment', tooltipText = null, asterisk = false }) => {
    const inputRef = useRef(null);
    const maxNew = MAX_FILES - existingCount;

    const urlsRef = useRef([]);
    urlsRef.current = files.map(f => f?.url).filter(Boolean);
    useEffect(() => () => urlsRef.current.forEach(u => URL.revokeObjectURL(u)), []); // free previews on unmount

    const removeAt = (index) => {
        const removed = files[index];
        if (removed?.url) URL.revokeObjectURL(removed.url);
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSelect = (fileList) => {
        const selected = Array.from(fileList || []);
        if (!selected.length) return;

        if (existingCount + files.length + selected.length > MAX_FILES) {
            notificationToast("error", "Attachment limit", `You can attach maximum ${MAX_FILES} files${existingCount ? ` (${existingCount} already attached)` : ''}.`);
            return;
        }

        const tooBig = selected.find(f => f.size / 1024 / 1024 > MAX_FILE_MB);
        if (tooBig) {
            notificationToast("error", "File too large", `"${tooBig.name}" is over ${MAX_FILE_MB}MB — each file must be smaller than ${MAX_FILE_MB}MB.`);
            return;
        }

        const unsupported = selected.find(f => !/\.(png|jpe?g|pdf)$/i.test(f.name));
        if (unsupported) {
            notificationToast("error", "Unsupported file", `"${unsupported.name}" is not supported — only PNG, JPG and PDF files are allowed.`);
            return;
        }

        setFiles(prev => [...prev, ...selected.map(f => ({
            fileObj: f,
            url: URL.createObjectURL(f),
            isPdf: /\.pdf$/i.test(f.name),
        }))]);
        if (inputRef.current) inputRef.current.value = "";
    };

    return (
        <div className="u_col-12">
            <div className="u_mb-10 u_flex-align">
                <p className="u_pr-10 u_small-font u_color-title">{label}{asterisk && <span className="u_color-red"> *</span>}</p>
                <UPopup inModal
                    params={{ className: "u_tooltip", on: ['hover', 'click'] }}
                    desc={<span>{tooltipText || <>Optional — up to {MAX_FILES} files (PNG, JPG or PDF), max {MAX_FILE_MB}MB each.{existingCount ? ` ${existingCount} already attached.` : ''}</>}</span>}
                >
                    <span className="u_cp u_flex"><Icon.InfoTooltip fill={COLOR.u_icon_bg} size={14} /></span>
                </UPopup>
            </div>
            <div className="u_flex u_align-center">
                {files.map((data, index) => (
                    <div className="u_release-img-inner u_cp" key={`${data?.fileObj?.name}-${index}`}
                        onClick={() => !disabled && removeAt(index)}>
                        <div className="u_img u_ib">
                            {data?.isPdf
                                ? <span className="u_img-inner u_flex u_align-center u_content-center" style={{ height: "60px", width: "80px" }}>
                                    <Icon.PDF size={40} fill={COLOR.u_red} />
                                </span>
                                : <img src={data?.url} alt="" style={{ height: "60px", width: "80px" }} className="u_img-inner" />}
                            <span className="u_img-option"><Icon.Delete size={16} fill="#FFFFFF" /></span>
                        </div>
                    </div>
                ))}
                {files.length < maxNew && !disabled && (
                    <div className="u_attach-more">
                        <input type='file' className="u_attach-more-input u_cp" title=""
                            ref={inputRef}
                            onClick={(e) => e.target.value = ""}
                            accept={ACCEPT}
                            autoComplete="off" multiple={true}
                            onChange={(e) => handleSelect(e.target.files)} />
                        <div className="u_file-attachment-btn u_m-auto u_cp">
                            <Icon.Plus size={24} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttachmentPicker;
