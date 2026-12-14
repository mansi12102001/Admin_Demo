import axios from "axios";
import {eraseCookie, getCookie} from "ubs-framework/v2/common/function";
import {companyModuleData} from "../action/organization";

export const api = axios.create();
const apiForm = axios.create();

const api2 = axios.create();
const LOG_STYLE = {
    REQ: 'color:#FF9F43; font-size:14px;',   //Orange
    RES: 'color:#2ECC71; font-size:14px;',   // Green
    ERR: 'color:#00C853; font-size:14px;'    // Red
};

const statusCheck = {
    validateStatus: (status) => {
        if (status === 401) {
            eraseCookie("ubs_token")
            const accountUrl = process.env.REACT_APP_ACCOUNT_MODULE_URL;
            window.location.href = `${accountUrl}/login`;
        } else {
            return true;
        }
    }
}

const quietStatus = { validateStatus: () => true };

function onError(response) {
    return response.data;
}


function onSuccess(response) {
    return response.data;
}

export const setToken = (token) => {
    api.defaults.headers.common['Authorization'] = token
    apiForm.defaults.headers.common['Authorization'] = token
    api2.defaults.headers.common['Authorization'] = token
}

api.defaults.baseURL = process.env.REACT_APP_ADMIN_API_URL;
api.defaults.headers.post["Content-Type"] = "application/json";
api.defaults.headers.post["Accept"] = "application/json";
api.defaults.headers.common['Authorization'] = getCookie('ubs_token')

apiForm.defaults.baseURL = process.env.REACT_APP_ADMIN_API_URL;
apiForm.defaults.headers.post["Content-Type"] = "multipart/form-data";
apiForm.defaults.headers.post["Accept"] = "multipart/form-data";
apiForm.defaults.headers.common['Authorization'] = getCookie('ubs_token')

api2.defaults.baseURL = window.location.href.includes('.superworks.net') ? 'https://apicall.superworks.net:3125' : window.location.href.includes('.superworks.com') ? 'https://apicall2.superworks.com' :  process.env.REACT_APP_ADMIN_API_URL;
api2.defaults.headers.post["Content-Type"] = "application/json";
api2.defaults.headers.post["Accept"] = "application/json";
api2.defaults.headers.common['Authorization'] = getCookie('ubs_token')

export const creditRequests = {
    getList: (data) => api.post("admin/auth/wallet/read", data, statusCheck).then(onSuccess, onError),
    createCreditReq: (data) => api.post("admin/auth/wallet/create", data, statusCheck).then(onSuccess, onError),
    updateCreditStatus: (data) => api.post("admin/auth/wallet/updateStatus", data, statusCheck).then(onSuccess, onError),
}

export const adhaarPanService = {
    getBalanceDetails: (data) => api.post("admin/auth/wallet/balance", data, statusCheck).then(onSuccess, onError),
    getSummaryDetails: (data) => api.post("admin/auth/wallet/history/apiSummary", data, statusCheck).then(onSuccess, onError),
    getVerificationHistory: (data) => api.post("admin/auth/wallet/history/read", data, statusCheck).then(onSuccess, onError),
    getUsedHistory: (data) => api.post("admin/auth/wallet/history/usedSummary", data, statusCheck).then(onSuccess, onError),
    getCreditHistory: (data) => api.post("admin/auth/wallet/read", data, statusCheck).then(onSuccess, onError),
}
export const attendanceReprocess = {
    reprocess: (data) => api2.post("admin/auth/attendance/reprocess", data, statusCheck).then(onSuccess, onError),
    fetchFilterData: (data) => api.post("admin/auth/attendance/reprocess/filter", data, statusCheck).then(onSuccess, onError),
    getActivityLog: (data) => api.post("admin/auth/attendance/reprocess/log", data, statusCheck).then(onSuccess, onError),
}

export const planService = {
    planList: (data) => api.post("admin/auth/plan/template/list", data, statusCheck).then(onSuccess, onError),
    createPlans: (data) => api.post("admin/auth/plan/template/create", data, statusCheck).then(onSuccess, onError),
    updatePlans: (data) => api.post("admin/auth/plan/template/edit", data, statusCheck).then(onSuccess, onError),
    planDetails: (data) => api.post("admin/auth/plan/template/fetch", data, statusCheck).then(onSuccess, onError),
    planStatus: (data) => api.post("admin/auth/plan/statusUpdate", data, statusCheck).then(onSuccess, onError),
    getCompanyPlan: (data) => api.post("admin/auth/company/plan/list", data, statusCheck).then(onSuccess, onError),
    assignCompanyPlan: (data) => api.post("admin/auth/plan/company/assign", data, statusCheck).then(onSuccess, onError),
    updateCompanyPlan: (data) => api.post("admin/auth/plan/company/update", data, statusCheck).then(onSuccess, onError),
    viewPlanHistory: (data) => api.post("admin/auth/plan/history", data, statusCheck).then(onSuccess, onError),
    deleteCompanyPlan: (data) => api.post("admin/auth/company/plan/delete", data, statusCheck).then(onSuccess, onError),
    fetchPlanKeys: () => api.get("admin/auth/plan/fetchPlanKeys", statusCheck).then(onSuccess, onError),
    viewPlanActivityLog: (data) => api.post("admin/auth/plan/template/history", data, statusCheck).then(onSuccess, onError),
};

export const userService = {
    getUserList: (data) => api.post("admin/auth/users", data, statusCheck).then(onSuccess, onError),
    getAllUserList: (data) => api.post("admin/auth/userslist", data, statusCheck).then(onSuccess, onError),
    getEmpStorage: (data) => api.post("admin/auth/users/employeewisestorage", data, statusCheck).then(onSuccess, onError),
    getEmployeeDetail: (data) => api.post("admin/auth/users/view", data, statusCheck).then(onSuccess, onError),
    getUserEdit: (data) => api.post("admin/auth/users/useredit", data, statusCheck).then(onSuccess, onError),
    readPreference: (data) => api.post("admin/auth/user/preference/read", data, statusCheck).then(onSuccess, onError),
    savePreference: (data) => api.post("admin/auth/user/preference/save", data, statusCheck).then(onSuccess, onError),
    listSavedFilters: (data) => api.post("admin/auth/user/saved-filter/list", data, statusCheck).then(onSuccess, onError),
    createSavedFilter: (data) => api.post("admin/auth/user/saved-filter/create", data, statusCheck).then(onSuccess, onError),
    updateSavedFilter: (data) => api.post("admin/auth/user/saved-filter/update", data, statusCheck).then(onSuccess, onError),
    deleteSavedFilter: (data) => api.post("admin/auth/user/saved-filter/delete", data, statusCheck).then(onSuccess, onError),
};

export const bankService = {
    getBankList: (data) => api.post("admin/auth/services/bank/format", data, statusCheck).then(onSuccess, onError),
    getBankFieldList: (data) => api.post("admin/auth/services/bank/field", data, statusCheck).then(onSuccess, onError),
    getBanks: (data) => api.post("admin/auth/services/bank", data, statusCheck).then(onSuccess, onError),
    addBankFormat: (data) => api.post("admin/auth/services/bank/format/create", data, statusCheck).then(onSuccess, onError),
    updateBankFormat: (data) => api.post("admin/auth/services/bank/format/update", data, statusCheck).then(onSuccess, onError),
    fetchBankFormat: (data) => api.post("admin/auth/services/bank/format/get", data, statusCheck).then(onSuccess, onError),
    deleteBankFormat: (data) => api.post("admin/auth/services/bank/format/delete", data, statusCheck).then(onSuccess, onError),
    cloneBankFormat: (data) => api.post("admin/auth/services/bank/format/clone", data, statusCheck).then(onSuccess, onError),
    downloadFormat: (data) => api.post("admin/auth/services/bank/format/download", data, statusCheck).then(onSuccess, onError),

    getGlobalBankList: (data) => api.post("admin/auth/services/bank/list", data, statusCheck).then(onSuccess, onError),
    addGlobalBank: (data) => api.post("admin/auth/services/bank/create", data, statusCheck).then(onSuccess, onError),
    updateGlobalBank: (data) => api.post("admin/auth/services/bank/update", data, statusCheck).then(onSuccess, onError),
    deleteGlobalBank: (data) => api.post("admin/auth/services/bank/delete", data, statusCheck).then(onSuccess, onError),
    getVideoURL: (data) => api.post("admin/auth/productVideo/read", data, statusCheck).then(onSuccess, onError),
    updateVideoURL: (data) => api.post("admin/auth/productVideo/update", data, statusCheck).then(onSuccess, onError),

    companyList: (data) => api.post("admin/auth/services/company/list", data, statusCheck).then(onSuccess, onError),
    updateAssignList: (data) => api.post("admin/auth/services/bank/format/assign", data, statusCheck).then(onSuccess, onError),

};

export const organizationService = {
    createOrg: (data) => api.post("admin/auth/services/inquiry/createorganization", data, statusCheck).then(onSuccess, onError),
    deleteOrganization: (data) => api.post("admin/auth/organizations/remove", data, statusCheck).then(onSuccess, onError),
    disableOrganization: (data) => api.post("admin/auth/organizations/enable", data, statusCheck).then(onSuccess, onError),
    getOrganizationList: (data) => api.post("admin/auth/organizations", data, statusCheck).then(onSuccess, onError),
    companyModuleData: (data) => api.post("admin/auth/organizations/download", data, statusCheck).then(onSuccess, onError),
    exportLogsList: (data) => api.post("admin/auth/exports/logs/list", data, quietStatus).then(onSuccess, onError),
    getOrganizationDetail: (data) => api.post("admin/auth/organizations/view", data, statusCheck).then(onSuccess, onError),
    assignPartner: (data) => api.post("admin/auth/organizations/assignPartner", data, statusCheck).then(onSuccess, onError),
    getDashBoardDetail: (data) => api.post("admin/auth/organizations/companydetail", data, statusCheck).then(onSuccess, onError),
    getSettings: (data) => api.post("admin/auth/organizations/setting", data, statusCheck).then(onSuccess, onError),
    empDateSettings: (data) => api.post("admin/auth/organizations/generate", data, statusCheck).then(onSuccess, onError),
    updatePaid: (data) => api.post("admin/auth/organizations/updateStatus", data, statusCheck).then(onSuccess, onError),
    updateStage: (data) => api.post("admin/auth/organizations/updateStage", data, statusCheck).then(onSuccess, onError),
    updateNextCallDate: (data) => api.post("admin/auth/organizations/updateNextCallDate", data, statusCheck).then(onSuccess, onError),
    updateG2Review: (data) => api.post("admin/auth/organizations/updateG2Review", data, statusCheck).then(onSuccess, onError),
    updateSupportModule: (data) => api.post("admin/auth/organizations/supportModule", data, statusCheck).then(onSuccess, onError),
    changeOrgPassword: (data) => api.post("admin/auth/organizations/password", data, statusCheck).then(onSuccess, onError),
    getCurrency: (data) => api.post("admin/auth/organizations/billing/invoicesetting/territoriesList", data, statusCheck).then(onSuccess, onError),

    exportModule: (exportEndPoint, data) => api.post(exportEndPoint, data, statusCheck).then(onSuccess, onError),
    importModule: (data) => apiForm.post("adminFileUpload", data, statusCheck).then(onSuccess, onError),
    getHistoryOfImportExport: (data) => api.post("admin/auth/organizations/importexports/logs/list", data, statusCheck).then(onSuccess, onError),
    getHistoryOfSettings: (data) => api.post("admin/auth/organizations/importexports/logs/list", data, statusCheck).then(onSuccess, onError),

    biometricsDevice: (data) => api.post("admin/auth/bio/list", data, statusCheck).then(onSuccess, onError),
    biometricsDeviceQueue: (data) => api.post("admin/auth/bio/queue", data, statusCheck).then(onSuccess, onError),
    createBiometricsDeviceQueue: (data) => api.post("admin/auth/bio/request", data, statusCheck).then(onSuccess, onError),

    getAPIKeys: (data) => api.post("admin/auth/bio/apiList", data, statusCheck).then(onSuccess, onError),
    createAPIKey: (data) => api.post("admin/auth/bio/generate", data, statusCheck).then(onSuccess, onError),
    getProductUser: (data) => api.post("admin/auth/organizations/productUserCount", data, statusCheck).then(onSuccess, onError),

    addContactList: (data) => api.post("admin/auth/organizations/createContactdetails", data, statusCheck).then(onSuccess, onError),
    updateCompanyDetails: (data) => api.post("admin/auth/organizations/companydetail/update", data, statusCheck).then(onSuccess, onError),
    searchAdminUser: (data) => api.post("admin/auth/organizations/setting/adminuser", data, statusCheck).then(onSuccess, onError),

    fetchPayment: (data) => api.post("admin/auth/organizations/fetchPymentbar", data, statusCheck).then(onSuccess, onError),
    createPayment: (data) => api.post("admin/auth/organizations/createPymentbar", data, statusCheck).then(onSuccess, onError),

    editNote: (data) => api.post("admin/auth/organizations/note/edit", data, statusCheck).then(onSuccess, onError),
    addNote: (data) => api.post("admin/auth/organizations/note", data, statusCheck).then(onSuccess, onError),
    getNote: (data) => api.post("admin/auth/organizations/note/list", data, statusCheck).then(onSuccess, onError),

    /** Proforma Invoice */
    proformaInvoiceList: (data) => api.post("admin/auth/billing/invoice/proforma/list", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceView: (data) => api.post("admin/auth/billing/invoice/proforma/view", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceSendMail: (data) => api.post("admin/auth/billing/invoice/proforma/sendEmail", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceEdit: (data) => api.post("admin/auth/billing/invoice/proforma/edit", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceDelete: (data) => api.post("admin/auth/billing/invoice/proforma/delete", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceDownload: (data) => api.post("admin/auth/billing/invoice/generate/pdf", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceApprove: (data) => api.post("admin/auth/billing/invoice/proforma/approve", data, statusCheck).then(onSuccess, onError),
    autoBillingInvoice: (data) => api.post("admin/auth/billing/statusUpdate", data, statusCheck).then(onSuccess, onError),
    recordAdvancePayment: (data) => api.post("admin/auth/billing/invoice/proforma/recordAdvancePayment", data, statusCheck).then(onSuccess, onError),
    advancePaymentList: (data) => api.post("admin/auth/billing/invoice/proforma/getCustomerAdvanceBalance", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceLogsList: (data) => api.post("admin/auth/billing/activity/logs/list", data, statusCheck).then(onSuccess, onError),
    proformaInvoiceLogView: (data) => api.post("admin/auth/billing/activity/logs/view", data, statusCheck).then(onSuccess, onError),

    /** Tax Invoice */
    taxInvoiceList: (data) => api.post("admin/auth/billing/invoice/tax/list", data, statusCheck).then(onSuccess, onError),
    taxInvoiceView: (data) => api.post("admin/auth/billing/invoice/tax/view", data, statusCheck).then(onSuccess, onError),
    taxInvoiceEdit: (data) => api.post("admin/auth/billing/invoice/tax/edit", data, statusCheck).then(onSuccess, onError),

    /** Payment Receipt */
    paymentReceiptList: (data) => api.post("admin/auth/billing/invoice/proforma/payment/list", data, statusCheck).then(onSuccess, onError),
    paymentReceiptView: (data) => api.post("admin/auth/billing/invoice/proforma/payment/view", data, statusCheck).then(onSuccess, onError),

    /** Attrition */
    getAttritionList: (data) => api.post("admin/auth/organizations/attrition/report/list", data, statusCheck).then(onSuccess, onError),
    /** Billing lock */
    getAttritionLock: (data) => api.post("admin/auth/organizations/attrition/lock", data, statusCheck).then(onSuccess, onError),
    /** Billing employee list */
    getAttritionEmployeeList: (data) => api.post("admin/auth/organizations/attrition/userList", data, statusCheck).then(onSuccess, onError),
    getSearchedOrganization: (data) => api.post("admin/auth/organizationsV2", data, statusCheck).then(onSuccess, onError),
    billingModuleData: (data) => api.post("admin/auth/organizations/billing/report/download", data, statusCheck).then(onSuccess, onError),

    /** Face Configuration */
    faceAppUpdate: (data) => api.post("admin/auth/faceApp/setting/update", data, statusCheck).then(onSuccess, onError),
    faceAppGet: (data) => api.post("admin/auth/faceApp/setting/get", data, statusCheck).then(onSuccess, onError),
};

export const InquiryService = {
    getCountryList: (data) => api.post("admin/auth/services/countryInfo", data, statusCheck).then(onSuccess, onError),
    getInquiryList: (data) => api.post("admin/auth/services/inquiry", data, statusCheck).then(onSuccess, onError),
    deleteInquiryList: (data) => api.post("admin/auth/services/inquiry/remove", data, statusCheck).then(onSuccess, onError),
    editInquiryList: (data) => api.post("admin/auth/services/inquiry/edit", data, statusCheck).then(onSuccess, onError),
    addInquiry: (data) => api.post("admin/auth/services/inquiry/create", data, statusCheck).then(onSuccess, onError)
}
export const settingsService = {
    adminUserList: (data) => api.post("admin/auth/setting/adminuser", data, statusCheck).then(onSuccess, onError),
    deleteUser: (data) => api.post("admin/auth/setting/adminuser/enable", data, statusCheck).then(onSuccess, onError),
    updateUser: (data) => api.post("admin/auth/setting/adminuser/update", data, statusCheck).then(onSuccess, onError),
    getUac: (data) => api.post("admin/auth/setting/uac/list", data, statusCheck).then(onSuccess, onError),
    uacAccessLevel: (data) => api.post("admin/auth/setting/uac", data, statusCheck).then(onSuccess, onError),
    delUac: (data) => api.post("admin/auth/setting/uac/delete", data, statusCheck).then(onSuccess, onError),
    viewUac: (data) => api.post("admin/auth/setting/uac/view", data, statusCheck).then(onSuccess, onError),
    createUac: (data) => api.post("admin/auth/setting/uac/create", data, statusCheck).then(onSuccess, onError),
    updateAccess: (data) => api.post("admin/auth/setting/uac/update", data, statusCheck).then(onSuccess, onError),
    invoiceSettingList: (data) => api.post("admin/auth/setting/invoice/history/list", data, statusCheck).then(onSuccess, onError),
    globalInvoiceSettingUpdate: (data) => api.post("admin/auth/setting/invoice/update", data, statusCheck).then(onSuccess, onError),
    globalInvoiceSettingFetch: (data) => api.post("admin/auth/setting/invoice/fetch", data, statusCheck).then(onSuccess, onError),
    ipBlockingList: (data) => api.post("admin/auth/setting/ipblocking/list", data, statusCheck).then(onSuccess, onError),
    ipBlockingFetch: (data) => api.post("admin/auth/setting/ipblocking/fetch", data, statusCheck).then(onSuccess, onError),
    createIPBlocking: (data) => api.post("admin/auth/setting/ipblocking/create", data, statusCheck).then(onSuccess, onError),
    updateIPBlocking: (data) => api.post("admin/auth/setting/ipblocking/update", data, statusCheck).then(onSuccess, onError),
    deleteIPBlocking: (data) => api.post("admin/auth/setting/ipblocking/delete", data, statusCheck).then(onSuccess, onError),
    getAssignList: (data) => api.post("admin/auth/setting/ipblocking/assignList", data, statusCheck).then(onSuccess, onError),
    userIPBlockingAssign: (data) => api.post("admin/auth/setting/ipblocking/user/assigns", data, statusCheck).then(onSuccess, onError),
    getIPAssignHistory:(data) => api.post("admin/auth/setting/ipblocking/assign/employeeList/logs", data, statusCheck).then(onSuccess, onError),
    getIPBlockingHistory:(data) => api.post("admin/auth/setting/ipblocking/activity/logs", data, statusCheck).then(onSuccess, onError),
    readItems: (data) => api.post("admin/auth/setting/invoiceItems/read", data, statusCheck).then(onSuccess, onError),
    createItem: (data) => api.post("admin/auth/setting/invoiceItems/create", data, statusCheck).then(onSuccess, onError),
    updateItem: (data) => api.post("admin/auth/setting/invoiceItems/update", data, statusCheck).then(onSuccess, onError),
    deleteItem: (data) => api.post("admin/auth/setting/invoiceItems/delete", data, statusCheck).then(onSuccess, onError),

}
export const buildInfoService = {
    read: (data) => api.post("admin/auth/buildInfo/read", data, statusCheck).then(onSuccess, onError),
    update: (data) => api.post("admin/auth/buildInfo/update", data, statusCheck).then(onSuccess, onError),
}
// OTA Dashboard talks to S3 directly from the browser (keys from user/me, memory only).
export {otaService, setOtaAwsCredentials} from "./ota-s3";
export const bounceAlert = {
    bounceAlertDetail: (data) => api.post("admin/auth/bouncealerts/list", data, statusCheck).then(onSuccess, onError),
    addBounceAlert: (data) => api.post("admin/auth/bouncealerts/add", data, statusCheck).then(onSuccess, onError),
    deleteBounceAlert: (data) => api.post("admin/auth/bouncealerts/delete", data, statusCheck).then(onSuccess, onError),
    deleteEmailDetail:(data) => api.post("admin/auth/bouncealerts/deleteInBulk", data, statusCheck).then(onSuccess, onError)
}
export const releaseService = {
    versionList: (data) => api.post("admin/auth/versions/list", data, statusCheck).then(onSuccess, onError),
    add: (data) => api.post("admin/auth/versions/add", data, statusCheck).then(onSuccess, onError),
    edit: (data) => api.post("admin/auth/versions/edit", data, statusCheck).then(onSuccess, onError),
    delete: (data) => api.post("admin/auth/versions/delete", data, statusCheck).then(onSuccess, onError),
    releaseList: (data) => api.post("admin/auth/release/list", data, statusCheck).then(onSuccess, onError),
    deleteRelease: (data) => api.post("admin/auth/release/delete", data, statusCheck).then(onSuccess, onError),
    addReleaseFile: (data) => api.post("/adminfileuploads", data, statusCheck).then(onSuccess, onError),
    addReleaseData: (data) => api.post("/admin/auth/release/add", data, statusCheck).then(onSuccess, onError),
    editReleaseData: (data) => api.post("admin/auth/release/edit", data, statusCheck).then(onSuccess, onError),
    moveRelease: (data) => api.post("admin/auth/release/update/sortOrder", data, statusCheck).then(onSuccess, onError),
    clearCache: (data) => api.get(`clearCache/${data}`, data, statusCheck).then(onSuccess, onError),
}

export const stageService = {
    stagesData: (data) => api.post("admin/auth/stage/list", data, statusCheck).then(onSuccess, onError),
}
export const dashboardService = {
    analyticsCompanyList: (data) => api.post("admin/auth/analytics/companyList", data, statusCheck).then(onSuccess, onError),
}

export const affiliateService = {
    affiliateList: (data) => api.post("affiliate/affiliateList", data, statusCheck).then(onSuccess, onError), // partner list
    updateStatus: (data) => api.post("affiliate/updateStatus", data, statusCheck).then(onSuccess, onError), // partner's update status
    referralCompanyList: (data) => api.post("affiliate/referralCompanyList", data, statusCheck).then(onSuccess, onError), // referred companies list
    referralInquiryList: (data) => api.post("affiliate/referralInquiryList", data, statusCheck).then(onSuccess, onError), // referred inquiries list (all partners or one)
    adminUpdatePassword: (data) => api.post("affiliate/adminUpdatePassword", data, statusCheck).then(onSuccess, onError), // admin sets a partner's password
    adminAddPartner: (data) => api.post("affiliate/adminAddPartner", data, statusCheck).then(onSuccess, onError), // admin adds a partner directly
    adminGeneratePartnerPassword: (data) => api.post("affiliate/adminGeneratePartnerPassword", data, statusCheck).then(onSuccess, onError), // admin triggers password generation + welcome email
    adminGetPartner: (data) => api.post("affiliate/adminGetPartner", data, statusCheck).then(onSuccess, onError), // admin fetches a single partner by id
    adminDeletePartner: (data) => api.post("affiliate/adminDeletePartner", data, statusCheck).then(onSuccess, onError), // admin hard-deletes a partner with cascade
    adminUpdateProfile: (data) => api.post("affiliate/adminUpdateProfile", data, statusCheck).then(onSuccess, onError), // admin updates a partner's profile
    documentList: (data) => api.post("affiliate/documents/list", data, statusCheck).then(onSuccess, onError),
    documentCreate: (data) => api.post("affiliate/documents/create", data, statusCheck).then(onSuccess, onError),
    documentUpdate: (data) => api.post("affiliate/documents/update", data, statusCheck).then(onSuccess, onError),
    documentDelete: (data) => api.post("affiliate/documents/delete", data, statusCheck).then(onSuccess, onError),
    documentRemoveFile: (data) => api.post("affiliate/documents/removeFile", data, statusCheck).then(onSuccess, onError),
    documentUpload: (data) => api.post("/adminfileuploads", data, statusCheck).then(onSuccess, onError), // multipart
}

export const apiChargesService = {
    apiChargesData: (data) => api.post("admin/auth/api/read", data, statusCheck).then(onSuccess, onError),
    createAPICharges: (data) => api.post("admin/auth/api/create", data, statusCheck).then(onSuccess, onError),
    updateAPICharges: (data) => api.post("admin/auth/api/update", data, statusCheck).then(onSuccess, onError),
    selectAPIs: (data) => api.post("admin/auth/api/doc/read", data, statusCheck).then(onSuccess, onError),
    updateSelectAPIs: (data) => api.post("admin/auth/api/doc/update", data, statusCheck).then(onSuccess, onError),
}

export const masterFieldsSetting = {
    readFields: (data) => api.post("admin/auth/master/fields/read", data, statusCheck).then(onSuccess, onError),
    readFieldOptions: (data) => api.post("admin/auth/master/fields/options", data, statusCheck).then(onSuccess, onError),
    createField: (data) => api.post("admin/auth/master/fields/create", data, statusCheck).then(onSuccess, onError),
    updateField: (data) => api.post("admin/auth/master/fields/update", data, statusCheck).then(onSuccess, onError),
    deleteField: (data) => api.post("admin/auth/master/fields/delete", data, statusCheck).then(onSuccess, onError),
};

export const reports = {
    revenueForcastList: (data) => api.post("admin/auth/report/revenueForcast/generate" , data, statusCheck).then(onSuccess, onError),
    headCountList: (data) => api.post("admin/auth/report/weeklyHeadcount/generate", data, statusCheck).then(onSuccess, onError),
    dailyAttandanceList: (data) => api.post("admin/auth/report/dailyAttandanceOverview/generate", data, statusCheck).then(onSuccess, onError),
    weeklyAttendanceList: (data) => api.post("admin/auth/report/weeklyAttendanceStatus/generate", data, statusCheck).then(onSuccess, onError),
    mrrReportList: (data) => api.post("admin/auth/report/mrrOverview/generate", data, statusCheck).then(onSuccess, onError),
    newCompanyMRRReportList: (data) => api.post("admin/auth/report/newCompanyMrr/generate", data, statusCheck).then(onSuccess, onError),
    productUsageReportList: (data) => api.post("admin/auth/report/productWiseCompanyUserReport/generate", data, statusCheck).then(onSuccess, onError),
    categoryMrrReportList: (data) => api.post("admin/auth/report/mrrReport/generate", data, statusCheck).then(onSuccess, onError),
    countNewCompanyDetails: (data) => api.post("admin/auth/report/newCompany/details", data, statusCheck).then(onSuccess, onError),
    churnedCompaniesReportList: (data) => api.post("admin/auth/report/churnedCompanies/generate", data, statusCheck).then(onSuccess, onError),
    upcomingBillingReportList: (data) => api.post("admin/auth/report/upcomingBilling/generate", data, statusCheck).then(onSuccess, onError),
    billingEmployeeCountList: (data) => api.post("admin/auth/report/billingEmployeeCount/generate", data, statusCheck).then(onSuccess, onError),
    billingEmployeeCountSignDrillUrl: (data) => api.post("admin/auth/report/billingEmployeeCount/signDrillUrl", data, statusCheck).then(onSuccess, onError),
    billingEmployeeCountResolveUsers: (data) => api.post("admin/auth/report/billingEmployeeCount/resolveUsers", data, statusCheck).then(onSuccess, onError),
    billingEmployeeCountListLegalEntities: (data) => api.post("admin/auth/report/billingEmployeeCount/listLegalEntities", data, statusCheck).then(onSuccess, onError),
    // Report downloads
    downloadRevenueForcast: (data) => api.post("admin/auth/report/revenueForcast/download", data, statusCheck).then(onSuccess, onError),
    downloadMrrOverview: (data) => api.post("admin/auth/report/mrrOverview/download", data, statusCheck).then(onSuccess, onError),
    downloadCategoryMrr: (data) => api.post("admin/auth/report/mrrReport/download", data, statusCheck).then(onSuccess, onError),
    downloadUpcomingBilling: (data) => api.post("admin/auth/report/upcomingBilling/download", data, statusCheck).then(onSuccess, onError),
    downloadNewCompanyMrr: (data) => api.post("admin/auth/report/newCompanyMrr/download", data, statusCheck).then(onSuccess, onError),
    downloadChurnedCompanies: (data) => api.post("admin/auth/report/churnedCompanies/download", data, statusCheck).then(onSuccess, onError),
    downloadBillingEmployeeCount: (data) => api.post("admin/auth/report/billingEmployeeCount/download", data, statusCheck).then(onSuccess, onError),
    downloadBillingEmployeeCountUsers: (data) => api.post("admin/auth/report/billingEmployeeCount/downloadUsers", data, statusCheck).then(onSuccess, onError),
    downloadBillingEmployeeCountProducts: (data) => api.post("admin/auth/report/billingEmployeeCount/downloadProducts", data, statusCheck).then(onSuccess, onError),
};

export const planRenewalService = {
    list: (data) => api.post("admin/auth/billing/plan-renewal/list", data, statusCheck).then(onSuccess, onError),
    generateInvoice: (data) => api.post("admin/auth/billing/plan-renewal/generate-invoice", data, statusCheck).then(onSuccess, onError),
    generateAll: (data) => api.post("admin/auth/billing/plan-renewal/generate-all", data, statusCheck).then(onSuccess, onError),
    download: (data) => api.post("admin/auth/billing/plan-renewal/download", data, statusCheck).then(onSuccess, onError),
};

export const billingWalletService = {
    settingFetch: (data) => api.post("admin/auth/billing/wallet/setting/fetch", data, statusCheck).then(onSuccess, onError),
    billingDetailRead: (data) => api.post("admin/auth/billing/detail/read", data, statusCheck).then(onSuccess, onError),
    billingDetailUpdate: (data) => api.post("admin/auth/billing/detail/update", data, statusCheck).then(onSuccess, onError),
    billingDetailHistory: (data) => api.post("admin/auth/billing/detail/history", data, statusCheck).then(onSuccess, onError),
    billingDetailGstinLookup: (data) => api.post("admin/auth/billing/detail/gstin-lookup", data, statusCheck).then(onSuccess, onError),
    billingDetailDocumentUpload: (data) => api.post("admin/auth/billing/detail/document/upload", data, statusCheck).then(onSuccess, onError),
    billingDetailDocumentDelete: (data) => api.post("admin/auth/billing/detail/document/delete", data, statusCheck).then(onSuccess, onError),
    settingUpdate: (data) => api.post("admin/auth/billing/wallet/setting/update", data, statusCheck).then(onSuccess, onError),
    settingHistory: (data) => api.post("admin/auth/billing/wallet/setting/history", data, statusCheck).then(onSuccess, onError),
    settingInvoicePreview: (data) => api.post("admin/auth/billing/wallet/setting/invoice-preview", data, statusCheck).then(onSuccess, onError),
    invoiceTermPreview: (data) => api.post("admin/auth/billing/invoiceBase/term/preview", data, statusCheck).then(onSuccess, onError),
    invoiceTermGenerate: (data) => api.post("admin/auth/billing/invoiceBase/term/generate", data, statusCheck).then(onSuccess, onError),
    invoiceCatchupPreview: (data) => api.post("admin/auth/billing/invoiceBase/catchup/preview", data, statusCheck).then(onSuccess, onError),
    invoiceCatchupGenerate: (data) => api.post("admin/auth/billing/invoiceBase/catchup/generate", data, statusCheck).then(onSuccess, onError),
    invoiceOveragePreview: (data) => api.post("admin/auth/billing/invoiceBase/overage/preview", data, statusCheck).then(onSuccess, onError),
    invoiceOverageGenerate: (data) => api.post("admin/auth/billing/invoiceBase/overage/generate", data, statusCheck).then(onSuccess, onError),
    invoiceDryRunInvoicesList: (data) => api.post("admin/auth/billing/invoiceBase/dryRunInvoices/list", data, statusCheck).then(onSuccess, onError),
    cronQAList: (data) => api.post("admin/auth/billing/cronQA/list", data, statusCheck).then(onSuccess, onError),
    cronQAPreview: (data) => api.post("admin/auth/billing/cronQA/preview", data, statusCheck).then(onSuccess, onError),
    cronQARun: (data) => api.post("admin/auth/billing/cronQA/run", data, statusCheck).then(onSuccess, onError),
    settingNotifyClient: (data) => api.post("admin/auth/billing/wallet/setting/notify-client", data, statusCheck).then(onSuccess, onError),
    globalSettingFetch: (data) => api.post("admin/auth/billing/wallet/setting/global/fetch", data, statusCheck).then(onSuccess, onError),
    mailTemplateList: (data) => api.post("admin/auth/billing/mail-template/list", data, statusCheck).then(onSuccess, onError),
    mailTemplateCreate: (data) => api.post("admin/auth/billing/mail-template/create", data, statusCheck).then(onSuccess, onError),
    mailTemplateUpdate: (data) => api.post("admin/auth/billing/mail-template/update", data, statusCheck).then(onSuccess, onError),
    mailTemplateDelete: (data) => api.post("admin/auth/billing/mail-template/delete", data, statusCheck).then(onSuccess, onError),
    mailTemplatePreview: (data) => api.post("admin/auth/billing/mail-template/preview", data, statusCheck).then(onSuccess, onError),
    globalSettingUpdate: (data) => api.post("admin/auth/billing/wallet/setting/global/update", data, statusCheck).then(onSuccess, onError),
    globalSettingActivity: (data) => api.post("admin/auth/billing/wallet/setting/global/activity", data, statusCheck).then(onSuccess, onError),
    companyBlockFetch: (data) => api.post("admin/auth/billing/company/block/fetch", data, statusCheck).then(onSuccess, onError),
    companyBlockUpdate: (data) => api.post("admin/auth/billing/company/block/update", data, statusCheck).then(onSuccess, onError),
    balanceRead: (data) => api.post("admin/auth/billing/wallet/balance/fetch", data, statusCheck).then(onSuccess, onError),
    historyRead: (data) => api.post("admin/auth/billing/wallet/balance/history", data, statusCheck).then(onSuccess, onError),
    historyExport: (data) => api.post("admin/auth/billing/wallet/balance/history/export", data, statusCheck).then(onSuccess, onError),
    entryCreate: (data) => api.post("admin/auth/billing/wallet/entry/create", data, statusCheck).then(onSuccess, onError),
    entryUpdate: (data) => api.post("admin/auth/billing/wallet/entry/update", data, statusCheck).then(onSuccess, onError),
    entryDelete: (data) => api.post("admin/auth/billing/wallet/entry/delete", data, statusCheck).then(onSuccess, onError),
    paymentQuote: (data) => api.post("admin/auth/billing/wallet/payment/quote", data, statusCheck).then(onSuccess, onError),
    paymentGenerate: (data) => api.post("admin/auth/billing/wallet/payment/generate", data, statusCheck).then(onSuccess, onError),
    paymentGenerateAndSend: (data) => api.post("admin/auth/billing/wallet/payment/generateAndSend", data, statusCheck).then(onSuccess, onError),
    paymentResend: (data) => api.post("admin/auth/billing/wallet/payment/resend", data, statusCheck).then(onSuccess, onError),
    paymentSyncStatus: (data) => api.post("admin/auth/billing/wallet/payment/syncStatus", data, statusCheck).then(onSuccess, onError),
    paymentCancel: (data) => api.post("admin/auth/billing/wallet/payment/cancel", data, statusCheck).then(onSuccess, onError),
    paymentList: (data) => api.post("admin/auth/billing/wallet/payment/list", data, statusCheck).then(onSuccess, onError),
    deductionPreview: (data) => api.post("admin/auth/billing/wallet/deduction/preview", data, statusCheck).then(onSuccess, onError),
    deductionRun: (data) => api.post("admin/auth/billing/wallet/deduction/run", data, statusCheck).then(onSuccess, onError),
    tdsList: (data) => api.post("admin/auth/billing/tds/list", data, statusCheck).then(onSuccess, onError),
    tdsDetail: (data) => api.post("admin/auth/billing/tds/detail", data, statusCheck).then(onSuccess, onError),
    tdsComment: (data) => api.post("admin/auth/billing/tds/comment", data, statusCheck).then(onSuccess, onError),
    tdsApprove: (data) => api.post("admin/auth/billing/tds/approve", data, statusCheck).then(onSuccess, onError),
    tdsPaymentUpdate: (data) => api.post("admin/auth/billing/tds/payment/update", data, statusCheck).then(onSuccess, onError),
    tdsReject: (data) => api.post("admin/auth/billing/tds/reject", data, statusCheck).then(onSuccess, onError),
};
