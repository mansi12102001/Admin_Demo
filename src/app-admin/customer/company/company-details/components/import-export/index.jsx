import React, {useCallback, useEffect, useState} from 'react';
import UPopup from "ubs-framework/v2/UPopup";
import SideModal from "../../../../../../common/components/side-modal";
import {useDispatch, useSelector} from "react-redux";
import {exportModule, importModule} from "../../../../../../store/action/organization";
import {useParams} from "react-router-dom";
import {COLOR, FILE} from "../../../../../../common/constant";
import {useDropzone} from "react-dropzone";
import useUAlert from "ubs-framework/v2/UAlert";
import * as Icon from 'ubs-icons';
import ImportExportHistory from "./history";
import Select from "react-select";
import {getKeyName} from "ubs-framework/v2/common/function";

const ImportExport = React.memo((props) => {
    let {orgId} = useParams();
    const _UR = useSelector((e) => e.auth.uacRole)
    const _CD = useSelector((e) => e.auth.companyDetail)

    const alert = useUAlert()
    const dispatch = useDispatch()
    const [file, setFile] = useState('');
    const [loader, setLoader] = useState(false);
    const [disable, setDisable] = useState(false);
    const [dragEnter, setDragEnter] = useState(false);
    const [viewHistory, setViewHistory] = useState({
        open: false,
    });
    const [ie, setIe] = useState({
        listOpen: false,
        done: 0,
        errorList: [],
        alreadyRegistered: [],
        headers: [],
        sheet: []
    });

    /** Financial year */
    const getYears = (count = 0) => {
        let years = [];

        let financialDate = new Date();
        if (_CD?.startAt || _CD?.createdAt) financialDate = _CD?.startAt || _CD?.createdAt;
        let companyYear = new Date(financialDate)?.getFullYear();
        let currentYear = new Date()?.getFullYear();
        let startYear = (new Date(financialDate)?.getMonth() + 1) > 3 ? companyYear : companyYear - 1;
        let endYear = (new Date()?.getMonth() + 1) > 3 ? currentYear + 1 : currentYear;
        for (let index = startYear; index < endYear; index++) years.push({label: `${index} - ${index + 1}`, value: `${index}-${index + 1}`})
        return years;
    }
    const Year = getYears(new Date(_CD?.startAt || _CD?.createdAt).getMonth() >= 4 ? 0 : -1);

    const [selectedYear, setSelectedYear] = useState('');
    const downloadXLSL = () => {
        if (orgId && !disable) {
            setDisable(true)
            let data = {
                orgId: orgId
            }
            if (props?.name === 'Previous Salary') {
                data.startYear = selectedYear?.value?.split('-')[0] || Year[0]?.value?.split('-')[0]
                data.endYear = selectedYear?.value?.split('-')[1] || Year[0]?.value?.split('-')[1]
            }

            dispatch(exportModule(props.exportEndPoint, data, () => {
                setDisable(false)
            }))
        }
    }

    const onDrop = useCallback(acceptedFiles => {
        if (FILE.ELSXFILES.exec(acceptedFiles[0]?.name)) {
            let sizeError = false;
            sizeError = acceptedFiles[0].size / 1024 / 1024 > 10;
            if (!sizeError) {
                setFile(acceptedFiles)
                prepareFiles(acceptedFiles);
            } else {
                alert.show({title: 'Something went wrong.', description: `Files must smaller than 10 MB!`})
            }
        } else {
            alert.show({title: 'Something went wrong.', description: 'Unsupported File.'})
        }
    }, [props]);

    const {getRootProps, getInputProps, isDragActive} = useDropzone({
        onDrop,
        multiple: false,
        accept: 'application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    const prepareFiles = async (data) => {
        if (data.length <= 1) {
            let sizeError = false;
            const fileArray = Object.assign([], data);
            for (let i = 0; i < fileArray.length; i++) {
                if (!sizeError) sizeError = fileArray[i].size / 1024 / 1024 > 10;
            }

            if (!sizeError) {
                let myFiles = [];
                const number = data.length;
                for (let i = 0; i < number; i++) {
                    const name = fileArray[i]?.name?.split('.');
                    const ext = name[name.length - 1];
                    if (FILE.ELSXFILES.exec(fileArray[i]?.name)) {
                        if (!FILE.EXCLUDES.includes(ext)) {
                            await isThisAFile(fileArray[i]).then(validFile => {
                                myFiles.push(validFile);
                            }).catch(error => {
                            });
                            uploadCSV(myFiles)
                        }
                    } else {
                        alert.show({title: 'Something went wrong.', description: 'Unsupported File.'})
                    }
                }

            } else {
                setFile(null);
                alert.show({title: 'Something went wrong.', description: `Files must smaller than 10 MB!`})

            }
        } else {
            alert.show({title: 'Something went wrong.', description: 'You can only upload one file at a time.'})
            setFile('');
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


    const uploadCSV = (files) => {
        if (!loader) {
            setLoader(true)
            const body = {event: props.importEvent, data: {}, orgId: orgId};

            const formData = new FormData();
            formData.append('body', JSON.stringify(body));
            formData.append('file', files[0]);

            dispatch(importModule(formData, res => {
                setLoader(false)
                if (res.data) setIe({
                    ...ie,
                    listOpen: true,
                    done: res.data.done || 0,
                    errorList: res.data.errorList || [],
                    alreadyRegistered: res.data.alreadyRegistered || [],
                    headers: res.data.headers || [],
                    sheet: res.data.Sheets || []
                })
            }))
        }
    }


    const onDragEnter = (event) => {
        if (event.target.className === "u_org-dashboard" || "u_upload-photo-inner") {

        }
    }

    const dragLeave = (event) => {
        if (event.target.className === "u_org-dashboard" || "u_upload-photo-inner") {
            event.target.style.border = "";
        }
    }

    const allowDrop = (event) => {
        event.preventDefault();
    }

    const drop = (event) => {
        event.preventDefault();
    }
    useEffect(() => {
        setFile(null)
        setIe({
            listOpen: false,
            done: 0,
            errorList: [],
            alreadyRegistered: [],
            headers: [],
            sheet: [],
        })
    }, [location?.pathname]);

    const handle = {
        changeYear: e => {
            setSelectedYear(e)
        }
    }

    return (
        <React.Fragment>
            <div className="u_org-details u_bg-white u_h-full">
                <div className="u_org-heading u_bb-light u_p-10">
                    <h2>{props?.name} Import/Export</h2>
                    <div className="u_flex">
                        {((_CD?.startAt || _CD?.createdAt) && props?.name === 'Previous Salary') && <div className={`u_filters u_filters-select-active u_mr-10`}>
                            <div className="u_form-group">
                                <Select classNamePrefix="u_select"
                                        value={getKeyName(Year, selectedYear)}
                                        options={Year}
                                        defaultValue={Year[0]}
                                        onChange={(e) => handle.changeYear(e)}
                                        placeholder="Select Financial Year"
                                        menuPlacement={'auto'}
                                        maxMenuHeight={150}
                                        isSearchable={false}
                                >
                                </Select>
                            </div>
                        </div>}

                        <div className="u_mr-10">
                            <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>Activity Log</span>}
                            >
                                <div className="u_icon-rollover u_filters-icon u_cp"
                                     onClick={() => setViewHistory({open: true})}>
                                    <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                                </div>
                            </UPopup>
                        </div>
                        {true && <UPopup
                            params={{className: "u_tooltip"}}
                            desc={<span>Download Sample File Format</span>}
                        >
                            <div className="u_icon-rollover u_filters-icon u_cp" onClick={downloadXLSL}>
                                <Icon.Download fill={COLOR.u_icon_bg} size={18}/>
                            </div>
                        </UPopup>}
                    </div>
                </div>
                <div
                    className={`u_org-dashboard ${!true ? "u_disable" : ""}`}
                    id={props.name + '-import'} onDragEnter={(e) => onDragEnter(e)}
                    onDragLeave={(e) => dragLeave(e)}
                    onDrop={(e) => drop(e)}
                    onDragOver={(e) => allowDrop(e)}>
                    <div
                        className={`u_upload-photo u_p-15 u_flex u_align-center u_content-center u_t-center u_flex-col`} {...getRootProps({onClick: e => e.stopPropagation()})}>
                        {file && !loader ? <div
                                className="u_upload-photo-inner u_flex u_align-center u_content-center u_t-center u_flex-col">
                                <Icon.XLS size={56} fill={COLOR.u_blue}/>
                                {/*<p className="u_mt-15 u_one-line">{file[0]?.name}</p>*/}
                            </div> :
                            loader ?
                                <div
                                    className="u_upload-photo-inner u_flex u_align-center u_content-center u_t-center u_flex-col">
                                    <Icon.Preloader/>
                                    <p className="u_mt-15 u_one-line">Uploading File please wait..</p>
                                </div>
                                :
                                <div
                                    className="u_upload-photo-inner u_flex u_align-center u_content-center u_t-center u_flex-col">
                                    <Icon.Upload size={56} fill={COLOR.u_blue}/>
                                    <p className="u_mt-15">Drag & Drop File Here</p>
                                    <p className="u_mt-15 u_mb-15">OR</p>
                                    <label className="u_relative u_block u_cp">Browse File
                                        <input type="file" className="img_file_input" {...getInputProps()}
                                               autoComplete="off"/>
                                    </label>
                                </div>}
                        {file && !loader &&
                        <div className="u_choose-input u_choose-input-lable u_mt-15">
                            <div className="u_upload-photo-inner">
                                <label className="u_relative u_block u_cp">Browse File
                                    <input type="file" className="img_file_input" id="u_upload" {...getInputProps()}
                                           accept='.xlsx, .xls' autoComplete="off"/>
                                </label>
                            </div>
                        </div>
                        }
                    </div>
                    <div className="u_import-note u_flex u_pt-15">
                        <p className="u_pr-20">Date Format : <strong>DD-MM-YYYY</strong></p>
                        <p>All Fields are required</p>
                    </div>
                </div>
            </div>

            {ie?.listOpen &&
            <SideModal
                open={ie?.listOpen}
                name={`Verify ${props.name} Data`}
                maxWidth={1600}
                onClose={() => setIe({
                    ...ie,
                    listOpen: false,
                    done: 0,
                    errorList: [],
                    alreadyRegistered: [],
                    headers: []
                })}
                header={<h4>Verify {props.name} Data</h4>}
                footer={''}
                className={'u_overflow-auto'}
            >
                <div className="u_overflow-hidden u_ie">
                    {/****************************************************
                     Error imported Sheets(Previous salary import/export): Show this in red background
                     ***************************************************/}
                    {!!ie?.sheet?.length &&
                    <div className="u_ie-error">
                        <h5>{props?.name === 'Previous Salary' ? 'Sheet Data' : 'Something went wrong with below data'}</h5>
                        <div
                            className=" -nowrap -no-sticky u_overflow-auto u_bg-red u_table-resource u_table-resource-nowrap u_table-resource-left">
                            <table>
                                <thead className="-header">
                                <tr>
                                    <th>Row</th>
                                    <th>Status</th>
                                </tr>
                                </thead>
                                <tbody>
                                {ie?.sheet?.map((data, i) => {
                                    return (
                                        <tr key={i}>
                                            <td>{data?.sheet}</td>
                                            <td>
                                                <ul>
                                                    {!!data?.userError?.length && data?.userError?.map((userError, j) => {
                                                        return <li key={j} className="u_block u_border-bottom u_mb-5">
                                                            {Object.keys(userError)?.map((data, k) => {
                                                                return <span className="u_block u_mb-5" key={k}>{data} - {userError[data]}</span>
                                                            })}
                                                        </li>
                                                    })}
                                                    {!!data?.error?.length && data?.error?.map(e => {
                                                        return <li key={e}>{e}</li>
                                                    })}

                                                    {data?.error?.length === 0 && data?.userError?.length === 0 && <li className="u_color-green">Data Imported Successfully!</li>}
                                                </ul>
                                            </td>
                                        </tr>
                                    )
                                })}
                                </tbody>
                            </table>
                        </div>
                    </div>}


                    {/****************************************************
                     Successfully imported: Show this in Green background
                     ***************************************************/}
                    {ie.errorList?.length === 0 && typeof ie.done === 'number' && <div className="u_ie-success">
                        <div className="u_successfully u_p-20">
                            <h5>{ie.errorList?.length !== 0 ? 0 : ie.done} {props.name}s data imported successfully</h5>
                        </div>
                    </div>}

                    {/****************************************************
                     Error imported: Show this in red background
                     ***************************************************/}
                    {ie.errorList?.length !== 0 && <div className="u_ie-error">
                        <h5>Something went wrong with below data</h5>
                        <div
                            className=" -nowrap -no-sticky u_overflow-auto u_bg-red u_table-resource u_table-resource-nowrap u_table-resource-left">
                            {(props.importEvent === "hrms|master|employee|import" || props.importEvent === 'hrms|master|employee|agreement|import' || props.importEvent === 'hrms|master|employee|jobinfo|import' || props.importEvent === 'hrms|master|employee|salaryinfo|import') ? (
                                <table>
                                    <thead className="-header">
                                    <tr>
                                        <th>Row Number</th>
                                        <th>Errors</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {ie.errorList?.map((data, i) => {
                                        return (
                                            <tr key={i}>
                                                <td>{data?.row}</td>
                                                <td>
                                                    <ul>
                                                        {data?.errors?.map(e => {
                                                            return <li key={e}>{e}</li>
                                                        })}
                                                    </ul>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                    </tbody>
                                </table>
                            ) : (
                                <table>
                                    <thead className="-header">
                                    <tr>
                                        {ie.headers.map(h => <th key={h}>{h}</th>)}
                                        <th>Error</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {ie?.errorList?.map((data, i) => {
                                        return (
                                            <tr key={i}>
                                                {ie?.headers?.map(h => <td key={h}>{data?.[h] ? data?.[h] : '?'}</td>)}
                                                <td>{typeof data?.error === 'string' ? (data?.error || '-') : data?.error?.map((e,j) => <p key={j}>{e?.message}<br/></p>)}</td>
                                            </tr>
                                        )
                                    })}
                                    </tbody>
                                </table>
                            )}
                            {ie.errorList?.length === 0 &&
                            <h4 className="u_ie-no-data">There is no any error in imported XLSX</h4>}
                        </div>
                    </div>}

                    {/****************************************************
                     Duplicate imported: Show this in normal background
                     ***************************************************/}
                    {ie.alreadyRegistered?.length !== 0 && <div className="u_ie-duplicate">
                        <h5>Already Register Data</h5>
                        <div className=" -nowrap -no-sticky u_overflow-auto u_table-resource u_table-resource-nowrap">
                            <table>
                                <thead className="-header">
                                <tr>
                                    {ie.headers.map(h => <th key={h}>{h}</th>)}
                                </tr>
                                </thead>
                                <tbody>
                                {ie.alreadyRegistered?.map((data) => {
                                    return (
                                        <tr>
                                            {ie.headers.map(h => <td
                                                key={h}>{data?.[h] ? (data[h]?.name ? data[h]?.name : data[h]) : '?'}</td>)}
                                        </tr>
                                    )
                                })}
                                </tbody>
                            </table>
                            {ie.alreadyRegistered?.length === 0 &&
                            <h4 className="u_ie-no-data">There is no any duplicate entry in imported XLSX</h4>}
                        </div>
                    </div>}
                </div>
            </SideModal>}
            {
                viewHistory.open && <ImportExportHistory open={viewHistory?.open} onClose={() => {
                    setViewHistory({open: false})
                }}/>
            }
        </React.Fragment>
    );
});

export default ImportExport;
