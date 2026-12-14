import {affiliateService, releaseService} from "../service";
import {ERROR} from "./common";

/**
 * Partners
 * */
export function affiliateData(data, next) {
    return (dispatch) => {
        affiliateService.affiliateList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        list: response?.result,
                        totalRecords: response?.totalRecords,
                        limit: response?.limit,
                        currentPage: response?.currentPage
                    }
                    dispatch({type: 'AFFILIATE_LIST_DATA', payload: data})
                    break;
                default:
                    break;
            }
        })
    }
}

/**
 * Partner's update status
 * */
export function affiliateUpdateStatus(data, next) {
    return (dispatch) => {
        affiliateService.updateStatus(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}

/**
 * Generic file upload (used by partner documents)
 * */
export function uploadFile(data, next) {
    return (dispatch) => {
        releaseService.addReleaseFile(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        })
    }
}

/**
 * Admin fetches a single partner by id (powers partner detail page header)
 * */
export function getPartner(data, next) {
    return (dispatch) => {
        affiliateService.adminGetPartner(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    dispatch({type: 'AFFILIATE_PARTNER_DETAIL', payload: response?.user})
                    if (next) next(response)
                    break;
                case 400:
                case 404:
                    if (next) next(response)
                    dispatch(ERROR(response))
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

/**
 * Referred Companies list
 * */
export function referralCompanyList(data, next) {
    return (dispatch) => {
        affiliateService.referralCompanyList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        list: response?.organizations?.result,
                        totalRecords: response?.organizations?.totalRecords,
                        limit: response?.organizations?.limit ?? data?.limit,
                        currentPage: response?.organizations?.currentPage
                    }
                    dispatch({type: 'AFFILIATE_COMPANY_DATA', payload: data})
                    break;
                default:
                    break;
            }
        })
    }
}

/**
 * Referred Inquiries list — all partners or filtered by one
 * */
export function referralInquiryList(data, next) {
    return (dispatch) => {
        affiliateService.referralInquiryList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const payload = {
                        statusCode: response?.statusCode,
                        list: response?.inquiries?.result,
                        totalRecords: response?.inquiries?.totalRecords,
                        limit: response?.inquiries?.limit ?? data?.limit,
                        currentPage: response?.inquiries?.currentPage
                    }
                    dispatch({type: 'AFFILIATE_INQUIRY_DATA', payload: payload})
                    break;
                default:
                    break;
            }
        })
    }
}

/**
 * change password for Partner
 * */

export function adminUpdatePassword(data, next) {
    return (dispatch) => {
        affiliateService.adminUpdatePassword(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}

/**
 * Admin adds a new Partner directly — skips pending. No password emailed at creation.
 * Admin must trigger generatePartnerPassword separately from the list.
 * */
export function addPartner(data, next) {
    return (dispatch) => {
        affiliateService.adminAddPartner(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response))
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

/**
 * Admin generates a partner's password and emails credentials.
 * Idempotent — backend rejects if password is already set.
 * */
export function generatePartnerPassword(data, next) {
    return (dispatch) => {
        affiliateService.adminGeneratePartnerPassword(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                case 404:
                    if (next) next(response)
                    dispatch(ERROR(response))
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

/**
 * Admin hard-deletes a Partner — cascades to companies, referrals, withdrawals, statistics, documents
 * */
export function deletePartner(data, next) {
    return (dispatch) => {
        affiliateService.adminDeletePartner(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                case 404:
                    if (next) next(response)
                    dispatch(ERROR(response))
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

/**
 * Admin updates a Partner's profile
 * */
export function adminUpdatePartnerProfile(data, next) {
    return (dispatch) => {
        affiliateService.adminUpdateProfile(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response))
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

/* ======== Partner Documents ======== */

export function partnerDocumentList(data, next) {
    return (dispatch) => {
        affiliateService.documentList(data).then(response => {
            if (response?.statusCode === 200) {
                dispatch({
                    type: 'PARTNER_DOCUMENTS_DATA',
                    payload: {
                        list: response?.result?.list || [],
                        totalRecords: response?.result?.totalRecords || 0,
                        limit: response?.result?.limit,
                        currentPage: response?.result?.currentPage,
                        s3: response?.result?.s3 || '',
                    }
                });
            }
            if (next) next(response);
        });
    };
}

export function partnerDocumentUpload(formData, next) {
    return (dispatch) => {
        affiliateService.documentUpload(formData).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response));
            if (next) next(response);
        });
    };
}

export function partnerDocumentCreate(data, next) {
    return (dispatch) => {
        affiliateService.documentCreate(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response));
            if (next) next(response);
        });
    };
}

export function partnerDocumentUpdate(data, next) {
    return (dispatch) => {
        affiliateService.documentUpdate(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response));
            if (next) next(response);
        });
    };
}

export function partnerDocumentDelete(data, next) {
    return (dispatch) => {
        affiliateService.documentDelete(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response));
            if (next) next(response);
        });
    };
}

export function partnerDocumentRemoveFile(data, next) {
    return (dispatch) => {
        affiliateService.documentRemoveFile(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response));
            if (next) next(response);
        });
    };
}
