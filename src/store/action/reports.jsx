import {reports, planRenewalService} from "../service";
import {ERROR} from "./common";

export function revenueForcastList(data, next) {
    return (dispatch) => {
        reports.revenueForcastList(data).then(response => {
            switch (response?.code  ) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function headCountList(data, next) {
    return (dispatch) => {
        reports.headCountList(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}

export function dailyAttandanceList(data, next) {
    return (dispatch) => {
        reports.dailyAttandanceList(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function weeklyAttendanceList(data, next) {
    return (dispatch) => {
        reports.weeklyAttendanceList(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function mrrReportList(data, next) {
    return (dispatch) => {
        reports.mrrReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function newCompanyMRRReportList(data, next) {
    return (dispatch) => {
        reports.newCompanyMRRReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function countNewCompanyDetails(data, next) {
    return (dispatch) => {
        reports.countNewCompanyDetails(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function productUsageReportList(data, next) {
    return (dispatch) => {
        reports.productUsageReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "PRODUCT_USAGE_FILTER", payload: response})
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function categoryMrrReportList(data, next) {
    return (dispatch) => {
        reports.categoryMrrReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "CATEGORY_MRR_FILTER", payload: response})
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function upcomingBillingReportList(data, next) {
    return (dispatch) => {
        reports.upcomingBillingReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function billingEmployeeCountList(data, next) {
    return (dispatch) => {
        reports.billingEmployeeCountList(data).then(response => {
            // Backend handler at services/admin/reports/billingEmployeeCount.js returns
            // { code, message, payload } per the spec contract (billing-report-api.md
            // section 2.4). Other admin reports use { statusCode, result }. Normalise
            // here so callers can rely on response?.statusCode regardless.
            const normalised = {
                ...response,
                statusCode: response?.statusCode ?? response?.code,
            };
            switch (normalised?.statusCode) {
                case 200:
                    if (next) next(normalised)
                    break;
                case 400:
                    dispatch(ERROR(normalised?.error))
                    if (next) next(normalised)
                    break;
                default:
                    if (next) next(normalised)
                    break;
            }
        })
    }
}
export function billingEmployeeCountSignDrillUrl(s3Key, next) {
    return (dispatch) => {
        reports.billingEmployeeCountSignDrillUrl({s3Key}).then(response => {
            const normalised = {
                ...response,
                statusCode: response?.statusCode ?? response?.code,
            };
            switch (normalised?.statusCode) {
                case 200:
                    if (next) next(normalised)
                    break;
                default:
                    if (next) next(normalised)
                    break;
            }
        }).catch(e => {
            if (next) next({statusCode: 500, error: e?.message || 'Could not sign URL'})
        })
    }
}
export function billingEmployeeCountResolveUsers(userIds, dbId, next) {
    return (dispatch) => {
        reports.billingEmployeeCountResolveUsers({userIds, dbId}).then(response => {
            const normalised = {
                ...response,
                statusCode: response?.statusCode ?? response?.code,
            };
            switch (normalised?.statusCode) {
                case 200:
                    if (next) next(normalised)
                    break;
                default:
                    if (next) next(normalised)
                    break;
            }
        }).catch(e => {
            if (next) next({statusCode: 500, error: e?.message || 'Could not resolve users'})
        })
    }
}
export function billingEmployeeCountListLegalEntities(dbId, next) {
    return (dispatch) => {
        reports.billingEmployeeCountListLegalEntities({dbId}).then(response => {
            const normalised = {
                ...response,
                statusCode: response?.statusCode ?? response?.code,
            };
            switch (normalised?.statusCode) {
                case 200:
                    if (next) next(normalised)
                    break;
                default:
                    if (next) next(normalised)
                    break;
            }
        }).catch(e => {
            if (next) next({statusCode: 500, error: e?.message || 'Could not load legal entities'})
        })
    }
}
export function churnedCompaniesReportList(data, next) {
    return (dispatch) => {
        reports.churnedCompaniesReportList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function planRenewalList(data, next) {
    return (dispatch) => {
        planRenewalService.list(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function planRenewalGenerateInvoice(data, next) {
    return (dispatch) => {
        planRenewalService.generateInvoice(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function planRenewalGenerateAll(data, next) {
    return (dispatch) => {
        planRenewalService.generateAll(data).then(response => {
            switch (response?.code) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function planRenewalDownload(data, next) {
    return (dispatch) => {
        planRenewalService.download(data).then(response => {
            if (next) next(response);
            if (response?.code !== 200) {
                dispatch(ERROR(response?.error))
            }
        })
    }
}

// Report download actions
export function downloadReport(serviceName, data, next) {
    return (dispatch) => {
        reports[serviceName](data).then(response => {
            if (response?.statusCode === 200 && response?.url) {
                window.open(response.url, '_blank');
            }
            if (next) next(response);
            if (response?.statusCode !== 200) {
                dispatch(ERROR(response?.error || response?.message));
            }
        }).catch(e => dispatch(ERROR(e)));
    }
}