import React, {useEffect, useRef, useState} from 'react';
import UInput from "ubs-framework/v2/UInput";
import SideModal from "../../../common/components/side-modal";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import Select from "react-select";
import { COLOR, FILE, LIMIT, TYPE} from "../../../common/constant";
import * as Icon from 'ubs-icons';
import useUAlert from "ubs-framework/v2/UAlert";
import {useDispatch} from "react-redux";
import {addReleaseData, addReleaseFile, editReleaseData, getReleaseList} from "../../../store/action/release";
import {useParams} from "react-router-dom";
import UEditor from "../../../common/components/editor/UEditor";
import {Encryption, notificationToast, capitalizeFirstLetter, downloadFile} from "ubs-framework/v2/common/function";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";

const AddVersion = (props) => {
    const {id} = useParams()
    const dispatch = useDispatch()
    const alert = useUAlert();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [editFile, setEditFile] = useState([]);
    const [error, setError] = useState("");
    const [addDetail, setAddDetail] = useState({
        title: '',
        type: '',
        description: '',
        version: id
    });
    const [files, setFiles] = useState([]);
    const [loader, setLoader] = useState(false);
    const [removeFile, setRemoveFile] = useState([]);
    const inpEvent = (e) => {
        const {name, value} = e.target;
        setAddDetail((val) => {
            return {...val, [name]: value}
        })
    }
    const handle = {
        change: (e, name) => {
            setAddDetail({...addDetail, [name]: e});
        },
        file: (e) => {
            prepareFiles(e.target.files).then()
        }
    }
    const [previewParams, setPreviewParams] = useState(null);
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
                    if (FILE.IMAGES.exec(fileArray[i]?.name)) {
                        if (!FILE.EXCLUDES.includes(ext)) {
                            await isThisAFile(fileArray[i]).then(validFile => {
                                setFiles(_ => [..._, {fileObj: validFile, url: URL.createObjectURL(validFile)}])
                            }).catch(error => {
                            });
                        }
                    } else {
                        alert.show({title: 'Something went wrong.', description: `Unsupported File.`})
                    }
                }

            } else {
                setFiles([]);
                alert.show({title: 'Something went wrong.', description: `Files must smaller than ${3}MB!`})
            }
        } else {
            alert.show({title: 'Something went wrong.', description: 'You can upload only 10 files at a time.'})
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

    const editorEvent = (data) => {
        setError("")
        setAddDetail({...addDetail, description: data?.markdown})
    }
    const sendParams = () => {
        const params = {
            "id": id,
            "isActivated": "active"
        }
        dispatch(getReleaseList(params, res => {
            }
        ))
    }
    const commonAfterRes = (text) => {
        setLoader(false)
        props?.onClose(false)
        sendParams()
        notificationToast("success", `${text}`, `Release ${text} successfully!`)
        setFiles([])
    }
    const submitRelease = () => {
        if (addDetail?.description?.trim()?.length === 0) {
            setError("Description must be required")
        }
        const file = {};
        const fileFormData = [];
        for (let i = 0; i < files.length; i++) {
            const f = files[i].fileObj;
            const rId = Math.random().toString(36).substr(2, 9).toString();
            file[rId] = {size: f.size, fileName: f.name, mimeType: f.type, lastModified: f.lastModified,};
            fileFormData.push({key: rId, file: f});
        }
        const body = {
            event: `${props?.edit?._id ? 'editReleaseNotes' : 'uploadReleaseNotes'}`,
            data: {
                ...addDetail,
                type: addDetail?.type?.value,
                date: new Date().getTime(),
                payload: {...file},
                removeFiles: removeFile,
                ...(props?.edit?._id && {id: props?.edit?._id})

            }
        };
        if (validator?.current?.allValid() && addDetail?.description?.trim()?.length !== 0) {
            setLoader(true);
            const formData = new FormData();
            formData.append('body', Encryption(body));
            fileFormData.forEach(e => {
                formData.append(e.key, e.file);
            });
            if (props?.edit?._id) {
                if (files.length > 0) {
                    dispatch(addReleaseFile(formData, res => {
                        if (res?.statusCode === 200) {
                            commonAfterRes('Updated')
                        }
                    }))
                } else {
                    dispatch(editReleaseData(body.data, res => {
                        if (res?.statusCode === 200) {
                            commonAfterRes('Updated')
                        }
                    }))
                }
            } else {
                if (files?.length > 0) {
                    dispatch(addReleaseFile(formData, res => {
                        if (res?.statusCode === 200) {
                            commonAfterRes('Added')
                        }
                    }))
                } else {
                    dispatch(addReleaseData(body.data, res => {
                        if (res?.statusCode === 200) {
                            commonAfterRes('Added')
                        }
                    }))
                }
            }
        } else {
            validator?.current?.showMessages()
        }
    }
    useEffect(() => {
        if (props?.edit?._id) {
            let {title, type, description} = props?.edit
            setAddDetail({title, type: {value: type, label: capitalizeFirstLetter(type)}, description},)
            setEditFile(props?.edit?.files)
        }
    }, [props?.edit]);
    const deleteImage = (index) => {
        setFiles(files => files.filter((d, i) => i !== index))
    }


    const editImage = (id, index) => {
        const removedId = [...removeFile]
        removedId.push({_id: id})
        setRemoveFile(removedId)
        setEditFile(file => file.filter((img, i) => i !== index))
        deleteSingle(id)
    }
    const deleteSingle = (id) => {
        const data = {
            removeFiles: [{_id: id}],
            id: props?.edit?._id
        }
        dispatch(editReleaseData(data, res => {
            if (res?.statusCode === 200) {
            }
        }))
    }
    return <React.Fragment>
        {props?.openModal && <SideModal open={props?.openModal} onClose={() => props?.onClose(false)}
                                        name={`${props?.edit ? 'Edit Version' : 'Add Release Notes'}`} footer={
            <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                <div className="u_col-2">
                    <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                        props?.onClose(false)
                    }}>Cancel
                    </button>
                </div>
                <div className="u_col-2 u_block u_relative">

                    <button className={`u_btn u_btn__smallBtn u_btn__blue  ${loader ? 'u_btn__loading' : ''}`} onClick={submitRelease}
                    >{`${props?.edit ? 'Update' : 'Save'}`}
                    </button>
                    {loader &&
                    <div className="u_btn-loader"><Icon.Preloader size={46} color1="#FFFFFF" color2="#FFFFFF"/></div>}
                </div>
            </div>}>
            <div className={`u_row u_px-20 u_pt-20`}>
                <div className="u_col-6">
                    <UInput className="u_mb-20" label="Title" asterisk
                            hasError={validator?.current?.message("version", addDetail?.title, "required|string")}>
                        <input type='text' onChange={inpEvent} value={addDetail?.title}
                               name='title'
                               placeholder=" " className="u_login-input"/>
                    </UInput>
                </div>
                <div className="u_col-6">
                    <UInput label="Type" select asterisk
                            hasError={validator?.current.message('type', addDetail?.type, 'required')}
                            selectValue={addDetail?.type}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            options={TYPE}
                            placeholder=" "
                            name='type'
                            value={addDetail?.type}
                            onChange={(e) => handle.change(e, 'type')}
                            maxMenuHeight={120}
                        />
                    </UInput>
                </div>
                <div className="u_pl-10 u_flex">
                    <div className={`${(files.length || editFile?.length) && 'u_release-img'}`}>
                        {props?.edit?._id && editFile?.map((file, index) => {
                            const previewFiles = editFile?.map(f => ({ ...f, url: props?.edit?.s3 + f?.url })) || [];
                            return <div className="u_release-img-inner" key={file?._id || index}>
                                <div className='u_img u_ib'>
                                    <img src={`${props?.edit?.s3}${file?.url}`}
                                        alt="" style={{ height: "60px", width: "80px" }} className="u_img-inner" />
                                    <span className="u_img-option multi_icon u_flex u_align-center">
                                            <span className="u_cp u_mr-10" onClick={() => setPreviewParams({ files: previewFiles, initialIndex: index })}>
                                                <Icon.Eye size={18} fill={COLOR.u_white}/>
                                            </span>
                                            <span className="u_cp u_mr-10" onClick={() => downloadFile(props?.edit?.s3 + file?.url, file?.fileName)}>
                                                <Icon.Download size={18} fill={COLOR.u_white}/>
                                            </span>
                                            <span className="u_cp" onClick={() => editImage(file?._id, index)}>
                                                <Icon.Delete fill={COLOR.u_white} size={18} />
                                            </span>
                                    </span>
                                </div>
                            </div>
                        })}
                        {files.map((data, index) => {
                            return <div className="u_release-img-inner" key={index} onClick={() => deleteImage(index)}>
                                <div className="u_img">
                                    <img src={data?.url} alt="" style={{height: "60px", width: "80px"}}
                                         className="u_img-inner"/>
                                    <span className="u_img-option"><Icon.Delete size={16} fill="#FFFFFF"/></span>
                                </div>
                            </div>
                        })}

                    </div>
                    <React.Fragment>
                        <div className="u_attach-more u_mb-20">
                            <input type='file' className="u_attach-more-input u_cp" title=""
                                   onClick={(e) => e.target.value = ""}
                                   id={`u_upload`} accept=".png, .jpg, .jpeg"
                                   autoComplete="off" multiple={true} onChange={handle.file}/>
                            <div className="u_file-attachment-btn u_m-auto u_cp">
                                <Icon.Plus size={24}/>
                            </div>
                        </div>
                    </React.Fragment>
                </div>
                <div className="u_col-12 u_pb-20">
                    <UEditor
                        id={`version`}
                        mention={[]}
                        onChange={(e) => editorEvent(e)}
                        content={props?.edit?.description}
                        placeholder="Please enter task description (Required)"
                        timeout={LIMIT.DE_BOUNCING_TIME_OUT_TASK}
                        showCharCount={false}
                    />
                    {error && <p className='u_mt-10 u_error_message'>{error}</p>}
                </div>
            </div>
        </SideModal>}
        {previewParams && <UFilePreview
            files={previewParams.files}
            initialIndex={previewParams.initialIndex}
            onClose={() => setPreviewParams(null)}
            onDelete={(currentFile) => {
                const idx = editFile?.findIndex(f => f._id === currentFile._id);
                if (idx !== -1) editImage(currentFile._id, idx);
                setPreviewParams(null);
            }}
        />}
    </React.Fragment>
};

export default AddVersion;
