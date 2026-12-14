import {attendanceReprocess, organizationService, planService} from "../service";
import {ERROR} from "./common";
import {notificationToast} from "ubs-framework/v2/common/function";

export function planList(data, next) {
    return (dispatch) => {
        planService.planList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function fetchPlanKeys(next) {
    return (dispatch) => {
        planService.fetchPlanKeys().then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (response?.result) {
                        dispatch({type: "SET_PLAN_KEYS", payload: response.result});
                    }
                    if (next) next(response);
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function createPlans(data, next) {
    return (dispatch) => {
        planService.createPlans(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    notificationToast("error", "Error", response?.error || response?.message);
                    if (next) next(response);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function updatePlans(data, next) {
    return (dispatch) => {
        planService.updatePlans(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    notificationToast("error", "Error", response?.error || response?.message);
                    if (next) next(response);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function planStatus(data, next) {
    return (dispatch) => {
        planService.planStatus(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function planDetails(data, next) {
    return (dispatch) => {
        planService.planDetails(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response?.result)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getCompanyPlan(data, next) {
    return (dispatch) => {
        planService.getCompanyPlan(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response?.result?.activePlan)
                    break;
                case 400:
                    // notificationToast("error", "Error", response?.error || response?.message);
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function assignCompanyPlan(data, next) {
    return (dispatch) => {
        planService.assignCompanyPlan(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    notificationToast("error", "Error", response?.error || response?.message);
                    if (next) next(response);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function updateCompanyPlan(data, next) {
    return (dispatch) => {
        planService.updateCompanyPlan(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    notificationToast("error", "Error", response?.error || response?.message);
                    if (next) next(response);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function getPlanHistory(data, next) {
    return (dispatch) => {
        planService.viewPlanHistory(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function deleteCompanyPlan(data, next) {
    return (dispatch) => {
        planService.deleteCompanyPlan(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function reprocess(data, next) {
    return (dispatch) => {
        attendanceReprocess.reprocess(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function fetchFilterData(data, next) {
    return (dispatch) => {
        attendanceReprocess.fetchFilterData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function getActivityLog(data, next) {
    return (dispatch) => {
        attendanceReprocess.getActivityLog(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function fetchPayment(data, next) {
    return (dispatch) => {
        organizationService.fetchPayment(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function createPayment(data, next) {
    return (dispatch) => {
        organizationService.createPayment(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function getAttritionList(data, next) {
    return (dispatch) => {
        organizationService.getAttritionList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.totalRecords,
                    }
                    dispatch({type: "ATTRITION_FILTER", payload: data})
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}


export function getAttritionLock(data, next) {
    return (dispatch) => {
        organizationService.getAttritionLock(data).then(response => {
            switch (response?.status) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.status,
                        totalRecords: response?.totalRecords,
                    }
                    dispatch({type: "ATTRITION_FILTER", payload: data})
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getAttritionEmployeeList(data, next) {
    return (dispatch) => {
        organizationService.getAttritionEmployeeList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.response?.totalRecords,
                    }
                    dispatch({type: "ATTRITION_FILTER", payload: data})
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function viewPlanActivityLog(data, next) {
    return (dispatch) => {
        planService.viewPlanActivityLog(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response?.result);
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message)
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => {
            dispatch(ERROR(e))
        })
    }
}