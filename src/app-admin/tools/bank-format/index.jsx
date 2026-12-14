import React, {useEffect, useRef, useState} from 'react';
import Header from "../../../common/components/header";
import SubHeader from "../../../common/components/sub-header";
import URadio from "ubs-framework/v2/URadio";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import * as Icon from 'ubs-icons';
import Pagination from 'ubs-framework/v2/common/UPagination';
import UPopup from "ubs-framework/v2/UPopup";
import {useHistory} from "react-router-dom"
import {useDispatch, useSelector} from "react-redux";
import {ASSIGN_CONSTANT, BANK_FORMAT_TYPE, COLOR, LIMIT} from "../../../common/constant";
import {cloneBankFormat, downloadFormat, getBankList, removeBankFormat} from "../../../store/action/banks";
import {setDate, getName, notificationToast} from "ubs-framework/v2/common/function";
import useDebouncedEffect from "use-debounced-effect/src";
import SideModal from "../../../common/components/side-modal";
import UButton from "ubs-framework/v2/UButton";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import SimpleReactValidator from "simple-react-validator";
import ConfirmationModal from "../../../common/components/UPopup/ConfirmationModal";
import NoDataFound from "ubs-framework/v2/no-data-found";
import {bankService} from "../../../store/service";
import UAssign from "../../../common/components/UAssign";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import useUAC from "ubs-framework/v2/hooks/useUAC";


const BankFormatList = (props) => {
    const history = useHistory();
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new SimpleReactValidator({
        element: (message, className) => <>{message}</>,
        autoForceUpdate: {forceUpdate}
    }));
    const _T_BF = useUAC("tools", "bankFormat")
    const _BL = useSelector((e) => e.auth.bankList);
    const [flag, setflag] = useState(true);
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('')
    const [loader, setLoader] = useState(false);
    const [active, setActive] = useState(null);
    const [allValues, setAllValues] = useState({
        bank: {},
        separatedBy: '',
        format: BANK_FORMAT_TYPE?.XSL
    })
    const [deleteBankFormat, setDeleteBankFormat] = useState({
        open: false,
        id: "",
        text: "",
        name: ""
    });
    const [assignData, setAssignData] = useState({user: [], assignEmployee: []});
    const [openAssign, setOpenAssign] = useState(null);
    const [assignDataLoading, setAssignDataLoading] = useState(true);
    const [activeBank, setActiveBank] = useState({});
    const [totalRecords, setTotalRecords] = useState(0);


    const assign = {
        open: (data) => {
            setOpenAssign({_id: data?._id, name: 'Geo Location'})
            setAssignDataLoading(true)
            setTimeout(() => bankService.companyList('').then(res => {
                setAssignDataLoading(false)
                setAssignData({
                    user: res.rows,
                    assignEmployee: data?.assignCompany,
                })
            }), 500)
            setActiveBank(data)
        },
        close: () => {
            setAssignData({user: [], assignEmployee: []})
            setOpenAssign(null)
        }
    }

    useEffect(() => {
        getBank();
    }, [_BL?.search])

    const getBank = () => {
        setflag(true);
        const params = {
            "limit": _BL?.limit,
            "currentPage": _BL?.currentPage,
        }
        if (_BL?.search?.length >= LIMIT?.SEARCH_CHARACTER) {
            params.search = _BL?.search
        }

        dispatch(getBankList(params, res => {
            if (res.statusCode === 200) {
                setTotalRecords(res?.totalRecords)
                setflag(false)
            }
        }))
    }

    const addBank = () => {
        history?.push('/tools/add-bank');
    }
    const searchCancel = () => {
        setSearch('');
    }

    useDebouncedEffect(() => {
        dispatch({type: 'BANK_LIST', payload: {search: search}})
    }, LIMIT?.DE_BOUNCING_TIME_OUT, [search]);

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        setflag(true)
        dispatch(getBankList({limit: data?.limit, currentPage: data?.currentPage,}, res => {
            if (res.statusCode === 200) {
                setflag(false)
            }
        }))
    }

    const editFormat = (id) => {
        history.push(`/tools/edit-bank/${id}`);
    }

    const handle = {
        change: (e, name) => {
            if (BANK_FORMAT_TYPE?.XSL || BANK_FORMAT_TYPE?.PDF) {
                if (validator?.current?.fields) validator.current.fields = {}
            }
            setAllValues({...allValues, [name]: e});
        },
        download: () => {
            if (validator?.current?.allValid()) {
                setLoader(true);
                let param = {
                    bankFormatId: active?._id,
                    formatType: allValues?.format
                }
                if ([BANK_FORMAT_TYPE?.NOTEPAD, BANK_FORMAT_TYPE?.CSV]?.includes(allValues?.format)) {
                    param.separatedBy = allValues?.separatedBy
                }
                dispatch(downloadFormat(param, res => {
                    if (res.statusCode === 200) {
                        if (res?.url) window.open(res?.url, '_blank');
                        setflag(false);
                        setOpen(false);
                        setLoader(false);
                    } else {
                        setLoader(false);
                        setActive(null);
                    }
                }))
            } else {
                validator?.current?.showMessages();
            }
        }
    }

    const deleteFormat = (id, name) => {
        validator?.current?.hideMessages()
        setDeleteBankFormat({...deleteBankFormat, id: id, open: true, name: name})
    }
    const confirmDelete = () => {
        if (validator?.current?.allValid()) {
            dispatch(removeBankFormat({_id: deleteBankFormat.id}, res => {
                if (res.statusCode === 200) {
                    notificationToast("success", "Delete", "Successfully Deleted.");
                    setDeleteBankFormat({open: false})
                    getBank()
                    dispatch({
                        type: "BANK_LIST",
                        payload: {
                            limit: _BL?.limit,
                            currentPage: (_BL?.list?.length === 1 && _BL?.currentPage > 1) ? _BL?.currentPage - 1 : _BL?.currentPage
                        }
                    })
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }

    const cloneFormat = (id) => {
        dispatch(cloneBankFormat({_id: id}, res => {
            if (res.statusCode === 200) {
                notificationToast("success", "Clone", "Bank format copied successfully.");
                getBank();
            }
        }))
    }

    const openDownload = (data) => {
        setOpen(true);
        setActive(data);
    }
    const onKeyUp = (e) => {
        if (e.key === "Enter") {
            confirmDelete()
        }
    }

    return (
        <React.Fragment>
            <Header text={"bank list"}/>
            <div className="u_layout-list">
                <div className="u_header-filters">
                    <SubHeader text={`${_BL?.totalRecords || 0} List of Bank Format`}/>
                    <div className="u_header-filters-list">
                        <div className="u_flex u_align-center u_content-end">
                            <div className="u_header-filters-list u_filters-searchbar">
                                <div className="u_form-group u_flex u_align-center u_content-end">
                                    <input type="text" placeholder="Search" value={search}
                                           onChange={(e) => setSearch(e?.target?.value)} autoComplete="off"/>
                                    {
                                        search !== '' &&
                                        <span className="u_delete-icon u_cp" onClick={searchCancel}><Icon.Close
                                            size={14} fill={COLOR.u_icon_bg}/></span>
                                    }
                                </div>
                            </div>
                            {_T_BF?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => addBank()}>
                                <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                            </span>}
                        </div>
                    </div>
                </div>
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                                <table>
                                    <thead className="u_table-resource-header">
                                    <tr>
                                        <th>Bank Name</th>
                                        <th>Bank Format Name</th>
                                        <th>Created By</th>
                                        {_BL?.list?.length > 0 && _BL?.list?.some((e) => e?.isPrivate) &&
                                        < th> Assign Organizations</th>}
                                        {(_T_BF?.update || _T_BF?.delete) && <th>Action</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {flag ? <TSkeleton col={6}/> :
                                        _BL?.list?.map((item, i) => {
                                            return (
                                                <tr key={i}>
                                                    <td className="u_ws-initial">{item?.bank?.name}</td>
                                                    <td>{item?.format}</td>
                                                    <td className="u_last-modify">
                                                        <p>{item?.user?.firstName ? getName(item?.user) : '-'}</p>
                                                        <div
                                                            className="u_last-modify-span">{setDate(item?.createdAt, 'ddd DD MMM, YYYY')}</div>
                                                    </td>
                                                    {_BL?.list?.length > 0 && _BL?.list?.some((e) => e?.isPrivate) &&
                                                    <td>
                                                        {
                                                            item?.isPrivate && <div className="u_add-org-btn u_cp"
                                                                                    onClick={() => assign.open(item)}>
                                                                {item?.assignCompany?.length > 0 ?
                                                                    <span>{item?.activeCount} Organizations</span> :
                                                                    <div className='u_flex'><Icon.Plus size={16}
                                                                                                       fill={COLOR.u_blue}/><span
                                                                        className="u_pl-5 u_color-blue">Assign Organizations</span>
                                                                    </div>}
                                                            </div>
                                                        }
                                                    </td>}
                                                    {(_T_BF?.update || _T_BF?.delete) && <td className="u_ws-initial">
                                                        <div className="u_table-resource-action">

                                                            <div className="u_cp u_table-resource-menu">
                                                                <span className="u_more-menu-icon">
                                                                    <Icon.HorizontalMenu size={20} fill="#1E2538"/>
                                                                </span>
                                                            </div>

                                                            <div className="u_table-resource-buttons">
                                                                <UPopup
                                                                    params={{className: "u_tooltip"}}
                                                                    desc={<span>Download</span>}
                                                                >
                                                                    <span className="u_icon-rollover u_cp u_ml-5"
                                                                          onClick={() => openDownload(item)}><Icon.Download
                                                                        size={16}
                                                                        fill={COLOR.u_blue}/></span></UPopup>
                                                                {_T_BF?.update && <UPopup
                                                                    params={{className: "u_tooltip"}}
                                                                    desc={<span>Clone</span>}
                                                                >
                                                                    <span className="u_icon-rollover u_cp u_ml-5"
                                                                          onClick={() => cloneFormat(item?._id)}><Icon.Copy
                                                                        size={16}
                                                                        fill={COLOR.u_blue}/></span></UPopup>}
                                                                {_T_BF?.update && <UPopup
                                                                    params={{className: "u_tooltip"}}
                                                                    desc={<span>Edit</span>}
                                                                >
                                                                    <span className="u_icon-rollover u_cp u_ml-5"
                                                                          onClick={() => editFormat(item?._id)}><Icon.Edit size={16}
                                                                                                                           fill={COLOR.u_blue}/></span></UPopup>}
                                                                {_T_BF?.delete && <UPopup
                                                                    params={{className: "u_tooltip"}}
                                                                    desc={<span>Delete</span>}
                                                                >
                                                                    <span className="u_icon-rollover u_cp u_ml-5"
                                                                          onClick={() => deleteFormat(item?._id)}><Icon.Delete
                                                                        size={16}
                                                                        fill={COLOR.u_blue}/></span></UPopup>}
                                                            </div>
                                                        </div>
                                                    </td>}
                                                </tr>
                                            )
                                        })
                                    }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {_BL?.list?.length === 0 && <NoDataFound/>}
                    </UCustomScrollBar>
                </div>
                <Pagination onChange={onChangePagination} onPageChange={onPageChange} pageCount={_BL?.totalRecords}
                            page={_BL?.currentPage} limit={_BL?.limit}/>
            </div>
            {open &&
            <SideModal
                open={open}
                name="Select Your bank"
                maxWidth={600}
                onClose={() => setOpen(false)}
                header={<h4>Select Your bank</h4>}
                footer={<div className="u_row u_pl-20 u_pr-20">
                    <div className="u_col-8"></div>
                    <div className={`u_col-4 u_flex ${loader ? 'u_btn__disabled' : ''}`}>
                        <UButton variant="blue" type="download" onClick={handle.download}/>
                        {loader && <div className=""><Icon.Preloader/></div>}
                    </div>
                </div>}
            >

                <div className="u_p-20">

                    {/*<div className="u_mb-20">
                                            <UCheckBox
                                            id={"default"}
                                            label="Default"
                                            name={`default`}
                                            checked={allValues?.default}
                                            onChange={() => setAllValues({...allValues, default: !allValues?.default})}
                                            />
                                            </div>*/}

                    <div className="u_radio-group u_mb-20">
                        <label className="u_label u_label_header u_mb-15">Select the Download Format</label>

                        <div className="u_flex">
                            <URadio
                                id="xls"
                                name="format"
                                label="XLS"
                                htmlFor="xls"
                                value={''}
                                checked={allValues?.format === BANK_FORMAT_TYPE?.XSL}
                                onChange={() => handle.change(BANK_FORMAT_TYPE?.XSL, 'format')}
                                className="u_mr-20"
                            />
                            <URadio
                                id="csv"
                                name="format"
                                label="CSV"
                                htmlFor="csv"
                                value={''}
                                checked={allValues?.format === BANK_FORMAT_TYPE?.CSV}
                                onChange={() => handle.change(BANK_FORMAT_TYPE?.CSV, 'format')}
                                className="u_mr-20"
                            />
                            <URadio
                                id="pdf"
                                name="format"
                                label="PDF"
                                htmlFor="pdf"
                                value={''}
                                checked={allValues?.format === BANK_FORMAT_TYPE?.PDF}
                                onChange={() => handle.change(BANK_FORMAT_TYPE?.PDF, 'format')}
                                className="u_mr-20"
                            />
                            <URadio
                                id="notepad"
                                name="format"
                                label="Notepad"
                                htmlFor="notepad"
                                value={''}
                                checked={allValues?.format === BANK_FORMAT_TYPE?.NOTEPAD}
                                onChange={() => handle.change(BANK_FORMAT_TYPE?.NOTEPAD, 'format')}
                                className="u_mr-20"
                            />
                        </div>
                    </div>

                    {
                        [BANK_FORMAT_TYPE?.NOTEPAD, BANK_FORMAT_TYPE?.CSV]?.includes(allValues?.format) &&
                        <div className="u_label u_label-text u_flex u_align-center">
                            <span>Separated By</span>
                            <UInput className="u_ml-10"
                                    hasError={validator.current.message('separated by', allValues?.separatedBy, 'required|between:1,1,string')}>
                                <input
                                    className={`u_input-hours u_input-small`}
                                    type='text'
                                    placeholder=" "
                                    maxLength={1}
                                    autoComplete="off"
                                    name="separatedBy"
                                    value={allValues?.separatedBy}
                                    onChange={(e) => handle.change(e?.target?.value, 'separatedBy')}
                                />
                            </UInput>

                        </div>
                    }
                </div>
            </SideModal>
            }
            {
                deleteBankFormat?.open &&
                <ConfirmationModal open={deleteBankFormat.open} header={'Delete Bank Format'}
                                   close={() => setDeleteBankFormat({open: false})}
                                   description={<p>Are you sure want to Delete the <span
                                       style={{color: "black"}}>{deleteBankFormat?.name}</span> Format?</p>}
                                   conMsg={<p className="u_t-center u_mb-15">Type <span
                                       style={{color: "red"}}>DELETE</span> to
                                       continue</p>}
                                   icon={
                                       <span className="u_icon u_red-bgicon u_m-auto">
                                           <Icon.Delete fill={COLOR.u_red} size={30}/>
                                       </span>}
                                   input={<UInput
                                       hasError={validator?.current?.message("text", deleteBankFormat.text, ['required', {in: [`DELETE`]}], {
                                           messages: {required: `Please Type DELETE`}
                                       })}
                                       label={`Type here`} textarea asterisk>
                                       <input autoFocus={true} onKeyUp={onKeyUp} value={deleteBankFormat.text}
                                              onChange={(e) =>
                                                  setDeleteBankFormat({...deleteBankFormat, text: e.target.value})
                                              } autoComplete="off"
                                              name="deleteText"
                                              placeholder=" " className="u_login-input"/>
                                   </UInput>}
                                   confirmationButton={<button className="u_btn u_btn__lightblue"
                                                               onClick={confirmDelete}>Delete</button>}
                />
            }
            {openAssign &&
            <UAssign header="Security Deposit"
                     name={'security'}
                     _id={activeBank?._id}
                     module={ASSIGN_CONSTANT?.BANK_FORMAT}
                     user={assignData?.user}
                     assignEmployee={assignData?.assignEmployee}
                     loading={assignDataLoading}
                     save={(data) => bankService.updateAssignList(data).then(res => {
                         if (res?.statusCode === 200) {
                             notificationToast('success', 'Updated', 'Assigned company successfully!.')
                             setOpenAssign(null)
                             getBank()
                         }
                     })}
                     close={() => assign.close()}/>}
        </React.Fragment>


    )
}
export default BankFormatList;
