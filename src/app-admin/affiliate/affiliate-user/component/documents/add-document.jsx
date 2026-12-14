import React, {useEffect, useRef, useState} from 'react';
import {useDispatch} from "react-redux";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UInput from "ubs-framework/v2/UInput";
import UButton from "ubs-framework/v2/UButton";
import UDatePicker from "ubs-framework/v2/UDatePicker";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import * as Icon from 'ubs-icons';
import useUAlert from "ubs-framework/v2/UAlert";
import {Encryption, notificationToast, downloadFile} from "ubs-framework/v2/common/function";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";
import {COLOR, FILE} from "../../../../../common/constant";
import {partnerDocumentCreate, partnerDocumentUpdate, partnerDocumentUpload, partnerDocumentRemoveFile,} from "../../../../../store/action/affiliate";

const AddDocument = (props) => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate},
        messages: {required: "This field is required."}
    }));

    const isEdit = Boolean(props?.edit?._id);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [expiryDate, setExpiryDate] = useState(null);
    const [files, setFiles] = useState([]);
    const [editFiles, setEditFiles] = useState([]);
    const [loader, setLoader] = useState(false);
    const [previewParams, setPreviewParams] = useState(null);

    useEffect(() => {
        if (isEdit) {
            setName(props?.edit?.name || '');
            setDescription(props?.edit?.description || '');
            setExpiryDate(props?.edit?.expiryDate ? new Date(props.edit.expiryDate) : null);
            setEditFiles(props?.edit?.files || []);
        }
    }, [props?.edit]);

    const onNameChange = (e) => {
        const value = (e.target.value || '').replace(/^\s+/g, '');
        setName(value);
    };

    const onDescriptionChange = (e) => {
        const value = (e.target.value || '').replace(/^\s+/g, '');
        setDescription(value);
    };

    const prepareFiles = async (data) => {
        if (data.length > 10) {
            alert.show({title: 'Something went wrong.', description: 'You can upload only 10 files at a time.'});
            return;
        }
        const fileArray = Object.assign([], data);
        let sizeError = false;
        for (let i = 0; i < fileArray.length; i++) {
            if (!sizeError) sizeError = fileArray[i].size / 1024 / 1024 > 3;
        }
        if (sizeError) {
            alert.show({title: 'Something went wrong.', description: 'Files must be smaller than 3MB!'});
            return;
        }
        for (let i = 0; i < fileArray.length; i++) {
            await isThisAFile(fileArray[i]).then(validFile => {
                setFiles(prev => [...prev, {fileObj: validFile, url: URL.createObjectURL(validFile)}]);
            }).catch(() => {});
        }
    };

    const isThisAFile = (maybeFile) => new Promise((resolve, reject) => {
        if (maybeFile.type !== '') return resolve(maybeFile);
        const reader = new FileReader();
        reader.onloadend = () => {
            if (reader.error && reader.error.name === 'NotFoundError') return reject(reader.error.name);
            resolve(maybeFile);
        };
        reader.readAsBinaryString(maybeFile);
    });

    const removeNewFile = (index) => {
        setFiles(files => files.filter((_, i) => i !== index));
    };

    const removeExistingFile = (fileId, index) => {
        if (!props?.edit?._id) return;
        dispatch(partnerDocumentRemoveFile({_id: props.edit._id, fileId}, () => {
            setEditFiles(prev => prev.filter((_, i) => i !== index));
        }));
    };

    const onSubmit = () => {
        if (!validator?.current?.allValid()) {
            validator?.current?.showMessages();
            return;
        }

        const hasNewFiles = files.length > 0;

        const expiryIso = expiryDate ? new Date(expiryDate).toISOString() : null;

        if (isEdit && !hasNewFiles) {
            setLoader(true);
            dispatch(partnerDocumentUpdate({_id: props.edit._id, name, description, expiryDate: expiryIso}, (res) => {
                setLoader(false);
                if (res?.statusCode === 200) {
                    notificationToast('success', 'Updated', 'Document updated successfully');
                    props?.onClose(true);
                }
            }));
            return;
        }

        if (!isEdit && !hasNewFiles) {
            setLoader(true);
            dispatch(partnerDocumentCreate({partner: props?.partnerId, name, description, expiryDate: expiryIso}, (res) => {
                setLoader(false);
                if (res?.statusCode === 200) {
                    notificationToast('success', 'Added', 'Document added successfully');
                    props?.onClose(true);
                }
            }));
            return;
        }

        const event = isEdit ? 'editPartnerDocument' : 'uploadPartnerDocument';
        const filePayload = {};
        const fileFormData = [];
        for (let i = 0; i < files.length; i++) {
            const f = files[i].fileObj;
            const rId = Math.random().toString(36).substr(2, 9).toString();
            filePayload[rId] = {size: f.size, fileName: f.name, mimeType: f.type, lastModified: f.lastModified};
            fileFormData.push({key: rId, file: f});
        }

        const body = {
            event,
            data: {
                ...(isEdit ? {_id: props.edit._id} : {partner: props?.partnerId}),
                name,
                description,
                expiryDate: expiryIso,
                payload: filePayload,
            }
        };

        setLoader(true);
        const formData = new FormData();
        formData.append('body', Encryption(body));
        fileFormData.forEach(e => formData.append(e.key, e.file));

        dispatch(partnerDocumentUpload(formData, (res) => {
            setLoader(false);
            if (res?.statusCode === 200) {
                notificationToast('success', isEdit ? 'Updated' : 'Added', `Document ${isEdit ? 'updated' : 'added'} successfully`);
                props?.onClose(true);
            }
        }));
    };

    return (
        <React.Fragment>
            <UModal
                open={true}
                header={<h4>{isEdit ? 'Edit Document' : 'Add Document'}</h4>}
                onClose={() => props?.onClose(false)}
                maxWidth={600}
            >
                <div className="u_p-20">
                    <div className="u_row">
                        <div className="u_col-6 u_mb-20">
                            <UInput label="Name" asterisk
                                    hasError={validator?.current?.message('name', name, 'required')}>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={onNameChange}
                                    name="name"
                                    placeholder=" "
                                    className="u_login-input"
                                    maxLength={120}
                                    autoComplete="off"
                                />
                            </UInput>
                        </div>
                        <div className="u_col-6 u_mb-20">
                            <UInput label="Expiry Date" datepicker selectDate={expiryDate}>
                                <UDatePicker
                                    selected={expiryDate}
                                    onChange={(e) => setExpiryDate(e)}
                                    dateFormat="dd/MM/yyyy"
                                    popperPlacement="bottom-start"
                                    isClearable
                                />
                            </UInput>
                        </div>
                        <div className="u_col-12 u_mb-20">
                            <UInput label="Description" textarea hasError={false}>
                                <textarea
                                    value={description}
                                    onChange={onDescriptionChange}
                                    name="description"
                                    placeholder=" "
                                    className="u_textarea u_textarea-six-rows"
                                    maxLength={1000}
                                />
                            </UInput>
                        </div>
                    </div>

                    <label className="u_small-font u_color-font u_mb-10 u_block">Attachments</label>
                    <div className="u_flex u_flex-wrap u_align-center">
                        {editFiles?.map((file, index) => {
                            const previewList = editFiles.map(f => ({...f, url: `${props?.edit?.s3 || ''}${f?.url || ''}`}));
                            const isImage = FILE.IMAGES.test(file?.fileName || file?.url || '');
                            return (
                                <div className="u_release-img-inner u_mr-10 u_mb-10 u_relative" key={file?._id || index}>
                                    <div
                                        className="u_img u_ib u_flex u_align-center u_content-center u_cp"
                                        style={{height: 60, width: 80}}
                                        onClick={() => setPreviewParams({files: previewList, initialIndex: index})}
                                    >
                                        {isImage ? (
                                            <img src={`${props?.edit?.s3 || ''}${file?.url || ''}`} alt={file?.fileName || ''} style={{height: 60, width: 80}} className="u_img-inner"/>
                                        ) : (
                                            <Icon.Files size={36} fill={COLOR.u_icon_bg} style={{flexShrink: 0}}/>
                                        )}
                                    </div>
                                    <span
                                        className="u_cp u_flex u_align-center u_content-center"
                                        style={{position: 'absolute', top: -6, right: -6, height: 20, width: 20, borderRadius: '50%', background: COLOR.u_red, zIndex: 2}}
                                        onClick={(e) => { e.stopPropagation(); removeExistingFile(file?._id, index); }}
                                        title="Remove"
                                    >
                                        <Icon.Close size={10} fill={COLOR.u_white}/>
                                    </span>
                                </div>
                            );
                        })}
                        {files.map((data, index) => {
                            const fname = data?.fileObj?.name || '';
                            const isImage = FILE.IMAGES.test(fname);
                            return (
                                <div className="u_release-img-inner u_mr-10 u_mb-10 u_relative" key={index}>
                                    <div className="u_img u_flex u_align-center u_content-center" style={{height: 60, width: 80}}>
                                        {isImage ? (
                                            <img src={data?.url} alt="" style={{height: 60, width: 80}} className="u_img-inner"/>
                                        ) : (
                                            <Icon.Files size={36} fill={COLOR.u_icon_bg} style={{flexShrink: 0}}/>
                                        )}
                                    </div>
                                    <span
                                        className="u_cp u_flex u_align-center u_content-center"
                                        style={{position: 'absolute', top: -6, right: -6, height: 20, width: 20, borderRadius: '50%', background: COLOR.u_red, zIndex: 2}}
                                        onClick={() => removeNewFile(index)}
                                        title="Remove"
                                    >
                                        <Icon.Close size={10} fill={COLOR.u_white}/>
                                    </span>
                                </div>
                            );
                        })}
                        <div className="u_attach-more u_mb-10">
                            <input
                                type="file"
                                className="u_attach-more-input u_cp"
                                title=""
                                onClick={(e) => e.target.value = ""}
                                autoComplete="off"
                                multiple
                                onChange={(e) => prepareFiles(e.target.files)}
                            />
                            <div className="u_file-attachment-btn u_m-auto u_cp">
                                <Icon.Plus size={24}/>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="u_modal-buttons">
                    <UButton variant="white" type="Cancel" cn="u_text-c" onClick={() => props?.onClose(false)}/>
                    <div className="u_relative">
                        <UButton variant="blue" type={isEdit ? 'Update' : 'Save'} loading={loader} disabled={loader} onClick={onSubmit}/>
                        {loader && <div className="u_btn-loader"><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/></div>}
                    </div>
                </div>
            </UModal>

            {previewParams && <UFilePreview
                files={previewParams.files}
                initialIndex={previewParams.initialIndex}
                onClose={() => setPreviewParams(null)}
            />}
        </React.Fragment>
    );
};

export default AddDocument;
