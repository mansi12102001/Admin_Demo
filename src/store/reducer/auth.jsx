import {masterFieldsSetting, setToken} from "../service";

import moment from "moment";
import {PAGINATION} from "../../common/constant";
import {getName} from "ubs-framework/v2/common/function";

export const startDateMonth = new Date(moment().add(-1, "month").format('YYYY-MM-DD hh:mm'));
export const endDateMonth = new Date(moment().endOf('days').format('YYYY-MM-DD hh:mm'));

export const monthStart = new Date(moment().startOf('month')).getTime();
export const monthEnd = new Date(moment().endOf('month')).getTime();


const initialState = {
    planKeys: null,
    userDetail: {},
    loading: false,
    error: {},
    token: '',
    email: '',
    resetDetail: {},
    orgData: {},
    allOrgData: {},
    orgFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        isActivated: "active",
        createdAt: -1,
        startDate: "",
        endDate: "",
        isPaid: 'all',
        isG2Review: 'all',
        isAutoInvoice: "all",
        stageId: '',
        isPaymentBar: 'all',
        activityStartDate: '',
        activityEndDate: '',
        visibilityType:'',
        signupSource: '',
        products: [],
        filter: {
            manager: false,
            sales: false
        },
        sort: {
            createdAt:-1
        }
    },
    allNotes:[],
    orgUserFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        isActivated: "active",
        label: "Active Employee",
        createdAt: -1,
    },
    dashboard: {},
    userFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        isActivated: "active",
        label: "Active Company",
        createdAt: -1,
    },
    delete_org: {
        deleteOrg: ""
    },
    orgUser: [],
    userData: [],

    empStorage: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        isActivated: "active",
        label: "Active Employee"
    },
    inquiryData: [],
    inquiryFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: "",
        status: "new",
        label: "New",
        referral: 0,
        referralLabel: 'All Company'
    },
    attritionFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        totalRecords: 0,
        search: "",
        action: "",
        endDate: monthEnd,
        startDate: monthStart,
        // month: Number(new Date()?.getMonth()+1),
    },
    countryInfo: [],
    adminUserData: [],
    ipBlockingData:{
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
    },
    adminUserFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: "",
        status: "active",
        label: "Active Admin-User",
        uacStatus: "with-uac",
        uacLabel: "With UAC"
    },
    uacData: [],
    uacDataFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: ""
    },
    accessOption: [],
    uacRole: {},
    globalBankListFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
    },
    globalBankList: {},
    bankList: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: "",
    },
    banks: [],
    bankFieldList: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: ""
    },
    bounceData: [],
    bounceDataFilter: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        action: ""
    },
    versionData: {},
    versionFilter: {
        appName: "",
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: "",
        status: 0,
    },
    releaseData: {},
    releaseFilter: {},
    stagesData: {},
    companyDashboard: {},
    companyDashboardFilter: {
        limit: PAGINATION?.LIMIT,
        stageId: '',
        currentPage: PAGINATION?.CURRENT_PAGE,
        search: '',
        employee: '',
        clockIn: '',
        clockRatio: '',
        task: '',
        message: '',
        project: '',
    },
    companyDetail: {},

    affiliateData: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
    },
    partnerDetail: null,
    affiliateCompanyData: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
    },
    affiliateInquiryData: {
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
    },
    partnerDocumentsData: {
        list: [],
        totalRecords: 0,
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION?.CURRENT_PAGE,
    },
    noteList: [],
    companyListV2: [],
    planTemplateFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        type:'active',
        search: "",
    },
    creditReqFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        startDate: monthStart,
        endDate: monthEnd,
        status: 1,
        company: ''
    },
    verificationHistory: {},
    verificationFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        action: "",
        createdAt: -1,
        startDate: monthStart,
        endDate: monthEnd,
        filter: {
            manager: false,
            sales: false
        },
        sort: {
            createdAt:-1
        }
    },
    usedHistory: {},
    usedHistoryFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        startDate: monthStart,
        endDate: monthEnd,
    },
    creditHistory: {},
    creditHistoryFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        startDate: monthStart,
        endDate: monthEnd,
        status: 2
    },
    apiChargesData: {},
    apiChargesFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: '',
        status: ''
    },
    itemsSetting: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: '',
    },
    masterFieldsSetting: {
        masterFieldsList: [],
        totalRecords: 0,
        filter: {
            limit: PAGINATION.LIMIT,
            currentPage: PAGINATION.CURRENT_PAGE,
            search: ""
        }
    },
    invoiceSetting: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
    },
    globalInvoiceSetting: [],
    proformaInvoice: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        products:[],
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    AllProformaInvoice: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        products: [],
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    taxInvoice: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        products:[],
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    AllTaxInvoice: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        products:[],
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    paymentReceipt: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    globalPaymentReceipt: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        type:'',
        paymentStatus: "",
        startDate: "",
        endDate: ""
    },
    NoteFilter: {
        search:"",
        startDate:'',
        endDate:'',
        user:''
    },
    projectionFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        from: {
            month: moment().month() + 1,
            year: moment().year()
        },
        to: {
            month: moment().add(11, 'months').month() + 1,
            year: moment().add(11, 'months').year()
        }
    },
    headCountFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        groupBy: 1,
    },
    activeStatusFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        date: new Date(),
    },
    attendanceStatusFilter: {
        search:"",
    },
    mrrFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search:"",
        from: {
            month: moment().subtract(11, 'months').month() + 1,
            year: moment().subtract(11, 'months').year()
        },
        to: {
            month: moment().month() + 1,
            year: moment().year()
        },
        mrrRange: { from: '', to: '' }
    },
    productUsageFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        category: "",
        products: [],
        minEmployee: "",
        maxEmployee: ""
    },
    categoryMrrFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        mrrRange: { from: '', to: '' },
    },
    companyMrrFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        category: "",
        billingCycle: "",
        accountManager: "",
        salesPerson: "",
        month: moment().month() + 1,
        year: moment().year(),
        from: {
            month: moment().subtract(11, 'months').month() + 1,
            year: moment().subtract(11, 'months').year()
        },
        to: {
            month: moment().month() + 1,
            year: moment().year()
        }
    },
    upcomingBillingFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        category: "",
        products: [],
        viewMode: "monthlyMRR",
        from: {
            month: moment().month() + 2 > 12 ? 1 : moment().month() + 2,
            year: moment().month() + 2 > 12 ? moment().year() + 1 : moment().year()
        },
        to: {
            month: ((moment().month() + 2 - 1 + 11) % 12) + 1,
            year: moment().year() + Math.floor((moment().month() + 2 - 1 + 11) / 12)
        },
    },
    // Keep in sync with buildDefaultFilter at billing-employee-count/index.jsx (Reset Filters relies on parity).
    billingEmployeeCountFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        granularity: "monthly",
        search: "",
        groupBy: "company",
        products: [],
        subCompanyId: "",
        status: [],
        // Default to yesterday — today's snapshot lands after the ~5 AM IST cron.
        fromDate: new Date(moment().subtract(1, 'day').startOf('day').format('YYYY-MM-DD')),
        toDate: new Date(moment().subtract(1, 'day').startOf('day').format('YYYY-MM-DD')),
        from: {
            month: moment().month() + 1,
            year: moment().year()
        },
        to: {
            month: moment().month() + 1,
            year: moment().year()
        },
        sortBy: "",
        order: "desc",
        dbId: "",
        isPartial: false,
        hasS3: null,
    },
    churnedCompaniesFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        month: moment().month() + 1,
        year: moment().year(),
        paidStatus: "paid",
        category: "",
        products: [],
    },
    planRenewalFilter: {
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
        search: "",
        month: moment().month(),
        year: moment().year(),
        products: [],
        billingCycles: [],
        categories: [],
        invoiceStatus: "",
    },

}
export default function auth(state = initialState, action) {
    switch (action.type) {
        case 'ITEM_IS_LOADING':
            return {...state, loading: action.payload};
        case 'ERROR':
            return {...state, error: action.payload};
        case 'LOGIN': {
            setToken(action.payload.token)
            return {...state, token: action.payload.token}
        }
        case "LOGOUT": {
            state = initialState
            return {...state}
        }
        case "SET_USER_INFO": {
            const userDetail = action.payload
            return {...state, userDetail}
        }
        case "FORGGOT_PASSWORD": {
            return {...state, email: action.payload}
        }
        case "RESET_PASSWORD": {
            return {...state, resetDetail: action.payload}
        }
        case "MASTERDATA": {
            return {...state, orgData: action.payload}
        }
        case "ALLMASTERDATA": {
            return {...state, allOrgData: action.payload}
        }
        case "GET_NOTES": {
            return {...state, allNotes: action.payload}
        }
        case "UPDATE_PAID_STATUS": {
            let orgLists = [...state?.orgData.orgLists]
            let {orgId, isPaid} = action.payload
            orgLists = orgLists.map((_) => {
                if (_?._id === orgId) _.isPaid = isPaid
                return _
            })
            return {...state, orgData: {...state.orgData, orgLists}}
        }
        case "UPDATE_G2_REVIEW_STATUS": {
            let orgLists = [...state?.orgData.orgLists]
            let {orgId, isG2Review} = action.payload
            orgLists = orgLists.map((_) => {
                if (_?._id === orgId) _.isG2Review = isG2Review
                return _
            })
            return {...state, orgData: {...state.orgData, orgLists}}
        }
        case "UPDATE_SUPPORT_MODULE_STATUS": {
            let orgLists = [...state?.orgData.orgLists]
            let {orgId, supportModuleEnabled} = action.payload
            orgLists = orgLists.map((_) => {
                if (_?._id === orgId) _.supportModuleEnabled = supportModuleEnabled
                return _
            })
            return {...state, orgData: {...state.orgData, orgLists}}
        }
        case 'UPDATE_STAGE': {
            let orgLists = [...state?.orgData.orgLists]
            let {stageId, orgId} = action.payload
            orgLists = orgLists.map((_) => {
                if (_?._id === orgId) _.onboardingStage = stageId
                return _
            })
            return {...state, orgData: {...state.orgData, orgLists}}
        }

        case "COMPANY_DETAIL": {
            if(action.payload.accountManager) action.payload.accountManager = {...action.payload.accountManager, label: getName(action.payload.accountManager), value: action.payload.accountManager?._id}
            if(action.payload.salesManager) action.payload.salesManager = {...action.payload.salesManager, label: getName(action.payload.salesManager), value: action.payload.salesManager?._id}
            return {...state, companyDetail: action.payload}
        }
        case "PAGINATION_ORG": {
            return {...state, orgFilter: {...state.orgFilter, ...action.payload}}
        }
        case "DASHBOARD_DETAIL": {
            return {...state, dashboard: {...state.dashboard, ...action.payload}}
        }
        case "PAGINATION_USER": {
            return {...state, orgUserFilter: {...state.orgUserFilter, ...action.payload}}
        }
        case "PAGINATION_ALL_USER": {
            return {...state, userFilter: {...state.userFilter, ...action.payload}}
        }
        case "GET_USERLIST": {
            return {...state, orgUser: action.payload}
        }
        case "GET_ALL_USERLIST": {
            return {...state, userData: action.payload}
        }
        case "DELETE_ORG": {
            return {...state, delete_org: action.payload}
        }
        case "EMPWISESTORAGE": {
            return {...state, empStorageData: action.payload}
        }
        case "EMPSTORAGE": {
            return {...state, empStorage: {...state.empStorage, ...action.payload}}
        }
        case "GETINQUIRYLIST": {
            return {...state, inquiryData: {...state.inquiryData, ...action.payload}}
        }
        case "UPDATE_INQUIRY": {
            let inquiryList = JSON.parse(JSON.stringify(state?.inquiryData?.inquiryList))
            inquiryList = inquiryList.map(_ => {
                if (_._id === action.payload._id) _ = action.payload
                return _
            })
            return {...state, inquiryData: {...state.inquiryData, inquiryList}}
        }
        case "INQUIRYDATE": {
            return {...state, inquiryFilter: {...state.inquiryFilter, ...action.payload}}
        }
        case "ATTRITION_FILTER": {
            return {...state, attritionFilter: {...state.attritionFilter, ...action.payload}}
        }
        case "COUNTRY_INFO": {
            return {...state, countryInfo: [...state.countryInfo, ...action.payload]}
        }
        case "ADMINUSERLIST": {
            return {...state, adminUserData: {...action.payload}}
        }
        case "IPBLOCKINGLIST": {
            return {...state, ipBlockingData: {...state?.ipBlockingData, ...action?.payload}}
        }
        case "SETTINGITEMLIST": {
            return {...state, itemsSetting: {...state?.itemsSetting, ...action?.payload}}
        }
        case "Edit_ADMIN_USER": {
            let organizations = [...state.adminUserData.organizations]
            if (action.payload.key === "edit") {
                organizations = organizations.map(_ => {
                    if (_._id === action.payload.data._id) _ = action.payload.data
                    return _
                })
            }
            return {...state, adminUserData: {...state.adminUserData, organizations}}
        }
        case "ADMINDATA": {
            return {...state, adminUserFilter: {...state.adminUserFilter, ...action.payload}}
        }
        case "UACLIST": {
            return {...state, uacData: {...state.uacData, ...action.payload}}
        }
        case "EDIT_UACLIST": {
            let uacList = [...state.uacData.uacList]
            if (action.payload.key === "edit") {
                uacList = uacList.map((data) => {
                    if (data._id === action.payload.data._id) data = action.payload.data
                    return data
                })
            }
            return {...state, uacData: {...state.uacData, uacList}}
        }
        case "UACLISTDATA": {
            return {...state, uacDataFilter: {...state.uacDataFilter, ...action.payload}}
        }
        case "ACCESSOPTION": {
            return {...state, accessOption: action.payload}
        }
        case "UACROLE": {
            return {...state, uacRole: {...state.uacRole, ...action.payload}}
        }
        case "BANK_LIST": {
            return {...state, bankList: {...state.bankList, ...action.payload}}
        }
        case "BANK_FIELD_LIST": {
            return {...state, bankFieldList: {...state.bankFieldList, ...action.payload}}
        }
        case "BANKS": {
            return {...state, banks: {...state.banks, ...action.payload}}
        }
        case "GLOBAL_BANK_LIST_FILTER": {
            return {...state, globalBankListFilter: {...state.globalBankListFilter, ...action.payload}}
        }
        case "GLOBAL_BANK_LIST": {
            return {...state, globalBankList: {...state.globalBankList, ...action.payload}}
        }
        case "BOUNCEALERT_LIST": {
            return {...state, bounceData: action.payload}
        }
        case "BOUNCEALERT_DATA": {
            return {...state, bounceDataFilter: {...state.bounceDataFilter, ...action.payload}}
        }
        case "VERSION_DATA": {
            return {...state, versionData: {...state.versionData, ...action.payload}}
        }
        case "VERSION_FILTER": {
            return {...state, versionFilter: {...state.versionFilter, ...action.payload}}
        }
        case "RELEASE_DATA": {
            return {...state, releaseData: {...state.releaseData, ...action.payload}}
        }
        case "AFTER_RELEASE_EDIT": {
            let release = [...state?.releaseData?.release]
            if (action.key === "edit") {
                release = release.map((data) => {
                    if (data?._id === action?.payload?._id) data = action?.payload
                    return data
                })
            }
            if (action.key === "add") {
                release.unshift(action.payload)
            }
            release.sort((a, b) => a.sortOrder - b.sortOrder)
            return {...state, releaseData: {...state?.releaseData, release}}
        }
        case 'STAGES_DATA': {
            return {...state, stagesData: {...state?.stagesData, ...action?.payload}}
        }
        case 'STAGE_OPERATION': {
            let stages = [...state.stagesData.stages]
            let newStage = action?.payload
            if (action.key === 'add') {
                stages.push(newStage)
            }
            if (action.key === 'update') {
                stages = stages.map((s) => {
                    if (s._id === newStage?._id) s = newStage
                    return s
                })
            }
            if (action?.key === "delete") {
                stages = stages.filter(e => e._id !== action?.deletedId);
            }
            return {...state, stagesData: {...state.stagesData, stages}}
        }

        case 'COMPANY_DASHBOARD_DATA': {
            return {...state, companyDashboard: {...state.companyDashboard, ...action.payload}}
        }
        case "COMPANY_DASHBOARD_FILTER": {
            return {...state, companyDashboardFilter: {...state.companyDashboardFilter, ...action.payload}}
        }

        case 'AFFILIATE_LIST_DATA': {
            return {...state, affiliateData: {...state?.affiliateData, ...action?.payload}}
        }
        case 'AFFILIATE_PARTNER_DETAIL': {
            return {...state, partnerDetail: action?.payload}
        }
        case 'AFFILIATE_COMPANY_DATA': {
            return {...state, affiliateCompanyData: {...state?.affiliateCompanyData, ...action?.payload}}
        }
        case 'AFFILIATE_INQUIRY_DATA': {
            return {...state, affiliateInquiryData: {...state?.affiliateInquiryData, ...action?.payload}}
        }
        case 'PARTNER_DOCUMENTS_DATA': {
            return {...state, partnerDocumentsData: {...state?.partnerDocumentsData, ...action?.payload}}
        }
        case 'NOTE_LIST': {
            return {...state, noteList: action.payload}
        }
        {/** API USAGE MONITOR */}
        case "CREDIT_REQ_FILTER": {
            return {...state, creditReqFilter: {...state.creditReqFilter, ...action.payload}}
        }
        case "PLAN_TEMPLATE_FILTER": {
            return {...state, planTemplateFilter: {...state.planTemplateFilter, ...action.payload}}
        }
        case 'COMPANY_LIST_V2': {
            return {...state, companyListV2: action?.payload}
        }
        case "VERIFICATION_HISTORY": {
            return {...state, verificationHistory: {...state.verificationHistory, ...action.payload}}
        }
        case "PAGINATION_VERIFICATION": {
            return {
                ...state,
                verificationFilter: action.payload.isUsageData
                    ? { ...action.payload }
                    : { ...state.verificationFilter, ...action.payload }
            };
        }
        case "USED_HISTORY": {
            return {...state, usedHistory: action.payload}
        }
        case "USED_HISTORY_FILTER": {
            return {...state, usedHistoryFilter: {...state.usedHistoryFilter, ...action.payload}}
        }
        case "CREDIT_HISTORY": {
            return {...state, creditHistory: action.payload}
        }
        case "CREDIT_HISTORY_FILTER": {
            return {...state, creditHistoryFilter: {...state.creditHistoryFilter, ...action.payload}}
        }
        case 'API_CHARGES_DATA': {
            return {...state, apiChargesData: {...state?.apiChargesData, ...action?.payload}}
        }
        case 'API_CHARGES_FILTER': {
            return {...state, apiChargesFilter: {...state?.apiChargesFilter, ...action?.payload}}
        }
        case 'MASTER_FIELD_DATA': {
            return {...state, masterFieldsSetting: {...state?.masterFieldsSetting, ...action.payload}};
        }
        case "SET_PLAN_KEYS": {
            return {...state, planKeys: action.payload}
        }
        case 'INVOICE_SETTING': {
            return {...state, invoiceSetting: {...state?.invoiceSetting, ...action?.payload}}
        }
        case 'GLOBAL_INVOICE_SETTING': {
            return {...state, globalInvoiceSetting: {...state?.globalInvoiceSetting, ...action?.payload}}
        }
        case 'PROFORMA_INVOICE': {
            return {...state, proformaInvoice: {...state?.proformaInvoice, ...action?.payload}}
        }
        case 'ALL_PROFORMA_INVOICE': {
            return {...state, AllProformaInvoice: {...state?.AllProformaInvoice, ...action?.payload}}
        }
        case 'TAX_INVOICE': {
            return {...state, taxInvoice: {...state?.taxInvoice, ...action?.payload}}
        }
        case 'ALL_TAX_INVOICE': {
            return {...state, AllTaxInvoice: {...state?.AllTaxInvoice, ...action?.payload}}
        }
        case 'PAYMENT_RECEIPT': {
            return {...state, paymentReceipt: {...state?.paymentReceipt, ...action?.payload}}
        }
        case 'GLOBAL_PAYMENT_RECEIPT': {
            return {...state, globalPaymentReceipt: {...state?.globalPaymentReceipt, ...action?.payload}}
        }
        case 'NOTE_FILTER': {
            return {...state, NoteFilter: {...state?.NoteFilter, ...action?.payload}}
        }
        case 'PROJECTION_FILTER': {
            return {...state, projectionFilter: {...state?.projectionFilter, ...action?.payload}}
        }
        case 'HEAD_COUNT_FILTER': {
            return {...state, headCountFilter: {...state?.headCountFilter, ...action?.payload}}
        }
        case 'ACTIVE_STATUS_FILTER': {
            return {...state, activeStatusFilter: {...state?.activeStatusFilter, ...action?.payload}}
        }
        case 'ATTENDANCE_STATUS_FILTER': {
            return {...state, attendanceStatusFilter: {...state?.attendanceStatusFilter, ...action?.payload}}
        }
        case 'MRR_FILTER': {
            return {...state, mrrFilter: {...state?.mrrFilter, ...action?.payload}}
        }
        case 'PRODUCT_USAGE_FILTER': {
            return { ...state, productUsageFilter: { ...state?.productUsageFilter, ...action?.payload } }
        }
        case 'CATEGORY_MRR_FILTER': {
            return { ...state, categoryMrrFilter: { ...state?.categoryMrrFilter, ...action?.payload } }
        }
        case "COMPANY_MRR_FILTER": {
            return {...state, companyMrrFilter: {...state.companyMrrFilter, ...action.payload}};
        }
        case "UPCOMING_BILLING_FILTER": {
            return {...state, upcomingBillingFilter: {...state.upcomingBillingFilter, ...action.payload}};
        }
        case "BILLING_EMPLOYEE_COUNT_FILTER": {
            return {...state, billingEmployeeCountFilter: {...state.billingEmployeeCountFilter, ...action.payload}};
        }
        case "CHURNED_COMPANIES_FILTER": {
            return {...state, churnedCompaniesFilter: {...state.churnedCompaniesFilter, ...action.payload}};
        }
        case "PLAN_RENEWAL_FILTER": {
            return {...state, planRenewalFilter: {...state.planRenewalFilter, ...action.payload}};
        }
        default:
            return state;
    }
}
