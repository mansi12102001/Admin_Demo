/**
 * Organization List Page || Company List
 */
import React, {useCallback, useEffect, useRef, useState} from 'react'
import {getPaginationOrg, getPaginationUser} from "../../../../store/action/auth";
import {deleteOrganization, companyModuleData,updateStage, getAllOrganizationData, getOrganizationList, updateNextCallDate, updatePaid, updateG2Review, updateSupportModule} from "../../../../store/action/organization";
import CompanyBlockModal from "../company-details/components/company-block/modal";
import UPopup from "ubs-framework/v2/UPopup";
import UInput from "ubs-framework/v2/UInput";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import {getDateList, notificationToast, numberWithComaToFixed, navigateTo} from "ubs-framework/v2/common/function";
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import UTags from "ubs-framework/v2/UTags";
import * as Icon from 'ubs-icons';
import {COLOR, FIELDS, FORMAT, LIMIT, PAGINATION, CATEGORY_LIST, PRODUCT_ITEMS } from "../../../../common/constant";
import ConfirmationModal from "../../../../common/components/UPopup/ConfirmationModal";
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import Validator from "simple-react-validator";
import {useHistory} from "react-router-dom"
import Select, {components} from 'react-select';
import UDateRangePicker from "ubs-framework/v2/UDateRangePicker"
import Header from "../../../../common/components/header";
import SubHeader from "../../../../common/components/sub-header";
import useUAlert from "ubs-framework/v2/UAlert";
import {getKeyName} from "ubs-framework/v2/common/function";
import {useEnable} from "ubs-framework/v2/hooks";
import {Table} from 'ubs-framework/v2/common/UTable'
import CompanyNotes from '../company-notes';
import { getManagerList} from "../../../../store/action/setting";
import {stagesData} from '../../../../store/action/stage';
import {optionsByField, readFieldOptions} from "../../../../store/action/master-fields";
import useUAC from "ubs-framework/v2/hooks/useUAC";
import Popup from 'reactjs-popup';
import Filters from './filter';
import {defaultFilterChecked} from './saved-filter-menu';
import {notifyDownloadStarted} from "../../../../common/downloads";
const yesNoOrText = (flag, text) => (flag === true ? (text || "Yes") : flag === false ? "No" : "-");

const OrganizationsList = () => {
    const [companyData, setCompanyData] = useState([])
    const [loader, setLoader] = useState(false);

    const alert = useUAlert();
    const dispatch = useDispatch();
    const history = useHistory();
    const callRef = useRef(null)
    const downloadingRef = useRef(false)

    const _C_CL = useUAC("companyList", "companyList")
    const _UR = useSelector((e) => e.auth.uacRole)
    const _OD = useSelector(e => e.auth.orgData)
    const _AUD = useSelector(e => e.auth.adminUserData)
    const _SD = useSelector((e) => e.auth.stagesData.stages)?.map(data => ({
        ...data,
        value: data._id,
        label: data.title
    }))

    const _OF = useSelector(e => e.auth.orgFilter)
    const [filterReady, setFilterReady] = useState(defaultFilterChecked)
    const markFilterReady = useCallback(() => setFilterReady(true), [])
    const _P_PI = useUAC("billing", "proformaInvoice");
    const _C_CSI = useUAC("companyOverview", "companySettinginvoice");
    const canDownloadBilling = !!_C_CSI?.update;

    const managerLabelValueList = Array.isArray(_AUD?.organizations)
        ? _AUD.organizations.map(user => ({
            label: `${user.firstName} ${user.lastName}`.trim(),
            value: user._id,
        }))
            .sort((a, b) => a.label.localeCompare(b.label))
        : [];

    useEffect(()=>{
        if (_OD?.orgLists?.length) {
            setCompanyData(_OD.orgLists)
        }else{
            setCompanyData([])
        }
    },[_OD])

    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));

    const [nextCallDate, setNextCallDate] = useState(null);
    const [orgList, setOrgList] = useState([]);
    const [sorting, setSorting] = useState(true);
    const [openModal, setOpenModal] = useState(false)
    const [delText, setDelText] = useState("");
    // merged "company access" flow - the Status toggle opens the shared block modal
    const [blockTarget, setBlockTarget] = useState(null); // {dbId, companyName} | null
    const [orgId, setOrgId] = useState({
        deleteOrg: "",
        companyName: "",
        action: ""
    })
    const [masterLists, setMasterLists] = useState(optionsByField());

    const header = [
        {
            title: "company Name",
            param: "company",
            render: data => <div
                className={`u_table-long-text u_ib u_cp u_color-blue u_text-bold`}
                onClick={() => sendCompany(data?.orgId, data?.company)}>
                {data?.company?.length >= 16 ? <UPopup
                    params={{className: "u_tooltip"}}
                    desc={
                        <span>{data?.company}</span>}
                >
                    <span
                        className="u_one-line">{data?.company}</span>
                </UPopup> : <>{data?.company}</>}

            </div>
        },
        {
            title: "Billing Name",
            param: "companyDisplayName",
            render : (data) => <div className="u_table-long-text">
                <UPopup
                    params={{className: "u_tooltip"}}
                    desc={<span>{data?.companyDisplayName || "-"}</span>}>
                    <span className="u_one-line">{data?.companyDisplayName || "-"}</span>
                </UPopup>
            </div>
        },
        {
            title: "Org Id",
            param: "orgId",
        },
        {
            title: "Owner",
            param: "firstName",
            sort: "firstName",
            render: data => <div className="u_table-long-text">
                <UPopup
                    params={{className: "u_tooltip"}}
                    desc={<span>{`${data?.firstName} ${data?.lastName}` || "-"}</span>}>
                    <span className="u_one-line">{`${data?.firstName} ${data?.lastName}` || "-"}</span>
                </UPopup>
            </div>
        },
        {
            title: 'Stage',
            param: 'stage',
            render: data => <div style={{minWidth: '200px'}} className={`${_C_CL?.update ? " " : "u_disable"} ${data?.onboardingStage ? "u_filters-select-active" : ""}`}>
                <Select options={_SD}
                        className="u_select"
                        classNamePrefix="u_select"
                        value={data?.onboardingStage ? _SD?.find(_ => data?.onboardingStage === _?.label) : {
                            value: '',
                            label: 'Select Stage'
                        }}
                        onChange={(e) => handle.editStage(e, data?._id)}
                        menuPlacement={'auto'}
                        maxMenuHeight={240}
                        placeholder="Select Stage"
                        isClearable={data?.onboardingStage ? true : false}
                        components={{
                            Option: (props) => (
                                <components.Option {...props} >
                                    <p className="u_one-line u_font u_color-title"
                                       style={{width: 'calc(100% - 20px)'}}>{props.data.label}</p>
                                </components.Option>
                            ),
                            SingleValue: (props) => (
                                <components.SingleValue  {...props} >
                                    <p className="u_one-line u_font u_color-font">{props.data.label}</p>
                                </components.SingleValue>
                            )
                        }}
                >
                </Select>
            </div>
        },
        {
            title: "Category",
            param: "category",
            render: data => <div className="u_table-long-text">{data?.category ? data?.category : "-"}</div>
        },
        {
            title: 'Sign Up Source',
            param: 'signupSource',
            render: data => <UTags className='u_ib'
                color={data?.isTrialAccount === true ? COLOR.u_blue : COLOR.u_font}
                title={data?.isTrialAccount === true ? 'Self sign-up' : 'Added by admin'} />
        },
        {
            title: 'MRR',
            param: 'mrr',
            sort: 'mrr',
            visible: (_P_PI?.read ?? false),
            render: data => <div className="u_table-long-text">{data?.monthlyRecurringRevenue ? numberWithComaToFixed(data?.monthlyRecurringRevenue,'INR') : "-"}</div>
        },
        {
            title: 'Active Emp',
            param: 'activeUsers',
            sort: 'activeUsers',
            render: data => <UPopup
                params={{className: "u_tooltip"}}
                desc={<div className="u_total_employee">
                    <p className=" u_font-small">Total: {data?.empCount}</p>
                    <br/>
                    <p  className=" u_font-small">Active: {data?.activeUsers}</p>
                    <br/>
                    <p className=" u_font-small">Inactive: {data?.inactiveUsers}</p>
                    <br/>
                    <p className=" u_font-small">Clients: {data?.client || 0}</p>
                </div>}
            >
                <span className="u_ib  u_color-blue u_text-bold">{data?.activeUsers}</span>
            </UPopup>
        },
        {
            title: 'Status',
            param: '',
            render: data => <UToggleSwitch id={`status-${data?._id}`}
                                           disabled={!_UR?.companyList?.modules?.companyList?.action?.update?.value}
                                           checked={data?.isEnabled !== false && data?.manualBlock?.isBlocked !== true}
                                           onChange={(e) => setBlockTarget({dbId: data?._id, companyName: data?.company})}
            />,
            dataClassName : `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'Is Paid',
            param: '',
            render: data => <UToggleSwitch id={`paid-${data?._id}`}
                                           disabled={!_UR?.companyList?.modules?.companyList?.action?.update?.value}
                                           checked={!!data?.isPaid}
                                           onChange={(e) => handlePaidStatus(data?._id, data?.isPaid, data?.company)}
            />,
            dataClassName : `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'Auto Billing',
            param: '',
            render: data => <UToggleSwitch id={`auto-${data?._id}`}
                                           disabled={true}
                                           checked={!!data?.isAutoInvoice}
                                           onChange={(e) => handleAutoInvoice(data?._id, data?.isAutoInvoice, data?.company)}
            />,
            dataClassName : `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'Billing Method',
            param: 'billingType',
            render: data => <UTags className='u_ib'
                color={data?.billingType === 3 ? COLOR.u_green : data?.billingType === 2 ? COLOR.u_blue : COLOR.u_font}
                title={data?.billingType === 3 ? 'Invoice Based' : data?.billingType === 2 ? 'Wallet Based' : 'Manual'} />
        },
        {
            title: 'Payment Bar Status',
            param: '',
            render: data => <>
                <UToggleSwitch disabled checked={data?.isPaymentBar}/>
                {data?.lastPaymentbarDate && <span>{moment(data?.lastPaymentbarDate).format(FORMAT?.DATE_TIME)}</span>}
            </>,
            dataClassName: `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'G2 Review',
            param: '',
            render: data => <UToggleSwitch id={`g2review-${data?._id}`}
                                           disabled={!_UR?.companyList?.modules?.companyList?.action?.update?.value}
                                           checked={!!data?.isG2Review}
                                           onChange={(e) => handleG2Review(data?._id, data?.isG2Review, data?.company)}
            />,
            dataClassName : `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'Support Portal',
            param: '',
            render: data => <UToggleSwitch id={`supportmodule-${data?._id}`}
                                           disabled={!_UR?.companyList?.modules?.companyList?.action?.update?.value}
                                           checked={!!data?.supportModuleEnabled}
                                           onChange={(e) => handleSupportModule(data?._id, data?.supportModuleEnabled, data?.company)}
            />,
            dataClassName : `${_UR?.companyList?.modules?.companyList?.action?.update?.value ? "u_table-status" : "u_toggle_disable"}`
        },
        {
            title: 'Billing Type',
            param: 'invoiceSetting',
            render: data => <div className="u_table-long-text">{data?.invoiceSetting?.visibilityType === 1 ? "Company Wise" : data?.invoiceSetting?.visibilityType === 2 ? "Sub Company Wise": "-" }</div>
        },
        {
            title: 'Company Count',
            param: 'companyCount',
            render: data =>
                data?.subCompanyNames?.length > 0 ? (
                    <Popup
                        trigger={open => (
                    <span className={`u_ib u_color-blue u_text-bold u_cp ${open && 'u_active'}`}>
                        {data?.totalCompanyCount ?? "-"}
                    </span>
                )}
                on="hover"
                arrow={false}
                offsetX={5}
                offsetY={5}
                position={`bottom left`}
                contentStyle={{zIndex: 200000}}
            >
                <div className="u_popover">
                    <ul className="u_more-member-popover u_scrollview u_scrollbar">
                        <li>
                            <span className="u_font u_color-font u_text-bold">
                                Sub Company: {data?.subCompanyNames?.length ?? 0}
                            </span>
                        </li>
                        {data.subCompanyNames.map((name, index) => (
                            <li key={index}>
                                <span className="u_font u_color-font">• {name}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </Popup>
            ) : (
            <span className="u_ib u_color-blue u_text-bold">
                {data?.totalCompanyCount ?? "-"}
            </span>
            )
        },
        {
            title: 'Company Age',
            param: 'companyAge',
            render: data => {
                if (!data?.createdAt) return <div className="u_table-long-text">-</div>;
        
                const createdDate = moment(data.createdAt);
                const today = moment();
        
                const years = today.diff(createdDate, 'years');
                createdDate.add(years, 'years');
        
                const months = today.diff(createdDate, 'months');
                createdDate.add(months, 'months');
        
                const days = today.diff(createdDate, 'days');
        
                const ageString = `${years}y ${months}m ${days}d`;
        
                return ageString;
            }
        },
        {
            title: "Account Manager",
            param: "managerFirstName",
            render: data => <div className="u_table-long-text">
            {data?.managerFirstName && data?.managerLastName ? `${data?.managerFirstName} ${data?.managerLastName}` : "-"}
        </div>
        },
        {
            title: "Sales Person",
            param: "salesFirstName",
            render: data => <div className="u_table-long-text">
                {data?.salesPersonFirstName && data?.salesPersonLastName ? `${data?.salesPersonFirstName} ${data?.salesPersonLastName}` : "-"}
            </div>
        },
        {
            title: "Partner",
            param: "partnerName",
            render: data => <div className="u_table-long-text">
                {data?.partnerName ? data.partnerName : "-"}
            </div>
        },
        {
            title: "Mobile No.",
            param: "phone",
            render: data => <div>
                <span
                    className="u_ml-5">{data?.phone ? data?.phone : "-"} </span>
            </div>
        },
        {
            title: "Email",
            param: "email",
            render: data =><div>
            <span
                className="u_ml-5"> {data?.email ? data?.email : "-"} </span>
        </div>
        },
        {
            title: "Industry",
            param: "industry",
            render: data =><div>
            <span
                className="u_ml-5"> {data?.industry ? data?.industry : "-"} </span>
            </div>
        },
        {
            title: "Business Category",
            param: "businessCategory",
            render: data =><div>
            <span
                className="u_ml-5"> {data?.businessCategory ? data?.businessCategory : "-"} </span>
            </div>
        },
        {
            title: "Company Classification",
            param: "companyClassification",
            render: data =><div>
            <span
                className="u_ml-5"> {data?.companyClassification ? data?.companyClassification : "-"} </span>
            </div>
        },
        {
            title: "Business Model",
            param: "businessModel",
            render: data =><div>
            <span
                className="u_ml-5"> {data?.businessModel ? data?.businessModel : "-"} </span>
            </div>
        },
        {
            title: "Secondary Business Model",
            param: "secondaryBusinessModel",
            render: data => <span className="u_ml-5">{data?.secondaryBusinessModel || "-"}</span>
        },
        {
            title: "Entity Type",
            param: "entityType",
            render: data => <span className="u_ml-5">{data?.entityType || "-"}</span>
        },
        {
            title: "Listed",
            param: "isListed",
            render: data => <span className="u_ml-5">{yesNoOrText(data?.companyProfile?.isListed, data?.companyProfile?.stockTicker)}</span>
        },
        {
            title: "Shark Tank",
            param: "isSharkTank",
            render: data => <span className="u_ml-5">{yesNoOrText(data?.companyProfile?.isSharkTank)}</span>
        },
        {
            title: "Create At",
            param: 'createdAt',
            sort: 'createdAt',
            render: data => <span>{moment(data?.createdAt).format(FORMAT?.DATE_TIME)}</span>
        },
        {
            title: "Action",
            param: '',
            visible: ((_C_CL?.update || _C_CL?.delete) ?? false),
            render: data => {
               return  <div>
                    <div className="u_table-resource-action">
                        {/* <Icon.NoTask size={20} fill={COLOR.u_icon_bg} /> */}
                        <div className="u_cp u_table-resource-menu">
                            <span className="u_more-menu-icon">
                                <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg} />
                            </span>
                        </div>

                        <div className="u_table-resource-buttons">

                            {_C_CL?.delete && <UPopup
                                params={{className: "u_tooltip"}}
                                desc={<span>Delete Company</span>}
                            >
                            <span
                                onClick={() => DeleteOrg(data?._id, data?.company)}
                                className="u_icon-rollover u_cp u_ml-5"><Icon.Delete
                                size={16}
                                fill={COLOR.u_blue}/></span>
                            </UPopup>}
                        </div>
                    </div>
                </div>
            }
        }
    ]
    const handle = {

        editStage: (e, id) => {
            let data = {
                _id: id
            }
            if (e?._id) data.stageId = e?._id , data.stageIndex = e?.index
            dispatch(updateStage(data, res => {
                getOrgList(false)
                if (res?.statusCode === 200) {
                    notificationToast("success", "Updated", "Stage updated succesfully.")
                }
            }))
        },
        date: (date) => {
            if (getDateList(date?.startDate, date?.endDate)?.length <= 365) {
                dispatch(getPaginationOrg({
                    startDate: date?.startDate,
                    endDate: date?.endDate,
                    limit: _OF?.limit,
                    currentPage: _OF?.currentPage
                }));
            } else {
                alert.show({
                    title: 'Oops...!',
                    description: `Maximum 365 dates range are allowed`,
                })
                setClearDate(false);
            }
        },
    }
    const getCommonOrgParams = () => {
        const params = {
            limit: _OF.limit,
            currentPage: _OF.currentPage,
            isActivated: _OF?.isActivated,
        };

        if (_OF?.isPaid !== 'all') params.isPaid = _OF?.isPaid;
        if (_OF?.isG2Review !== 'all') params.isG2Review = _OF?.isG2Review;
        if (_OF?.isAutoInvoice !== 'all') params.isAutoInvoice = _OF?.isAutoInvoice;
        if (_OF?.isPaymentBar !== 'all') params.isPaymentBarStatus = _OF?.isPaymentBar;
        if (_OF?.startDate && _OF?.endDate) {
            params.startDate = _OF?.startDate;
            params.endDate = _OF?.endDate;
        }
        if (_OF?.activityStartDate) params.activityStartDate = _OF?.activityStartDate;
        if (_OF?.activityEndDate) params.activityEndDate = _OF?.activityEndDate;
        if (_OF?.stageId) params.stageId = _OF?.stageId;
        if (_OF?.accountManager) params.accountManager = _OF?.accountManager;
        if (_OF?.salesManager) params.salesManager = _OF?.salesManager;
        if (_OF?.partner) params.partner = _OF?.partner;
        if (_OF?.referred) params.referred = _OF?.referred;
        if (_OF?.action) {
            params['search'] = _OF.search
            params['action'] = _OF.action
            params['companyDisplayName'] = _OF.companyDisplayName;
        }
        if (_OF.filter) params.filter = _OF.filter;
        if (_OF?.sort) params.sort = _OF?.sort;
        if (_OF?.industry) params.industry = _OF.industry;
        if (_OF?.businessCategory) params.businessCategory = _OF.businessCategory;
        if (_OF?.companyClassification) params.companyClassification = _OF.companyClassification;
        if (_OF?.businessModel) params.businessModel = _OF.businessModel;
        if (_OF?.secondaryBusinessModel) params.secondaryBusinessModel = _OF.secondaryBusinessModel;
        if (_OF?.entityType) params.entityType = _OF.entityType;
        if (_OF?.isListed === true || _OF?.isListed === false) params.isListed = _OF.isListed;
        if (_OF?.isSharkTank === true || _OF?.isSharkTank === false) params.isSharkTank = _OF.isSharkTank;
        if (_OF?.visibilityType) params.visibilityType = _OF.visibilityType;
        if (_OF?.gstTreatment) params.gstTreatment = _OF.gstTreatment;
        if (_OF?.category !== undefined) {
            params.category = _OF.category === "no-category" ? null : _OF.category;
        }
        if (_OF?.products?.length) {
            params.products = _OF.products;
        }
        if (_OF?.planStatus) params.planStatus = _OF.planStatus;
        if (_OF?.empRange?.from || _OF?.empRange?.to) {
            params.empRange = _OF.empRange;
        }
        if (_OF?.priceRange?.from || _OF?.priceRange?.to) {
            params.priceRange = _OF.priceRange;
        }
        if (_OF?.isNonEssEnabled === true || _OF?.isNonEssEnabled === false) {
            params.isNonEssEnabled = _OF.isNonEssEnabled;
        }
        if (_OF?.signupSource) params.signupSource = _OF.signupSource;
        return params;
    };


    const getOrgList = (showLoader = true) => {
        if (showLoader) setLoader(true);
        const params = getCommonOrgParams();
        dispatch(getOrganizationList(params, res => {
            if (res?.organizations?.result) {
                setOrgList(res.organizations.result);
            }
            if (showLoader) setLoader(false);
        }));
    };

    const downloadXLSL = (withBillingDetails = false) => {
        if (downloadingRef.current) return;
        const params = getCommonOrgParams();
        downloadingRef.current = true;
        setLoader(true);
        if (withBillingDetails === true && canDownloadBilling) params.withBillingDetails = true;
        dispatch(companyModuleData(params, res => {
            downloadingRef.current = false;
            setLoader(false);
            if (res?.statusCode === 200 && res?.queued) {
                notificationToast("success", "Download started", res?.message || "Your file is being prepared. It will be ready in Downloads at the top of the page.");
                notifyDownloadStarted();
            }
        }));
    };

    const onPageChange = () => {
        document.querySelector(`.u_employee-list-section`)?.scrollIntoView({behavior: "smooth"});
    }
    const onChangePagination = (data) => {
        dispatch(getPaginationOrg({
            limit: data?.limit,
            currentPage: data?.currentPage,
        }))
    }
    const onSort = (sort) => {
        dispatch(getPaginationOrg({sort}));
    }

    const sendId = (orgId, flag) => {
        // when we change in organization component and after recall that component then we face redux issue ---------- that's why getPaginationUser call here

        history.push(`/customer/company/${orgId}/employee?q=${flag}`);
        dispatch(getPaginationUser({
            limit: PAGINATION?.LIMIT,
            currentPage: PAGINATION?.CURRENT_PAGE,
            search: "",
            action: "",
            isActivated: "active",
            label: "Active Employee",
        }))
    }
    const sendCompany = (id, name) => {
        if (id) navigateTo(`/customer/${id}/company/dashboard`)
    }
    const DeleteOrg = (id, name) => {
        setOpenModal(true);
        setOrgId({deleteOrg: id, companyName: name})
    }

    const ConfirmDelete = () => {
        if (validator?.current?.allValid()) {
            dispatch(deleteOrganization({deleteOrg: orgId?.deleteOrg}, res => {
                if (res.statusCode === 200) {
                    setOpenModal(false)
                    notificationToast('success', 'Delete', 'Successfully deleted')
                    setOpenModal(false)
                    dispatch(getPaginationOrg({
                        limit: _OF?.limit,
                        currentPage: (_OD?.orgLists?.length === 1 && _OF?.currentPage > 1) ? _OF?.currentPage - 1 : _OF?.currentPage
                    }))
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }
    const onKeyUpDelete = (e) => {
        if (e.key === "Enter") {
            ConfirmDelete(e)
        }
    }
    const handlePaidStatus = (id, isPaid, company) => {
        alert.show({
            title: `Update paid status `,
            description: `<h6>Are you sure you want to make ${isPaid ? 'Paid' : 'UnPaid'} ${company} ?</h6>`,
            icon: <span className={`u_m-auto ${isPaid ? ' u_red-bgicon' : 'u_green-bgicon'}`}><Icon.ReleaseNote
                fill={isPaid ? "#FF6961" : "#60B158"} size={34}/></span>,
            onSubmit: () => {
                dispatch(updatePaid({orgId: id, isPaid: !isPaid}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Updated', 'Paid status updated successfully !')
                    }
                }))
            }
        })
    }
    const handleAutoInvoice = (id, isAutoInvoice, company) => {
        alert.show({
            title: `Update Auto Billing`,
            description: `<h6>Are you sure you want to make ${isAutoInvoice ? 'Manual Billing' : 'Auto Billing'} ${company} ?</h6>`,
            icon: <span className={`u_m-auto ${isAutoInvoice ? ' u_red-bgicon' : 'u_green-bgicon'}`}><Icon.ReleaseNote
                fill={isAutoInvoice ? "#FF6961" : "#60B158"} size={34}/></span>,
            onSubmit: () => {

            }
        })
    }
    const handleG2Review = (id, isG2Review, company) => {
        alert.show({
            title: `Update G2 Review`,
            description: `<h6>Are you sure you want to ${isG2Review ? 'disable' : 'enable'} G2 Review for ${company} ?</h6>`,
            icon: <span className={`u_m-auto ${isG2Review ? ' u_red-bgicon' : 'u_green-bgicon'}`}><Icon.ReleaseNote
                fill={isG2Review ? "#FF6961" : "#60B158"} size={34}/></span>,
            onSubmit: () => {
                dispatch(updateG2Review({orgId: id, isG2Review: !isG2Review}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Updated', res?.result || "G2 Review status updated successfully.")
                    }
                }))
            }
        })
    }
    const handleSupportModule = (id, supportModuleEnabled, company) => {
        alert.show({
            title: `Update Support Portal`,
            description: `<h6>Are you sure you want to ${supportModuleEnabled ? 'disable' : 'enable'} the Support Portal for ${company} ?</h6>`,
            icon: <span className={`u_m-auto ${supportModuleEnabled ? ' u_red-bgicon' : 'u_green-bgicon'}`}><Icon.ReleaseNote
                fill={supportModuleEnabled ? "#FF6961" : "#60B158"} size={34}/></span>,
            onSubmit: () => {
                dispatch(updateSupportModule({orgId: id, supportModuleEnabled: !supportModuleEnabled}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Updated', res?.result || "Support portal status updated successfully.")
                    }
                }))
            }
        })
    }
    useEffect(() => {
        dispatch(readFieldOptions(FIELDS.map(f => f.value), (res) => {
            if (res?.statusCode === 200) setMasterLists(optionsByField(res?.data?.options));
        }));
    }, []);
    const changeNextCallDate = (orgId, e) => {
        setNextCallDate(e)
        let data = {
            orgId: orgId,
            date: +new Date(e)
        }
        dispatch(updateNextCallDate(data, res => {
            getOrgList()
            if (res?.statusCode === 200) {
                notificationToast("success", "Updated", "Next Call Date updated Successfully.")
            }
        }))
        if (callRef.current) callRef.current.close()
    }
    const clearNextCallDate = (orgId, e) => {
        let data = {
            orgId: orgId,
        }
        dispatch(updateNextCallDate(data, res => {
            getOrgList()
            if (res?.statusCode === 200) {
                notificationToast("success", "Deleted", "Next Call Date Deleted Successfully.")
            }
        }))
    }

    useEffect(() => {
        dispatch(getManagerList({
            limit: 500,
            currentPage: 1,
        }))
        dispatch(stagesData({}, res => {
        }))
    }, []);

    useEffect(() => {
        if (!openModal) {
            setDelText('')
            validator?.current?.hideMessages()
        }
    }, [openModal])

    useEffect(() => {
        if (filterReady) return;
        const fallback = setTimeout(() => setFilterReady(true), 5000);
        return () => clearTimeout(fallback);
    }, [filterReady]);

    useEffect(() => {
        if (!filterReady) return;
        getOrgList()
    }, [_OF, sorting, filterReady]);

    return (
        <React.Fragment>
            <Header text={"Companies"}/>
            <div className="u_layout-list">
                <div className="u_header-filters u_layout-paln-scrollview">
                    <SubHeader text={`${_OD?.totalRecords || 0} ${_OD?.totalRecords <= 1 ? "Company" : "Companies"}`}/>
                    <div className="u_header-filters-list">
                        <Filters
                            onSavedFiltersReady={markFilterReady}
                            orgList={orgList}
                            loader={loader}
                            downloadXLSL={downloadXLSL}
                            canDownloadBilling={canDownloadBilling}
                            masterLists={masterLists}
                        />
                    </div>
                </div>
                <Table
                    header={header}
                    data={companyData}
                    className={'u_table-resource u_table-resource-nowrap u_first-column-sticky u_table-resource-no-sticky'}
                    onPagination={onChangePagination}
                    totalRecords={_OD?.totalRecords}
                    currentPage={_OF?.currentPage}
                    limit={_OF?.limit}
                    dataLoading={loader || !filterReady}
                    sort={_OF.sort}
                    onSort={onSort}
                    skeletonColumn={25}
                />
                {openModal && <ConfirmationModal
                    open={openModal}
                    header={`Delete Company`}
                    close={() => setOpenModal(false)}
                    description={`Are you sure want to Delete the`}
                    name={orgId?.companyName}
                    conMsg={<p className="u_t-center u_mb-15">Type <span style={{color: 'red'}}>"DELETE"</span> to
                        continue</p>}
                    icon={
                        <span className="u_icon u_red-bgicon u_m-auto">
                            <Icon.Delete fill={COLOR.u_red} size={30}/>
                        </span>
                    }
                    input={<UInput
                        hasError={validator?.current?.message("text", delText, ['required', {in: ['DELETE']}], {
                            messages: {required: 'Please Type delete',}
                        })}
                        label="Type here" textarea asterisk>
                        <input autoFocus={true} value={delText} onChange={(e) => {
                            setDelText(e.target.value)
                        }} autoComplete="off"
                               name="delText"
                               placeholder=" " className="u_login-input" onKeyUp={onKeyUpDelete}/>
                    </UInput>}
                    confirmationButton={<button className="u_btn u_btn__lightblue"
                                                onClick={ConfirmDelete}
                    >Delete</button>}

                />}
                <CompanyBlockModal
                    open={!!blockTarget}
                    dbId={blockTarget?.dbId}
                    companyName={blockTarget?.companyName}
                    onClose={() => setBlockTarget(null)}
                    onDone={() => getOrgList(false)}
                />
            </div>

        </React.Fragment>
    )

}
export default OrganizationsList

