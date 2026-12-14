import React from "react";
import {checkAttachment, downloadFile} from "ubs-framework/v2/common/function";
import * as Icon from 'ubs-icons';
import {COLOR} from "ubs-framework/v2/common/constant";

export const FileAttachment = ({ file, index, action, hideDelete, viewMode, onView }) => {

    const fileTypes = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
    const fileType = checkAttachment(file?.url);
    const isDocument = fileTypes.includes(fileType);

    const getFileIcon = () => {
        switch(fileType) {
            case 'pdf':
                return <Icon.PDF size={24} fill={COLOR.u_red} />;
            case 'xls':
                return <Icon.XLS size={24} fill={COLOR.u_icon_bg} />;
            case 'xlsx':
                return <Icon.ExcelFile size={24} fill={COLOR.u_green} />;
            case 'doc':
            case 'docx':
                return <Icon.DOC size={24} fill={COLOR.u_blue} />;
            case 'ppt':
            case 'pptx':
                return <Icon.PPT size={24} fill={COLOR.u_orange} />;
            default:
                return null;
        }
    }

    return (
        <div className="u_release-img-inner">
            <div className="u_img u_ib">
                {isDocument ? (
                    <div className="u_flex u_align-center u_content-center u_bg-light" style={{ height: "60px", width: "80px" }}>
                        {getFileIcon()}
                    </div>
                ) : (
                    <img src={file?.url} alt="" style={{ height: "60px", width: "80px" }}
                        className="u_img-inner" />
                )}

                <span className="u_img-option u_flex u_align-center">
                    <span className="u_cp u_mr-10" onClick={(e) => {
                        e.stopPropagation();
                        onView?.(index);
                    }}>
                        <Icon.Eye size={16} fill="#FFFFFF" />
                    </span>

                    <span className="u_cp u_mr-10" onClick={(e) => {
                        e.stopPropagation();
                        downloadFile(file?.url, file?.fileName || file?.url);
                    }}>
                        <Icon.Download size={16} fill="#FFFFFF" />
                    </span>

                    {!viewMode && (
                        <span className="u_cp" onClick={(e) => {
                            e.stopPropagation();
                            action.delete(file, index);
                        }}>
                            <Icon.Delete size={16} fill="#FFFFFF" />
                        </span>
                    )}
                </span>
            </div>
        </div>
    );
};

export const AddFile = ({add, hasError, accept}) => {
    return (
        <div className="u_attach-more">
            <input type='file' className="u_attach-more-input u_cp" title=""
                onClick={(e) => e.target.value = ""}
                id={`u_upload`} accept={accept || ".png, .jpg, .jpeg, .pdf"}
                autoComplete="off" multiple={true} onChange={add} />
            <div className="u_file-attachment-btn u_m-auto u_cp">
                <Icon.Plus size={24} />
            </div>
        </div>
    );
}
