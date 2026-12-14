import React from 'react';
import * as Icon from "ubs-icons";
import {COLOR} from "../../../common/constant";

const QuillToolbar = React.memo((props) => {
    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (props?.onFileSelect && files?.length > 0) {
            props?.onFileSelect(files);
        }
        e.target.value = '';
    };
    return (
        <React.Fragment>
            <div id={`toolbar-container-${props.id}`} className={`ql-toolbar ql-snow ${props.className || ''}`}>
                <span className="ql-formats">
                    <button type="button" className="ql-bold" title="Bold"/>
                    <button type="button" className="ql-italic" title="Italic"/>
                </span>
                <span className="ql-formats">
                    <button type="button" className="ql-strike" title="Strike"/>
                    <button type="button" className="ql-link" title="Link"/>
                </span>
                <span className="ql-formats">
                    <button type="button" className="ql-code-block" title="Code Block"/>
                </span>
                <span className="ql-formats">
                    <button type="button" className="ql-list" value="ordered" title="Order List"/>
                    <button type="button" className="ql-list" value="bullet" title="Bullet List"/>
                </span>
                <span className="ql-formats">
                    {props?.showAttachment && (
                        <label className="u_cp u_file-upload u_relative u_icon-rollover">
                            <input
                                type="file"
                                className="u_attach-more-input u_cp"
                                title="Attach files"
                                multiple
                                onChange={handleFileChange}
                                disabled={props?.disabled}
                            />
                            <Icon.Attachment size={16} fill={COLOR.u_icon_bg}/>
                        </label>
                    )}
                </span>
                <span className="ql-formats">
                    {props?.showTagInsert && (
                        <button type="button" className="u_cp u_icon-rollover" onClick={props?.onTagClick} title="Add Tag">
                            <Icon.Plus size={16} fill={COLOR.u_icon_bg} />
                        </button>
                    )}
                </span>
            </div>
        </React.Fragment>
    );
});

QuillToolbar.propTypes = {};

QuillToolbar.defaultProps = {
    showAttachment: false
};

export default QuillToolbar;

