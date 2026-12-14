import React, {useRef, useState} from 'react'
import SideModal from '../../../../common/components/side-modal'
import UInput from 'ubs-framework/v2/UInput';
import * as Icon from 'ubs-icons'
import {FILE} from "../../../../common/constant"
import Select from 'react-select';
import UEditor from '../../../../common/components/editor/UEditor';
import {addNote, editNote, getNote, deleteNote} from '../../../../store/action/notes';
import {useDispatch} from 'react-redux';
import { notificationToast } from 'ubs-framework/v2/common/function';
import {NOTE_CATEGORY} from "../../../../common/constant";
import Validator from "simple-react-validator";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import { COLOR } from 'ubs-framework/v2/common/constant';
import {FileAttachment, AddFile} from './components/file-attachment';
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";

const AddNotes = (props) => {
    const forceUpdate = useForceUpdate();
    const [previewParams, setPreviewParams] = useState(null);

    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [files, setFiles] = useState(props.editProps?.files || []);
    const [removeFile, setRemoveFile] = useState([]);
    const [loader, setLoader] = useState(false);
    const [notes, setNotes] = useState(props.editProps?.note || '');
    const [title, setTitle] = useState(props.editProps?.title || ''); 
    const [category, setCategory] = useState(
        props.editProps?.category 
            ? NOTE_CATEGORY.find(cat => cat.value === props.editProps.category) 
            : null
    )
    const dispatch = useDispatch()

    const handle = {
        file: (e) => {
            prepareFiles(e.target.files).then()
        },
        change: (e) => {
            setNotes(e.markdown)
        },
        submit: e => {
            if (validator?.current?.allValid()) {
                const file = {};
                const fileFormData = [];
                for (let i = 0; i < files.length; i++) {
                    const f = files[i]?.fileObj;
                    const rId = Math.random().toString(36).substr(2, 9).toString();
                    file[rId] = { size: f?.size, fileName: f?.name, mimeType: f?.type, lastModified: f?.lastModified, };
                    fileFormData.push({ key: rId, file: f });
                }

                setLoader(true);
                const formData = new FormData();
                fileFormData.forEach(e => {
                    formData.append(e.key, e.file);
                });
                formData.append('note', notes)
                formData.append('title', title)
                formData.append('category', category?.value || '')
                formData.append('orgId', props.orgId)

                dispatch(addNote(formData, res => {
                    if (res?.statusCode === 200) {
                        setLoader(false)
                        props?.onClose(false)
                        notificationToast("success", 'Updated', `Notes Created successfully!`)
                        const params = {
                            orgId: props.orgId
                        };
                        dispatch(getNote(params))
                    } else {
                        setLoader(false)
                    }
                }))
            } else {
                   validator?.current?.showMessages()
            }
        },
        edit: () => {
            if (validator?.current?.allValid()) {
                const file = {};
                const fileFormData = [];
                for (let i = 0; i < files.length; i++) {
                    const currentFile = files[i];
                    const isNewFile = currentFile?.fileObj ? true : false; // New file has fileObj, old file only has url
                    const f = currentFile?.fileObj || currentFile.url;
                    const rId = Math.random().toString(36).substr(2, 9).toString();
                    file[rId] = { size: f?.size, fileName: f?.name, mimeType: f?.type, lastModified: f?.lastModified, };
                    fileFormData.push({ key: rId, file: f, isNewFile: isNewFile });
                }

                setLoader(true);
                const formData = new FormData();
                fileFormData.forEach(e => {
                    formData.append(e.key, e.file);
                    formData.append(`${e.key}_isNewFile`, e.isNewFile);
                });
                formData.append('note', notes)
                formData.append('title', title)
                formData.append('category', category?.value || '')
                formData.append('orgId', props.orgId)
                formData.append('noteId', props.editProps.note_id)
                // Send removed attachment IDs to backend as array
                if (removeFile.length > 0) {
                    removeFile.forEach(id => {
                        formData.append('removeFile', JSON.stringify(removeFile));
                    })
                }

                dispatch(editNote(formData, res => {
                    if (res?.statusCode === 200) {
                        setLoader(false)
                        props?.onClose(false)
                        props.setEditProps(null)
                        notificationToast("success", 'Updated', `Note updated successfully!`)
                        const params = {
                            orgId: props.orgId
                        };
                        dispatch(getNote(params))
                    } else {
                        setLoader(false)
                    }
                }))
            } else {
                validator?.current?.showMessages()
            }
        }
    }
    const prepareFiles = async (data) => {
        if (data.length <= 10) {
            let sizeError = false;
            const fileArray = Object.assign([], data);
            for (let i = 0; i < fileArray.length; i++) {
                if (!sizeError) sizeError = fileArray[i].size / 1024 / 1024 > 3;
            }

            if (!sizeError) {
                let myFiles = [];
                const number = data.length;
                for (let i = 0; i < number; i++) {
                    const name = fileArray[i]?.name?.split('.');
                    const ext = name[name.length - 1];
                    if (FILE.IMAGES.exec(fileArray[i]?.name) || fileArray[i]?.name?.toLowerCase().endsWith('.pdf')) {
                        if (!FILE.EXCLUDES.includes(ext)) {
                            setLoader(false)
                            await isThisAFile(fileArray[i]).then(validFile => {
                                setFiles(_ => [..._, { fileObj: validFile, url: URL.createObjectURL(validFile) }])
                            }).catch(error => {
                            });
                        }
                    } else {
                        alert.show({ title: 'Something went wrong.', description: `Unsupported File.` })
                    }
                }

            } else {
                setFiles([]);
                alert.show({ title: 'Something went wrong.', description: `Files must smaller than ${3}MB!` })
            }
        } else {
            alert.show({ title: 'Something went wrong.', description: 'You can upload only 10 files at a time.' })
            setFiles([]);
        }
    };
    const isThisAFile = (maybeFile) => {
        return new Promise(function (resolve, reject) {
            if (maybeFile.type !== '') {
                return resolve(maybeFile);
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                if (reader.error && reader.error.name === 'NotFoundError') {
                    return reject(reader.error.name);
                }
                resolve(maybeFile);
            };
            reader.readAsBinaryString(maybeFile);
        });
    };
    const deleteImage = (fileData, index) => {
        // If the file has an _id or key, it's an existing attachment that needs to be deleted from backend
        const fileId = fileData?._id || fileData?.key;
        if (fileId) {
            setRemoveFile(prev => [...prev, fileId])
        }
        setFiles(files => files.filter((d, i) => i !== index))
    }

    return (
        <React.Fragment>
            <SideModal
                className='note_module'
                open={props?.openModal}
               name={`${props?.viewMode ? "View Attachment" : props?.editProps ? "Update Note" : "Add Note"}`}
                onClose={() => {
                    props?.onClose(false);
                    props.setEditProps(null)
                }}
                footer={
                    !props?.viewMode ? (
                        <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                            <div className="u_col-3">
                                <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                                    props?.onClose(false);
                                    props.setEditProps(null)
                                }}>Cancel
                                </button>
                            </div>
                            <div className="u_col-3">
                                <button 
                                    className={`u_btn u_btn__smallBtn u_btn__blue ${loader && 'u_event-none'}`}
                                    disabled={loader}
                                    onClick={props?.editProps ? handle.edit : handle.submit}
                                >
                                    {loader ? (
                                        <>
                                            {props?.editProps ? "Updating..." : "Creating..."}      
                                        </>
                                    ) : (
                                        props?.editProps ? "Update" : "Create"
                                    )}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                            <div className="u_col-3">
                                <button className={`u_btn u_btn__smallBtn u_btn__blue`} onClick={() => {
                                    props?.onClose(false);
                                    props.setEditProps(null)
                                }}>Close
                                </button>
                            </div>
                        </div>
                    )}>
                    {/*<div className="u_mb-15">*/}
                    {/*    <UInput asterisk label="Enter Note title" hasError={validator?.current?.message("title", title, "required")}>*/}
                    {/*        <input*/}
                    {/*            type="text"*/}
                    {/*            name="title"*/}
                    {/*            placeholder=" "*/}
                    {/*            value={title}*/}
                    {/*            onChange={(e) => {*/}
                    {/*                setTitle(e.target.value);*/}
                    {/*            }}*/}
                    {/*            disabled={props?.viewMode}*/}
                    {/*        />*/}
                    {/*    </UInput>*/}
                    {/*</div>*/}
                    {/*<div className="u_mb-15">*/}
                    {/*    <UInput asterisk label="Select category" select hasError={validator?.current?.message("category", category, "required")} selectValue={category?.value}>*/}
                    {/*        <Select*/}
                    {/*            className="u_input-select-inner"*/}
                    {/*            classNamePrefix="u_select"*/}
                    {/*            name="category"*/}
                    {/*            placeholder=" "*/}
                    {/*            value={category}*/}
                    {/*            onChange={(selected) => {*/}
                    {/*                setCategory(selected);*/}
                    {/*            }}*/}
                    {/*            options={NOTE_CATEGORY}*/}
                    {/*            menuPlacement="auto"*/}
                    {/*            maxMenuHeight={200}*/}
                    {/*            isClearable={true}*/}
                    {/*            isDisabled={props?.viewMode}*/}
                    {/*        />*/}
                    {/*    </UInput>*/}
                    {/*</div>*/}
                {/*<UInput textarea hasError={validator?.current?.message("notes", notes, "required")}>*/}
                {/*    <UEditor*/}
                {/*        id={`version`}*/}
                {/*        mention={[]}*/}
                {/*        onChange={(e) => {*/}
                {/*            handle.change(e);*/}
                {/*        }}*/}
                {/*        content={notes}*/}
                {/*        placeholder="Write note..."*/}
                {/*        enabled={!props?.viewMode}*/}
                {/*        hideToolbar={props?.viewMode}*/}
                {/*        showCharCount={!props?.viewMode}*/}
                {/*    />*/}
                {/*</UInput>*/}
                {(files.length > 0 || !props?.viewMode) && (
                    <div className="u_col-12">
                        <div className="u_flex u_align-center">
                            {files.map((data, index) => (
                                <FileAttachment
                                    key={index}
                                    doc={{ attachments: files }}
                                    file={data}
                                    index={index}
                                    action={{ delete: deleteImage }}
                                    hideDelete={props?.viewMode}
                                    viewMode={props?.viewMode}
                                    onView={(i) => setPreviewParams({ files, initialIndex: i })}
                                />
                            ))}
                            {!props?.viewMode && (
                                <AddFile add={handle.file} accept=".png, .jpg, .jpeg, .pdf" />
                            )}
                        </div>
                </div>
                )}
            </SideModal>
            {previewParams && <UFilePreview
                files={previewParams.files}
                initialIndex={previewParams.initialIndex}
                onClose={() => setPreviewParams(null)}
                onDelete={!props?.viewMode ? (currentFile) => {
                    const idx = files.findIndex(f => f.url === currentFile?.url);
                    if (idx !== -1) deleteImage(files[idx], idx);
                    setPreviewParams(null);
                } : undefined}
            />}
        </React.Fragment>
    )
}

export default AddNotes