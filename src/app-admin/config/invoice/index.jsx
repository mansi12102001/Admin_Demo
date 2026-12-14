import React, {useEffect, useRef, useState, useCallback} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import UButton from "ubs-framework/v2/UButton";
import {downloadFile, Encryption, notificationToast} from "ubs-framework/v2/common/function";
import {getCookie} from "ubs-framework/v2/common/function";
import UInput from "ubs-framework/v2/UInput";
import UPopup from "ubs-framework/v2/UPopup";
import {COLOR, FILE} from "ubs-framework/v2/common/constant";
import {useDropzone} from "react-dropzone";
import {globalInvoiceSettingUpdate, globalInvoiceSettingFetch} from "../../../store/action/setting";
import * as Icon from 'ubs-icons';
import useUAlert from "ubs-framework/v2/UAlert";
import {constant} from "../../../common/constant";
import {api} from "../../../store/service/index";
import TinyMceEditor from "../../../common/components/tinymce-editor";
import {showToastSuccess} from "ubs-framework/v2/common/function";
import Select from "react-select";
import {getBanks} from "../../../store/action/banks";
import  UFileProgressBar from "ubs-framework/v2/UFileProgressbar";
import CompanyActivityLog from "../../customer/company/company-details/components/company-plan/company-plan-log";
import {getCountryInfo} from "../../../store/action/services";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";

const Invoice = (props) => {
    const forceUpdate = useForceUpdate();
    const alert = useUAlert();
    const dispatch = useDispatch()
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    const _BL = useSelector((e) => e.auth.banks);
    const _CL = useSelector((e) => e.auth.countryInfo);
    const _S_GI = useUAC("settings", "invoice");
    const _UR = useSelector((e) => e.auth.uacRole);

    const [allValues, setAllValues] = useState({});
    const [countryList, setCountryList] = useState([]);
    const [stateList, setStateList] = useState([]);
    const [originalValues, setOriginalValues] = useState({});
    const [isChange, setIsChange] = useState(false);
    const [loading, setLoading] = useState(false);
    const [viewHistory, setViewHistory] = useState("");

    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [logoUploadPercentage, setLogoUploadPercentage] = useState(0);

    const [signatureFile, setSignatureFile] = useState(null);
    const [signaturePreview, setSignaturePreview] = useState(null);
    const [signatureUploadPercentage, setSignatureUploadPercentage] = useState(0);

    const [qrCodeFile, setQrCodeFile] = useState(null);
    const [qrCodePreview, setQrCodePreview] = useState(null);
    const [qrCodeUploadPercentage, setQrCodeUploadPercentage] = useState(0);

    const [removedFileIds, setRemovedFileIds] = useState([]);
    const [previewParams, setPreviewParams] = useState(null);
    const countryOptions = countryList.map(c => ({
        label: c.name,
        value: c._id
    }));
    const stateOptions = stateList.map(s => ({
        label: s.name,
        value: s._id
    }));

    const processFile = useCallback((file, type) => {
        // Validate file type
        if (!FILE.IMAGES.exec(file.name)) {
            alert.show({
                title: 'Something went wrong.',
                description: 'Unsupported File. Please upload JPG, JPEG, or PNG.'
            });
            return false;
        }

        const fileSizeMB = file.size / 1024 / 1024;
        if (fileSizeMB > 10) {
            alert.show({
                title: 'Something went wrong.',
                description: `File must be smaller than ${10}MB!`
            });
            return false;
        }

        if (type === 'logo') {
            setLogoFile(file);
            setRemovedFileIds(prev => prev.filter(id => id !== originalValues?.logo?.id));

            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);
        } else if (type === 'signature') {
            setSignatureFile(file);
            setRemovedFileIds(prev => prev.filter(id => id !== originalValues?.signature?.id));

            const reader = new FileReader();
            reader.onloadend = () => {
                setSignaturePreview(reader.result);
            };
            reader.readAsDataURL(file);
        } else if (type === 'qrCode') {
            setQrCodeFile(file);
            setRemovedFileIds(prev => prev.filter(id => id !== originalValues?.qrCode?.id));

            const reader = new FileReader();
            reader.onloadend = () => {
                setQrCodePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }

        setIsChange(true);
        return true;
    }, []);

    // Dropzone callback
    const onDrop = useCallback((acceptedFiles) => {
        if (acceptedFiles?.length) {
            processFile(acceptedFiles[0]);
        }
    }, [processFile]);

    const {getRootProps: getLogoRootProps, getInputProps: getLogoInputProps, isDragActive: isLogoDragActive} = useDropzone({
        onDrop: useCallback((acceptedFiles) => {
            if (acceptedFiles?.length) {
                processFile(acceptedFiles[0], 'logo');
            }
        }, [processFile]),
        multiple: false,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg']
        },
        noClick: true,
        noKeyboard: true
    });

    const {getRootProps: getSignatureRootProps, getInputProps: getSignatureInputProps, isDragActive: isSignatureDragActive} = useDropzone({
        onDrop: useCallback((acceptedFiles) => {
            if (acceptedFiles?.length) {
                processFile(acceptedFiles[0], 'signature');
            }
        }, [processFile]),
        multiple: false,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg']
        },
        noClick: true,
        noKeyboard: true
    });

    const { getRootProps: getQrCodeRootProps, getInputProps: getQrCodeInputProps, isDragActive: isQrCodeDragActive } = useDropzone({
        onDrop: useCallback((acceptedFiles) => {
            if (acceptedFiles?.length) {
                processFile(acceptedFiles[0], 'qrCode');
            }
        }, [processFile]),
        multiple: false,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg']
        },
        noClick: true,
        noKeyboard: true
    });

    useEffect(() => {
        dispatch(getBanks({}, res => {}))
        if(props?.globalInvoiceData){
            const mappedResult = {
                ...props?.globalInvoiceData,
                invoicePrefix: props?.globalInvoiceData?.autoGeneratedInvoiceNumber?.prefix,
                invoicePrefixNumber: props?.globalInvoiceData?.autoGeneratedInvoiceNumber?.s_code,
                proformaInvoicePrefix: props?.globalInvoiceData?.autoGeneratedProformaInvoiceNumber?.prefix,
                proformaInvoicePrefixNumber: props?.globalInvoiceData?.autoGeneratedProformaInvoiceNumber?.s_code,
                receiptPrefix: props?.globalInvoiceData?.autoGeneratedReceiptNumber?.prefix,
                receiptPrefixNumber: props?.globalInvoiceData?.autoGeneratedReceiptNumber?.s_code,
            };
            setAllValues(mappedResult)
            if (props?.globalInvoiceData?.logo?.url) {
                setLogoPreview(`${constant.S3_URL}${props?.globalInvoiceData?.logo.url}`);
            }
            if (props?.globalInvoiceData?.signature?.url) {
                setSignaturePreview(`${constant.S3_URL}${props?.globalInvoiceData?.signature.url}`);
            }
            if (props?.globalInvoiceData?.qrCode?.url) {
                setQrCodePreview(`${constant.S3_URL}${props?.globalInvoiceData?.qrCode.url}`);
            }
        } else {
            dispatch(globalInvoiceSettingFetch({isHistory:false}, res => {
                if (res.statusCode === 200) {
                    const mappedResult = {
                        ...res?.result,
                        invoicePrefix: res?.result?.autoGeneratedInvoiceNumber?.prefix,
                        invoicePrefixNumber: res?.result?.autoGeneratedInvoiceNumber?.s_code,
                        proformaInvoicePrefix: res?.result?.autoGeneratedProformaInvoiceNumber?.prefix,
                        proformaInvoicePrefixNumber: res?.result?.autoGeneratedProformaInvoiceNumber?.s_code,
                        receiptPrefix: res?.result?.autoGeneratedReceiptNumber?.prefix,
                        receiptPrefixNumber: res?.result?.autoGeneratedReceiptNumber?.s_code,
                    };
                    setAllValues(mappedResult)
                    setOriginalValues(mappedResult)
                    if (res?.result?.logo?.url) {
                        setLogoPreview(`${constant.S3_URL}${res.result.logo.url}`);
                    }
                    if (res?.result?.signature?.url) {
                        setSignaturePreview(`${constant.S3_URL}${res.result.signature.url}`);
                    }
                    if (res?.result?.qrCode?.url) {
                        setQrCodePreview(`${constant.S3_URL}${res.result.qrCode.url}`);
                    }
                    setIsChange(false);
                }
            }))
        }
    }, []);

    useEffect(() => {
            setCountryList(_CL || []);
    }, [_CL]);

    useEffect(() => {
        if (allValues?.country) {
            dispatch(
                getCountryInfo({ country: allValues?.country }, res => {
                    setStateList(res?.results || []);
                })
            );
        }
    }, [allValues?.country]);

    const handle = {
        onChange: (e, name, parent) => {
            const value = name === "termsAndConditions" ? e : e?.target?.value;
            setAllValues(prev => {
                if( parent && name === "bankName") {
                    return {
                        ...prev, [parent]: {...prev[parent], [name]: e?.value}
                    };
                }
                if (parent) {
                    return {
                        ...prev, [parent]: {...prev[parent], [name]: value}
                    };
                }
                return { ...prev, [name]: value };
            });
            setIsChange(true);
        },
        save: () => {
            if (validator.current.allValid()) {
                setLoading(true);

                const invoiceData = {
                    name: allValues?.name,
                    address1: allValues?.address1,
                    address2:allValues?.address2,
                    country: allValues?.country,
                    city: allValues?.city,
                    state: allValues?.state,
                    zip: allValues?.zip,
                    gst: allValues?.gst,
                    placeOfSupply: allValues?.placeOfSupply,
                    pan: allValues?.pan,
                    cgst: Number(allValues?.cgst),
                    sgst: Number(allValues?.sgst),
                    igst: Number(allValues?.igst),
                    sac: allValues?.sac,
                    url: allValues?.url,
                    bankDetails: {
                        bankName: allValues?.bankDetails?.bankName,
                        accountName: allValues?.bankDetails?.accountName,
                        accountNumber: allValues?.bankDetails?.accountNumber,
                        ifsc: allValues?.bankDetails?.ifsc,
                        swiftCode: allValues?.bankDetails?.swiftCode,
                        address: allValues?.bankDetails?.address,
                        upiId: allValues?.bankDetails?.upiId,
                    },
                    termsAndConditions: allValues?.termsAndConditions,
                    invoicePrefixNumber: allValues?.invoicePrefixNumber,
                    invoicePrefix: allValues?.invoicePrefix,
                    proformaInvoicePrefixNumber: allValues?.proformaInvoicePrefixNumber,
                    proformaInvoicePrefix: allValues?.proformaInvoicePrefix,
                    receiptPrefix: allValues?.receiptPrefix,
                    receiptPrefixNumber: allValues?.receiptPrefixNumber,
                };

                if (removedFileIds.length > 0) {
                    invoiceData.removeFilesId = removedFileIds;
                }

                const file = {};
                const fileFormData = [];
                let hasFiles = false;

                if (logoFile) {
                    const rId = Math.random().toString(36).substr(2, 9);
                    file[rId] = {
                        size: logoFile.size,
                        fileName: logoFile.name,
                        mimeType: logoFile.type,
                        lastModified: logoFile.lastModified,
                        type: 'logo',
                        firstFile: true,
                    };
                    fileFormData.push({key: rId, file: logoFile});
                    hasFiles = true;
                }

                if (signatureFile) {
                    const rId = Math.random().toString(36).substr(2, 9);
                    file[rId] = {
                        size: signatureFile.size,
                        fileName: signatureFile.name,
                        mimeType: signatureFile.type,
                        lastModified: signatureFile.lastModified,
                        type: 'signature',
                        lastFile: true
                    };
                    fileFormData.push({key: rId, file: signatureFile});
                    hasFiles = true;
                }

                if (qrCodeFile) {
                    const rId = Math.random().toString(36).substr(2, 9);
                    file[rId] = {
                        size: qrCodeFile.size,
                        fileName: qrCodeFile.name,
                        mimeType: qrCodeFile.type,
                        lastModified: qrCodeFile.lastModified,
                        type: 'qrCode',
                        lastFile: true
                    };
                    fileFormData.push({ key: rId, file: qrCodeFile });
                    hasFiles = true;
                }

                if (hasFiles) {
                    const body = {
                        event: "admin|setting|invoice|update",
                        data: {
                            payload: {...file},
                            ...invoiceData
                        }
                    };

                    const formData = new FormData();
                    formData.append('body', Encryption(body));

                    fileFormData.forEach(item => {
                        formData.append(item.key, item.file);
                    });

                    const config = {
                        headers: {'Authorization': `${getCookie('ubs_admin_token')}`},
                        onUploadProgress: (e) => {
                            let per = parseInt((e.loaded * 100) / e.total);
                            if (logoFile) setLogoUploadPercentage(per);
                            if (signatureFile) setSignatureUploadPercentage(per);
                            if (qrCodeFile) setQrCodeUploadPercentage(per);
                        }
                    };
                    api.post('/adminfileuploads', formData, config)
                        .then((res) => {
                            if (res?.data?.statusCode === 200) {
                                showToastSuccess("Invoice Updated Successfully");
                                const result = res?.data?.payload;
                                if (result) {
                                    const mappedResult = {
                                        ...result,
                                        invoicePrefix: result?.autoGeneratedInvoiceNumber?.prefix,
                                        invoicePrefixNumber: result?.autoGeneratedInvoiceNumber?.s_code,
                                        proformaInvoicePrefix: result?.autoGeneratedProformaInvoiceNumber?.prefix,
                                        proformaInvoicePrefixNumber: result?.autoGeneratedProformaInvoiceNumber?.s_code,
                                        receiptPrefix: result?.autoGeneratedReceiptNumber?.prefix,
                                        receiptPrefixNumber: result?.autoGeneratedReceiptNumber?.s_code,
                                    };
                                    setAllValues(mappedResult);
                                    setOriginalValues(mappedResult);

                                    if (result?.logo?.url) {
                                        setLogoPreview(`${constant.S3_URL}${result.logo.url}`);
                                    }
                                    if (result?.signature?.url) {
                                        setSignaturePreview(`${constant.S3_URL}${result.signature.url}`);
                                    }
                                    if (result?.qrCode?.url) {
                                        setQrCodePreview(`${constant.S3_URL}${result.qrCode.url}`);
                                    }
                                }
                            }
                            setLoading(false);
                            setIsChange(false);
                            setLogoUploadPercentage(0);
                            setSignatureUploadPercentage(0);
                            setQrCodeUploadPercentage(0);
                            setLogoFile(null);
                            setSignatureFile(null);
                            setQrCodeFile(null);
                            setRemovedFileIds([]);
                        }).catch((e) => {
                        alert.show({
                            title: "Upload Error",
                            description: e.response?.data?.err || e.response?.data?.message || 'Upload failed'
                        });
                        setLoading(false);
                        setLogoUploadPercentage(0);
                        setSignatureUploadPercentage(0);
                        setQrCodeUploadPercentage(0);
                    });
                    return;
                } else {
                    dispatch(globalInvoiceSettingUpdate(invoiceData, res => {
                        if (res.statusCode === 200) {
                            showToastSuccess("Invoice Updated Successfully");
                            const result = res?.payload;
                            const mappedResult = {
                                ...result,
                                invoicePrefix: result?.autoGeneratedInvoiceNumber?.prefix,
                                invoicePrefixNumber: result?.autoGeneratedInvoiceNumber?.s_code,
                                proformaInvoicePrefix: result?.autoGeneratedProformaInvoiceNumber?.prefix,
                                proformaInvoicePrefixNumber: result?.autoGeneratedProformaInvoiceNumber?.s_code,
                                receiptPrefix: result?.autoGeneratedReceiptNumber?.prefix,
                                receiptPrefixNumber: result?.autoGeneratedReceiptNumber?.s_code,
                            };
                            setAllValues(mappedResult);
                            setOriginalValues(mappedResult);
                            if (result?.logo?.url) {
                                setLogoPreview(`${constant.S3_URL}${result.logo.url}`);
                            }
                            if (result?.signature?.url) {
                                setSignaturePreview(`${constant.S3_URL}${result.signature.url}`);
                            }
                            if (result?.qrCode?.url) {
                                setQrCodePreview(`${constant.S3_URL}${result.qrCode.url}`);
                            }
                            setLoading(false);
                            setIsChange(false);
                            setRemovedFileIds([]);
                        }
                    }));
                }
            } else {
                validator?.current?.showMessages();
            }
        },
        discard: () => {
            setAllValues({...originalValues});

            setLogoFile(null);
            setSignatureFile(null);
            setQrCodeFile(null);
            setRemovedFileIds([]);

            if (originalValues?.logo?.url) {
                setLogoPreview(`${constant.S3_URL}${originalValues.logo.url}`);
            }
            if (originalValues?.signature?.url) {
                setSignaturePreview(`${constant.S3_URL}${originalValues.signature.url}`);
            }
            if (originalValues?.qrCode?.url) {
                setQrCodePreview(`${constant.S3_URL}${originalValues.qrCode.url}`);
            }
            setIsChange(false);
        },
        fileChange:(e,type)=>{
            const file = e.target.files?.[0];
            if (file) {
                processFile(file, type);
            }
        },
        removeLogo: () => {
            alert.show({
                title: 'Company Logo',
                description: 'Are you sure you want to remove the logo?',
                icon: <Icon.Delete fill={COLOR.u_red} size={30}/>,
                onSubmit: () => {
                    setLogoFile(null);
                    setLogoPreview(null);
                    setIsChange(true);
                    if (originalValues?.logo?._id) {
                        setRemovedFileIds(prev => {
                            if (!prev.includes(originalValues.logo._id)) {
                                return [...prev, originalValues.logo._id];
                            }
                            return prev;
                        });
                    }
                }
            });
        },
        removeSignature: () => {
            alert.show({
                title: 'Authorized Signature',
                description: 'Are you sure you want to remove the signature?',
                icon: <Icon.Delete fill={COLOR.u_red} size={30}/>,
                onSubmit: () => {
                    setSignatureFile(null);
                    setSignaturePreview(null);
                    setIsChange(true);
                    if (originalValues?.signature?._id) {
                        setRemovedFileIds(prev => {
                            if (!prev.includes(originalValues.signature._id)) {
                                return [...prev, originalValues.signature._id];
                            }
                            return prev;
                        });
                    }
                }
            });
        },
        removeQrCode: () => {
            alert.show({
                title: 'QR Code',
                description: 'Are you sure you want to remove the QR code?',
                icon: <Icon.Delete fill={COLOR.u_red} size={30} />,
                onSubmit: () => {
                    setQrCodeFile(null);
                    setQrCodePreview(null);
                    setIsChange(true);
                    if (originalValues?.qrCode?._id) {
                        setRemovedFileIds(prev => {
                            if (!prev.includes(originalValues.qrCode._id)) {
                                return [...prev, originalValues.qrCode._id];
                            }
                            return prev;
                        });
                    }
                }
            });
        },
        view: (type, url) => {
            setPreviewParams({ files: [{ url, fileName: type }], initialIndex: 0, type });
        },
        activityLog: (e) => {
            e?.stopPropagation?.();
            setViewHistory({open: true});
        },
        closeHistory: () => {
            setViewHistory(null);
        },
    };
    return (
        <React.Fragment>
            {(!props?.readonly || !_S_GI?.update) && <div className="u_header-filters u_content-header">
                <h2>Invoice</h2>

                <div className="u_flex u_align-center u_gap-15">
                    <UPopup params={{className: "u_tooltip"}} desc={<span>View Activity Log</span>}>
                        <div className="u_icon-rollover u_filters-icon u_cp" onClick={() => handle.activityLog()}>
                            <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                        </div>
                    </UPopup>

                    {isChange && (
                        <div className="u_flex">
                            <UButton loading={loading} disable={loading} variant="white" type="cancel" cn="u_ml-10" onClick={() => handle.discard()}/>
                            <UButton loading={loading} disable={loading} variant="blue" type="save" cn="u_ml-10" onClick={() => handle.save()}/>
                        </div>
                    )}
                </div>
            </div>}

            <div className="u_overflow-y-auto">
                <div className="u_content-subheader u_p-20">
                    <h5>Company Details</h5>
                </div>
                <div className={"u_mx-20 u_mt-20"}>
                    <div className={"u_flex u_flex-align u_mb-20"}>
                        {/* Company logo */}
                        <div className="u_left-company-logo u_mr-25">
                            <label className="u_label u_flex u_align-center u_mb-10">
                                Company Logo
                                <UPopup inModal params={{className: "u_tooltip u_tooltip-full"}}
                                        desc={
                                            <span>
                                            Logo resolution should be 100*100 with 1 MB size only. <br/>
                                            Supported file formats: JPG, JPEG, PNG. <br/>
                                            This will appear on all your invoices.
                                        </span>
                                        }
                                >
                                    <span className="u_rollover u_cp u_flex u_ml-10">
                                        <Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18}/>
                                    </span>
                                </UPopup>
                            </label>

                            <div className="u_upload-photo-left" {...getLogoRootProps()}>
                                <div className="u_upload-photo-inner u_flex u_align-center u_content-center u_flex-col">
                                    {logoPreview ? (
                                        <div className={`u_preview-img ${logoUploadPercentage > 0 ? 'u_preview-img-loading' : ''}`}>
                                            <img src={logoPreview} alt="Company Logo"/>

                                            {logoUploadPercentage <= 0 && !props?.readonly && _S_GI?.update && (
                                                <ul className="u_profile-document-preview-options u_flex u_align-center" >
                                                    <li className="u_mr-10 u_cp" onClick={() => handle?.view('logo',logoPreview)}>
                                                        <Icon.Eye fill={COLOR.u_blue} size={18} />
                                                    </li>
                                                    <li className="u_mr-10 u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        downloadFile(logoPreview, 'logo');
                                                    }}>
                                                        <Icon.Download fill={COLOR.u_blue} size={18} />
                                                    </li>
                                                    <li className="u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        handle.removeLogo();
                                                    }}>
                                                        <Icon.Delete fill={COLOR.u_blue} size={18}/>
                                                    </li>
                                                </ul>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="u_preview-drag">
                                            {logoUploadPercentage <= 0 && (
                                                <React.Fragment>
                                                    <Icon.Upload fill={COLOR.u_icon_bg} size={30}/>
                                                    <p className="u_mt-5 u_mb-5">Upload Logo</p>
                                                    <label className="u_block u_cp">
                                                        <input
                                                            type="file"
                                                            className="img_file_input"
                                                            id="u_upload_new"
                                                            onChange={(e) => handle?.fileChange(e, 'logo')}
                                                            autoComplete="off"
                                                            accept="image/png, image/jpg, image/jpeg"
                                                        />
                                                    </label>
                                                </React.Fragment>
                                            )}
                                        </div>
                                    )}
                                    {logoUploadPercentage > 0 && (
                                        <UFileProgressBar uploadPercentage={logoUploadPercentage} isShowPer={true}/>
                                    )}
                                </div>
                            </div>
                        </div>
                        {/* Signature Upload */}
                        <div className="u_left-company-logo u_mr-25">
                            <label className="u_label u_flex u_align-center u_mb-10">
                                Authorized Signature
                                <UPopup inModal params={{className: "u_tooltip u_tooltip-full"}}
                                        desc={
                                            <span>
                                            Signature resolution should be clear and visible.<br/>
                                            Supported file formats: JPG, JPEG, PNG.<br/>
                                            This will appear on all your invoices.
                                        </span>
                                        }
                                >
                                    <span className="u_rollover u_cp u_flex u_ml-10">
                                        <Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18}/>
                                    </span>
                                </UPopup>
                            </label>

                            <div className="u_upload-photo-left" {...getSignatureRootProps()}>
                                <div className="u_upload-photo-inner u_flex u_align-center u_content-center u_flex-col">
                                    {signaturePreview ? (
                                        <div className={`u_preview-img ${signatureUploadPercentage > 0 ? 'u_preview-img-loading' : ''}`}>
                                            <img src={signaturePreview} alt="Authorized Signature"/>

                                            {signatureUploadPercentage <= 0 && !props?.readonly && _S_GI?.update && (
                                                <ul className="u_profile-document-preview-options u_flex u_align-center">

                                                    <li className="u_mr-10 u_cp" onClick={() => handle?.view('signature', signaturePreview)}>
                                                        <Icon.Eye size={16} fill={COLOR.u_blue} />
                                                    </li>
                                                    <li className="u_mr-10 u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        downloadFile(signaturePreview, 'signature');
                                                    }}>
                                                        <Icon.Download fill={COLOR.u_blue} size={16} />
                                                    </li>
                                                    <li className="u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        handle.removeSignature();
                                                    }}>
                                                        <Icon.Delete fill={COLOR.u_blue} size={18}/>
                                                    </li>
                                                </ul>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="u_preview-drag">
                                            {signatureUploadPercentage <= 0 && (
                                                <React.Fragment>
                                                    <Icon.Upload fill={COLOR.u_icon_bg} size={30}/>
                                                    <p className="u_mt-5 u_mb-5">Upload Signature</p>
                                                    <label className="u_block u_cp">
                                                        <input
                                                            type="file"
                                                            className="img_file_input"
                                                            id="u_upload_signature_new"
                                                            onChange={(e) => handle?.fileChange(e, 'signature')}
                                                            autoComplete="off"
                                                            accept="image/png, image/jpg, image/jpeg"
                                                        />
                                                    </label>
                                                </React.Fragment>
                                            )}
                                        </div>
                                    )}
                                    {signatureUploadPercentage > 0 && (
                                        <UFileProgressBar uploadPercentage={signatureUploadPercentage} isShowPer={true}/>
                                    )}
                                </div>
                            </div>
                        </div>
                        {/* QR Code Upload */}
                        <div className="u_left-company-logo u_w-200">
                            <label className="u_label u_flex u_align-center u_mb-10">
                                QR Code
                                <UPopup inModal params={{ className: "u_tooltip u_tooltip-full" }}
                                        desc={
                                            <span>
                                            QR code resolution should be clear and scannable.<br />
                                            Supported file formats: JPG, JPEG, PNG.<br />
                                            This will appear on all your invoices.
                                        </span>
                                        }
                                >
                                    <span className="u_rollover u_cp u_flex ">
                                        <Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18} />
                                    </span>
                                </UPopup>
                            </label>

                            <div className="u_upload-photo-left" {...getQrCodeRootProps()}>
                                <div className="u_upload-photo-inner u_flex u_align-center u_content-center u_flex-col">
                                    {qrCodePreview ? (
                                        <div className={`u_preview-img u_px-7  ${qrCodeUploadPercentage > 0 ? 'u_preview-img-loading' : ''}`}>
                                            <img src={qrCodePreview} alt="QR Code" />

                                            {qrCodeUploadPercentage <= 0 && !props?.readonly && _S_GI?.update && (
                                                <ul className="u_profile-document-preview-options u_flex u_align-center">

                                                    <li className="u_mr-10 u_cp" onClick={() => handle?.view('qrCode', qrCodePreview)}>
                                                        <Icon.Eye size={16} fill={COLOR.u_blue} />
                                                    </li>
                                                    <li className="u_mr-10 u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        downloadFile(qrCodePreview, 'qrCode');
                                                    }}>
                                                        <Icon.Download fill={COLOR.u_blue} size={16} />
                                                    </li>
                                                    <li className="u_cp" onClick={(e) => {
                                                        e.stopPropagation();
                                                        handle.removeQrCode();
                                                    }}>
                                                        <Icon.Delete fill={COLOR.u_blue} size={18} />
                                                    </li>
                                                </ul>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="u_preview-drag u_px-7">
                                            {qrCodeUploadPercentage <= 0 && (
                                                <React.Fragment>
                                                    <Icon.Upload fill={COLOR.u_icon_bg} size={30} />
                                                    <p className="u_mt-5 u_mb-5">Upload QR Code</p>
                                                    <label className="u_block u_cp">
                                                        <input
                                                            type="file"
                                                            className="img_file_input"
                                                            id="u_upload_qrcode_new"
                                                            onChange={(e) => handle?.fileChange(e, 'qrCode')}
                                                            autoComplete="off"
                                                            accept="image/png, image/jpg, image/jpeg"
                                                        />
                                                    </label>
                                                </React.Fragment>
                                            )}
                                        </div>
                                    )}
                                    {qrCodeUploadPercentage > 0 && (
                                        <UFileProgressBar uploadPercentage={qrCodeUploadPercentage} isShowPer={true} />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Company Details */}
                    <div className="u_row">
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="Name" hasError={validator.current.message('name', allValues?.name, 'required')}>
                                <input
                                    value={allValues?.name || ''}
                                    name="name"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "name")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="Address1" hasError={validator.current.message('address1', allValues?.address1, 'required')}>
                                <input
                                    value={allValues?.address1 || ''}
                                    name="address1"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "address1")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="Address2" hasError={validator.current.message('address2', allValues?.address2, 'required')}>
                                <input
                                    value={allValues?.address2 || ''}
                                    name="address2"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "address2")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput
                                select
                                asterisk
                                label="Country"
                                hasError={validator.current.message('country', allValues?.country, 'required')}
                                selectValue={allValues?.country || !_S_GI?.update}
                            >
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={countryOptions}
                                    value={countryOptions.find(o => o.value === allValues?.country) || null}
                                    onChange={(e) => {
                                        setAllValues(prev => ({...prev, country: e?.value, state: null}));
                                        setIsChange(true);
                                    }}
                                    maxMenuHeight={120}
                                    isDisabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>

                        <div className="u_col-4 u_mb-20">
                            <UInput
                                select
                                asterisk
                                label="State"
                                hasError={validator.current.message('state', allValues?.state, 'required')}
                                selectValue={allValues?.state}
                            >
                                <Select
                                    className="u_input-select-inner"
                                    classNamePrefix="u_select"
                                    options={stateOptions}
                                    value={stateOptions.find(o => o.value === allValues?.state) || null}
                                    onChange={(e) => {
                                        setAllValues(prev => ({...prev, state: e?.value}));
                                        setIsChange(true);
                                    }}
                                    noOptionsMessage={() => 'Please Select Country'}
                                    maxMenuHeight={120}
                                    isDisabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="City" hasError={validator.current.message('city', allValues?.city, 'required')}>
                                <input
                                    value={allValues?.city || ''}
                                    name="city"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "city")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="Pincode" hasError={validator.current.message('zip', allValues?.zip, 'required')}>
                                <input
                                    value={allValues?.zip || ''}
                                    name="zip"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "zip")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="GST" hasError={validator.current.message('gst', allValues?.gst, 'required')}>
                                <input
                                    value={allValues?.gst || ''}
                                    name="gst"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "gst")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="URL" hasError={validator.current.message('url', allValues?.url, 'required')}>
                                <input
                                    value={allValues?.url || ''}
                                    name="url"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "url")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="PAN" hasError={validator.current.message('pan', allValues?.pan, 'required')}>
                                <input
                                    value={allValues?.pan || ''}
                                    name="pan"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "pan")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} label="HSN / SAC" hasError={validator.current.message('sac', allValues?.sac, 'required')}>
                                <input
                                    type="Number"
                                    value={allValues?.sac || ''}
                                    name="sac"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "sac")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} className={"u_fix-input"} infoLabel="%" label="CGST" hasError={validator.current.message('cgst', allValues?.cgst, 'required|numeric|min:0,num|max:100,num')}>
                                <input
                                    value={allValues?.cgst || ''}
                                    name="cgst"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "cgst")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} className={"u_fix-input"} infoLabel="%" label="SGST" hasError={validator.current.message('sgst', allValues?.sgst, 'required|numeric|min:0,num|max:100,num')}>
                                <input
                                    value={allValues?.sgst || ''}
                                    name="sgst"
                                    placeholder=" "
                                    className="u_login-input"
                                    onChange={(e) => handle?.onChange(e, "sgst")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                        <div className="u_col-4 u_mb-20">
                            <UInput asterisk isLoading={loading} className={"u_fix-input"} infoLabel="%" label="IGST" hasError={validator.current.message('igst', allValues?.igst, 'required|numeric|min:0,num|max:100,num')}>
                                <input
                                    value={allValues?.igst || ''}
                                    name="igst"
                                    placeholder=" "
                                    className={"u_login-input"}
                                    onChange={(e) => handle?.onChange(e, "igst")}
                                    disabled={props?.readonly || !_S_GI?.update}
                                />
                            </UInput>
                        </div>
                    </div>
                </div>

                {/* Bank Details */}
                <div>
                    <div className="u_content-subheader u_p-20"><h5>Bank Details</h5></div>
                    <div className="u_mx-20 u_mt-20">
                        <div className="u_row">
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk label="Bank Name" select selectValue={allValues?.bankDetails?.bankName}
                                        hasError={validator.current.message('bank name', allValues?.bankDetails?.bankName, 'required')}>
                                    <Select
                                        className="u_input-select-inner"
                                        classNamePrefix="u_select"
                                        options={_BL?.data}
                                        placeholder=" "
                                        name='bankName'
                                        value={_BL?.data?.find(opt => opt.value === allValues?.bankDetails?.bankName) || null}
                                        onChange={(e) => handle?.onChange(e, "bankName", "bankDetails")}
                                        maxMenuHeight={120}
                                        getOptionLabel={(option) => option.label}
                                        getOptionValue={(option) => option.value}
                                        isDisabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="Account Name" hasError={validator.current.message('account name', allValues?.bankDetails?.accountName, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.accountName || ''}
                                        name="accountName"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "accountName", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="Account Number" hasError={validator.current.message('account number', allValues?.bankDetails?.accountNumber, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.accountNumber || ''}
                                        name="accountNumber"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "accountNumber", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="IFSC" hasError={validator.current.message('ifsc', allValues?.bankDetails?.ifsc, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.ifsc || ''}
                                        name="ifsc"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "ifsc", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="Address" hasError={validator.current.message('address', allValues?.bankDetails?.address, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.address || ''}
                                        name="address"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "address", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="UPI ID" hasError={validator.current.message('upi id', allValues?.bankDetails?.upiId, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.upiId || ''}
                                        name="upiId"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "upiId", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                            <div className="u_col-4 u_mb-20">
                                <UInput asterisk isLoading={loading} label="Swift Code" hasError={validator.current.message('swift code', allValues?.bankDetails?.swiftCode, 'required')}>
                                    <input
                                        value={allValues?.bankDetails?.swiftCode || ''}
                                        name="swiftCode"
                                        placeholder=" "
                                        className="u_login-input"
                                        onChange={(e) => handle?.onChange(e, "swiftCode", "bankDetails")}
                                        disabled={props?.readonly || !_S_GI?.update}
                                    />
                                </UInput>
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    <div className="u_content-subheader u_p-20">
                        <h5>Prefix</h5>
                    </div>
                    <div className="u_mx-20 u_mt-20">
                        <div className={"u_flex u_w-full"}>
                            <div className={"u_col-4 u_pl-0"}>
                                <h6 className="u_mb-15 ">Invoice</h6>
                                <div className="u_row">
                                    <div className="u_col-3 u_mb-20">
                                        <UInput asterisk label="Prefix" hasError={validator.current.message('invoice prefix', allValues?.invoicePrefix, 'required')}>
                                            <input
                                                value={allValues?.invoicePrefix || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "invoicePrefix")}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-8 u_mb-20">
                                        <UInput asterisk label="Number" hasError={validator.current.message('invoice prefix number', allValues?.invoicePrefixNumber, 'required')}>
                                            <input
                                                type="number"
                                                value={allValues?.invoicePrefixNumber || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "invoicePrefixNumber")}
                                                onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                </div>
                            </div>
                            <div className={"u_col-4"}>
                                <h6 className="u_mb-15">Payment Receipt</h6>
                                <div className="u_row">
                                    <div className="u_col-3 u_mb-20 ">
                                        <UInput label="Prefix" hasError={false}>
                                            <input
                                                value={allValues?.receiptPrefix || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "receiptPrefix")}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-8 u_mb-20">
                                        <UInput label="Number" hasError={false}>
                                            <input
                                                type="number"
                                                value={allValues?.receiptPrefixNumber || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "receiptPrefixNumber")}
                                                onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                </div>
                            </div>
                            <div className={"u_col-4 u_pr-0"}>
                                <h6 className="u_mb-15">Proforma Invoice</h6>
                                <div className="u_row">
                                    <div className="u_col-3 u_mb-20 ">
                                        <UInput asterisk label="Prefix" hasError={validator.current.message('proforma invoice prefix', allValues?.proformaInvoicePrefix, 'required')}>
                                            <input
                                                value={allValues?.proformaInvoicePrefix || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "proformaInvoicePrefix")}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                    <div className="u_col-8 u_mb-20">
                                        <UInput asterisk label="Number" hasError={validator.current.message('proforma invoice prefix number', allValues?.proformaInvoicePrefixNumber, 'required')}>
                                            <input
                                                type="number"
                                                value={allValues?.proformaInvoicePrefixNumber || ''}
                                                className="u_login-input"
                                                onChange={(e) => handle.onChange(e, "proformaInvoicePrefixNumber")}
                                                onKeyDown={e => ["e", "E", "+", "-"].includes(e.key) && e.preventDefault()}
                                                disabled={props?.readonly || !_S_GI?.update}
                                            />
                                        </UInput>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    <div className="u_content-subheader u_p-20">
                        <h5>Terms & Conditions</h5>
                    </div>
                    <div className={`u_w-full u_px-20 u_my-20 ${props?.readonly || !_S_GI?.update ? "u_disable" : ""}`}>
                        <TinyMceEditor  title="" name={props?.name} value={allValues?.termsAndConditions} onChange={e => handle.onChange(e, 'termsAndConditions')}/>
                    </div>
                </div>
            </div>
            {viewHistory?.open && <CompanyActivityLog globalInvoice={true} close={handle.closeHistory} />}
            {previewParams && <UFilePreview
                files={previewParams.files}
                initialIndex={previewParams.initialIndex}
                onClose={() => setPreviewParams(null)}
                onDelete={!props?.readonly && _S_GI?.update ? () => {
                    const type = previewParams?.type;
                    setPreviewParams(null);
                    if (type === 'logo') handle.removeLogo();
                    else if (type === 'signature') handle.removeSignature();
                    else if (type === 'qrCode') handle.removeQrCode();
                } : undefined}
            />}
        </React.Fragment>
    );
};

export default Invoice;