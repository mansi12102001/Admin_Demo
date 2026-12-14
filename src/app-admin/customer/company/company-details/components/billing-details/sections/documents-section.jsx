import React, { useEffect, useRef, useState } from 'react';
import { useDispatch } from "react-redux";
import useUAlert from "ubs-framework/v2/UAlert";
import UPopup from "ubs-framework/v2/UPopup";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";
import { downloadFile, showToastSuccess } from "ubs-framework/v2/common/function";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from 'ubs-icons';
import { constant } from "../../../../../../../common/constant";
import { billingDetailDocumentDelete, billingDetailDocumentUpload } from "../../../../../../../store/action/billing-detail";
import { DOCUMENT_EXTENSIONS, DOCUMENT_MAX_MB, DOCUMENT_MAX_PER_UPLOAD, DOCUMENT_UPLOAD_FIELD } from "../const";

const ACCEPT = DOCUMENT_EXTENSIONS.map(e => `.${e}`).join(",");
const extOf = (name) => String(name || "").split(".").pop().toLowerCase();
const fileNameOf = (key) => String(key || "").split("/").pop() || "Document";
const linkOf = (key) => (/^https?:\/\//i.test(String(key || "")) ? key : `${constant.S3_URL}${key}`);
const plain = (text) => String(text || "").replace(/[<>&"]/g, "");
const previewFileOf = (key) => ({ _id: key, url: linkOf(key), fileName: fileNameOf(key), ext: extOf(fileNameOf(key)) });

function fileIcon(name) {
    const ext = extOf(name);
    if (ext === "pdf") return <Icon.PDF fill={COLOR.u_red} size={22} />;
    if (["xls", "xlsx", "csv"].includes(ext)) return <Icon.ExcelFile fill={COLOR.u_green} size={22} />;
    return <Icon.DocumentLine fill={COLOR.u_blue} size={22} />;
}

function selectionError(files) {
    if (files.length > DOCUMENT_MAX_PER_UPLOAD) return `Choose up to ${DOCUMENT_MAX_PER_UPLOAD} files at a time.`;
    const badType = files.find(f => !DOCUMENT_EXTENSIONS.includes(extOf(f.name)));
    if (badType) return `"${badType.name}" is not allowed. Upload PDF, images, Word, Excel or CSV files.`;
    const tooBig = files.find(f => f.size > DOCUMENT_MAX_MB * 1024 * 1024);
    if (tooBig) return `"${tooBig.name}" is over ${DOCUMENT_MAX_MB} MB.`;
    const empty = files.find(f => !f.size);
    if (empty) return `"${empty.name}" is empty.`;
    return "";
}

const DocumentsSection = ({ dbId, subCompanyId = null, documents = [], hasRecord = false, canEdit = false, readOnly = false, profileTitle = "", onChange }) => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const inputRef = useRef(null);
    const [uploading, setUploading] = useState(0);
    const [actionError, setActionError] = useState("");
    const [removingKey, setRemovingKey] = useState(null);
    const [preview, setPreview] = useState(null);
    const editable = canEdit && !readOnly;
    const list = [...(Array.isArray(documents) ? documents : [])].reverse();

    useEffect(() => { setActionError(""); }, [dbId, subCompanyId]);

    const openPreview = (index) => setPreview({ files: list.map(previewFileOf), index });

    const saved = (requestDbId, profileId, res) => {
        if (typeof onChange === "function") onChange({ dbId: requestDbId, subCompanyId: profileId, documents: Array.isArray(res?.result?.documents) ? res.result.documents : [] });
    };

    const upload = (fileList) => {
        const files = Array.from(fileList || []);
        if (inputRef.current) inputRef.current.value = "";
        if (!files.length || uploading) return;
        const problem = selectionError(files);
        setActionError(problem);
        if (problem) return;
        const profileId = subCompanyId || null;
        const requestDbId = dbId;
        let added = 0;
        let firstError = "";
        const sendAt = (i) => {
            if (i >= files.length) {
                setUploading(0);
                if (added) showToastSuccess(added === 1 ? "Document added" : `${added} documents added`);
                if (firstError) setActionError(firstError);
                return;
            }
            setUploading(files.length - i);
            const formData = new FormData();
            formData.append("dbId", String(requestDbId));
            if (profileId) formData.append("subCompanyId", String(profileId));
            formData.append(DOCUMENT_UPLOAD_FIELD, files[i]);
            dispatch(billingDetailDocumentUpload(formData, (res) => {
                if (res?.statusCode === 200) {
                    added += 1;
                    saved(requestDbId, profileId, res);
                } else if (!firstError) {
                    firstError = `"${files[i].name}" was not added: ${res?.message || res?.error || "please try again."}`;
                }
                sendAt(i + 1);
            }));
        };
        sendAt(0);
    };

    const remove = (key) => {
        const profileId = subCompanyId || null;
        const requestDbId = dbId;
        alert.show({
            title: "Remove this document?",
            description: `<h6>${plain(fileNameOf(key))} will be removed from ${plain(profileTitle || "this billing profile")} and the file will be deleted. The removal is recorded in history.</h6>`,
            icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill={COLOR.u_red} size={30} /></span>,
            close: "Keep",
            submit: "Remove",
            onSubmit: () => {
                setRemovingKey(key);
                setActionError("");
                dispatch(billingDetailDocumentDelete({ dbId, subCompanyId: profileId, url: key }, (res) => {
                    setRemovingKey(null);
                    if (res?.statusCode === 200) {
                        saved(requestDbId, profileId, res);
                        showToastSuccess("Document removed");
                    } else {
                        setActionError(res?.message || res?.error || "Could not remove the document. Please try again.");
                    }
                }));
            },
        });
    };

    return (
        <div className={readOnly ? "" : "u_p-20"}>
            <div className="u_flex u_align-center u_content-between u_gap-15 u_mb-15">
                <div>
                    <h6>Documents</h6>
                    <p className="u_font-12 u_color-font u_mt-5">Billing files for this profile, such as agreements, GST certificates or payment proofs. {editable && hasRecord ? "A file is saved as soon as you add it." : ""}</p>
                </div>
                {editable && hasRecord && (
                    <div className="u_attach-more u_flex-shrink">
                        <input type="file" className="u_attach-more-input u_cp" title="" ref={inputRef} accept={ACCEPT} multiple disabled={!!uploading} onChange={e => upload(e.target.files)} />
                        <div className="u_file-attachment-btn u_m-auto u_cp">
                            <Icon.Plus size={24} />
                        </div>
                    </div>
                )}
            </div>
            {editable && hasRecord && <p className="u_font-12 u_color-font u_mb-10">PDF, images, Word, Excel or CSV. Up to {DOCUMENT_MAX_MB} MB each, {DOCUMENT_MAX_PER_UPLOAD} at a time.</p>}
            {editable && !hasRecord && <p className="u_font-14 u_color-font u_bg-thead u_radius-8 u_px-15 u_py-10 u_mb-10">Save the billing details for this profile first, then you can add documents.</p>}
            {!!uploading && <p className="u_font-12 u_color-blue u_mb-10">{uploading === 1 ? "Uploading 1 file..." : `Uploading ${uploading} files, one at a time...`}</p>}
            {actionError && <p className="u_font-12 u_color-red u_mb-10">{actionError}</p>}

            {!list.length && (hasRecord || !editable) && (
                <p className="u_font-14 u_color-font u_bg-thead u_radius-8 u_px-15 u_py-10">No documents yet.</p>
            )}
            {!!list.length && (
                <div className="u_b-light u_radius-8">
                    {list.map((key, i) => {
                        const name = fileNameOf(key);
                        const href = linkOf(key);
                        return (
                            <div key={key} className={`u_flex u_align-center u_gap-15 u_px-15 u_py-10 ${i ? "u_bt-light" : ""}`}>
                                <span className="u_flex u_flex-shrink">{fileIcon(name)}</span>
                                <div className="u_flex-1 u_minw-5">
                                    <span className="u_font-14 u_color-blue u_one-line u_word-break-word u_cp" onClick={() => openPreview(i)}>{name}</span>
                                </div>
                                <UPopup params={{ className: "u_tooltip" }} desc={<span>View</span>}>
                                    <span className="u_icon-rollover u_flex u_flex-shrink u_cp" onClick={() => openPreview(i)}>
                                        <Icon.Eye fill={COLOR.u_blue} size={16} />
                                    </span>
                                </UPopup>
                                <UPopup params={{ className: "u_tooltip" }} desc={<span>Download</span>}>
                                    <span className="u_icon-rollover u_flex u_flex-shrink u_cp" onClick={() => downloadFile(href, name)}>
                                        <Icon.Download fill={COLOR.u_icon_bg} size={16} />
                                    </span>
                                </UPopup>
                                {editable && (
                                    <UPopup params={{ className: "u_tooltip" }} desc={<span>Remove</span>}>
                                        <span className={`u_icon-rollover u_flex u_flex-shrink ${removingKey || uploading ? "u_disable" : "u_cp"}`} onClick={() => !removingKey && !uploading && remove(key)}>
                                            <Icon.Delete fill={COLOR.u_red} size={16} />
                                        </span>
                                    </UPopup>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
            {preview && <UFilePreview files={preview.files} initialIndex={preview.index} onClose={() => setPreview(null)} />}
        </div>
    );
};

export default DocumentsSection;
