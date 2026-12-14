/**
 * Saved-attachment strip — REUSES the product's FileAttachment tile
 * (hover overlay: Eye = open in the common UFilePreview viewer, Download,
 * and Delete only when an `onRemove` handler is given).
 */
import React, { useState } from 'react';
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";
import { FileAttachment } from "../../company-notes/components/file-attachment";

const AttachmentThumbs = ({ attachments = [], onRemove = null }) => {
    const [previewIndex, setPreviewIndex] = useState(null);

    const files = (attachments || []).filter(a => a?.url);
    if (!files.length) return null;

    return (
        <React.Fragment>
            <div className="u_flex u_align-center u_flex-wrap u_gap-10">
                {files.map((a, i) => (
                    <FileAttachment key={`${a?.key || a?.url}-${i}`}
                        file={a}
                        index={i}
                        viewMode={!onRemove}
                        action={onRemove ? { delete: (file) => onRemove(file) } : undefined}
                        onView={(idx) => setPreviewIndex(idx)}
                    />
                ))}
            </div>
            {previewIndex !== null && <UFilePreview
                files={files}
                initialIndex={previewIndex}
                onClose={() => setPreviewIndex(null)}
            />}
        </React.Fragment>
    );
};

export default AttachmentThumbs;
