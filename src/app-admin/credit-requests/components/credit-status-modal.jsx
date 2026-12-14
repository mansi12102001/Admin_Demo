import React, { useRef, useState } from "react";
import { errorFocus, getKeyName, notificationToast, numberWithComaToFixed } from "ubs-framework/v2/common/function";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import {createCreditReq, getList, updateCreditStatus} from "../../../store/action/credit-requests";
import Validator from "simple-react-validator";
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import { useDispatch, useSelector } from "react-redux";
import { STATUS } from "../../../common/constant";
import { useParams } from "react-router-dom";
import { getBalanceDetails } from "../../../store/action/adhaar-pan";
import Select from "react-select";
import * as Icon from 'ubs-icons';
import { COLOR, FILE } from "ubs-framework/v2/common/constant";
import useUAlert from "ubs-framework/v2/UAlert";
import UPopup from "ubs-framework/v2/UPopup";
import CompanySelect from "../../../common/components/company-select";

const CreditRequestModal = (props) => {
    const alert = useUAlert()
    const dispatch = useDispatch()
    const {orgId} = useParams()
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className={'u_error'}>{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const [fieldValues, setFieldValues] = useState({
        amount: props?.data?.amount ?? 0,
        comment: props?.status === 1 ? 'Pending' : props?.status === 2 ? 'Approved' : 'Rejected',
        searchEmpText: ''
    })
    const [files, setFiles] = useState(props?.data?.files || []);
    const [loader, setLoader] = useState(false);
    const [fileError, setFileError] = useState(false);
    const [removeFile, setRemoveFile] = useState([]);

    const handle = {
        file: (e) => {
            prepareFiles(e.target.files).then()
        },
        change: (e) => {
            let {name, value} = e.target;
            setFieldValues({...fieldValues, [name]: value})
        },
        dropChange: (e, name) => {
            setFieldValues({...fieldValues, [name]: e})
        },
        searchEmployee: value => {
            setFieldValues({...fieldValues, searchEmpText: value});
        },
        updateStatus: (status) => {
            if(files?.length === 0) {
                setFileError(true);
            }
            if(validator?.current?.allValid() && files?.length > 0) {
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
                    formData.append('_id', props?.data?._id)
                    formData.append('amount', +fieldValues?.amount)
                    formData.append('comment', fieldValues?.comment)
                    formData.append('status', status)
        
                    dispatch(updateCreditStatus(formData, res => {
                        if (res?.statusCode === 200) {
                            props.setLoader(false)
                            notificationToast("success", 'Updated', `Request Updated successfully!`)
                            setFiles([])
                            props?.close()
                            props?.getData();
                            setFileError(false)
                        }
                    }))
            } else {
                validator?.current?.showMessages();
                errorFocus();
            }
            
        },
        submit: (e) => {
            e?.preventDefault();
            if(files?.length === 0) {
                setFileError(true);
            }
            if(validator?.current?.allValid() && files?.length > 0) {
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
                    formData.append('amount', +fieldValues?.amount)
                    formData.append('orgId', props?.isCompanyWise ? fieldValues?.company?.orgId : orgId)
        
                    dispatch(createCreditReq(formData, res => {
                        if (res?.statusCode === 200) {
                            notificationToast('success', 'Added', 'Request added successfully !')
                            props?.close()
                            props?.setLoader(false)
                            !props?.isRequest ? dispatch(getBalanceDetails({orgId: orgId}, res => {})) : props?.getData()
                        }
                    }))
            } else {
                validator?.current?.showMessages();
                errorFocus();
            }
        }
    }

    const prepareFiles = async (data) => {
        if (data.length <= 3) {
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
            alert.show({ title: 'Something went wrong.', description: 'You can upload only 3 files at a time.' })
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
        let id = fileData.id || fileData.imgId
        const removedId = [...removeFile]
        removedId.push(id)
        setRemoveFile(removedId)
        setFiles(files => files.filter((d, i) => i !== index))

        let data = {
            requestId: props?.data?._id,
            fileId: id
        }
        dispatch(removeAffiliateFile(data, res => {
            if (res?.statusCode === 200) {
                getData()
                notificationToast("success", 'Deleted', `Image removed successfully!`)
            }
        }))
    }

    return (
        <React.Fragment>
            <UModal
                open={true}
                header={<h4>{!props?.isRequest ? 'Approve Requests' : 'Request Credit'}</h4>}
                onClose={() => props?.close()}
                maxWidth={500}
                footer={props?.isRequest ? <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                    <div className="u_col-3">
                        <button className={`u_btn u_btn__smallBtn u_btn__white`} loading={props?.loader} disabled={props?.loader} onClick={() => props.close()}>
                            Cancel
                        </button>
                    </div>
                    <div className="u_col-3">
                        <button className={`u_btn u_btn__smallBtn u_btn__blue`} loading={props?.loader} disabled={props?.loader}
                            onClick={handle.submit}>Request
                        </button>
                    </div>
                </div> : <></>}
            >
                <div className="u_p-20">
                    <div className="u_row">
                        {'totalAvailable' in (props?.data || {}) && <div className="u_col-12 u_mb-20">
                            <h5 className="u_mb-4 u_semilarge-font u_ws-nowrap">{numberWithComaToFixed(props?.data?.totalAvailable ?? 0, 'INR')}</h5>
                            <p className="u_small-font">Available Credit</p>
                        </div>}

                        {props?.isRequest && props?.isCompanyWise && <div className="u_col-12 u_mb-20">
                            <UInput label="Company" asterisk select selectValue={fieldValues?.company ?? null} hasError={validator?.current.message("company", fieldValues?.company, 'required')} className="">
                                <CompanySelect
                                    company={fieldValues?.company ?? null}
                                    change={e => handle.dropChange(e, 'company')}
                                />
                            </UInput>
                        </div>}

                        <div className="u_col-12 u_mb-20">
                            <UInput className="" label="Requested Amount" asterisk
                                    hasError={validator?.current?.message("amount", +fieldValues?.amount, "required|numeric|min:1,num")}>
                                <input
                                    onChange={handle.change}
                                    value={fieldValues?.amount}
                                    name='amount'
                                    placeholder=" "
                                    type="number"
                                    onKeyDown={e => ["e", "E", "+", "-", "."].includes(e.key) && e.preventDefault()}
                                    autoComplete="off"
                                    className="u_login-input"
                                    disabled={!props?.isRequest}
                                />
                            </UInput>
                        </div>

                        {!props?.isRequest &&
                            <div className="u_col-12 u_mb-15">
                            <UInput label="Comment" textarea hasError={validator.current.message('comment', fieldValues?.comment, 'required')}>
                                <textarea className="u_textarea u_textarea-six-rows" name="comment"
                                    value={fieldValues?.comment} placeholder=" " autoComplete='off'
                                    onChange={handle.change}
                                />
                            </UInput>
                        </div>}
                        <div className="u_col-12">
                            <div className="u_mb-10 u_flex-align">
                                <p className="u_pr-10 u_small-font u_color-title">Attachment</p>
                                <UPopup inModal
                                        params={{className: "u_tooltip", on: ['hover', 'click']}}
                                        desc={<span>You can only upload 3 files at a time.</span>}
                                >
                                <span className="u_cp u_flex"><Icon.InfoTooltip fill={COLOR.u_icon_bg} size={14}/></span>
                                </UPopup>
                            </div>
                            <div className="u_flex u_align-center">
                                {files?.map((data, index) => {
                                    return <div className="u_release-img-inner u_cp" key={index} onClick={() => {
                                        deleteImage(data, index)
                                    }}>
                                        <div className="u_img u_ib">
                                            <img src={data?.url} alt="" style={{ height: "60px", width: "80px" }}
                                                className="u_img-inner" />
                                            <span className="u_img-option"><Icon.Delete size={16}
                                                fill="#FFFFFF" /></span>
                                        </div>
                                    </div>
                                })}
                                {files?.length < 3 && <div className={`u_attach-more ${(fileError && files?.length === 0) ? 'u_error' : ''}`}>
                                    <input type='file' className="u_attach-more-input u_cp" title=""
                                        onClick={(e) => e.target.value = ""}
                                        id={`u_upload`} accept=".png, .jpg, .jpeg"
                                        autoComplete="off" multiple={true} onChange={handle.file} />
                                    <div className="u_file-attachment-btn u_m-auto u_cp">
                                        <Icon.Plus size={24} />
                                    </div>
                                </div>}
                            </div>
                        </div>
                    </div>
                </div>
                {!props?.isRequest && <div className="u_modal-buttons">
                    <UButton variant="green" type="approve" cn="u_text-c" onClick={() => handle?.updateStatus(STATUS.APPROVED)} />
                </div>}
            </UModal>
        </React.Fragment>
    )
}

export default CreditRequestModal;