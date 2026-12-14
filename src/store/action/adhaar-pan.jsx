import {adhaarPanService} from "../service";
import {ERROR} from "./common";
import {notificationToast} from "ubs-framework/v2/common/function";

export function getBalanceDetails(data, next) {
    return (dispatch) => {
        adhaarPanService.getBalanceDetails(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getSummaryDetails(data, next) {
    return (dispatch) => {
        adhaarPanService.getSummaryDetails(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getVerificationHistory(data, next) {
    return (dispatch) => {
        adhaarPanService.getVerificationHistory(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getUsedHistory(data, next) {
    return (dispatch) => {
        adhaarPanService.getUsedHistory(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getCreditHistory(data, next) {
    return (dispatch) => {
        adhaarPanService.getCreditHistory(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    const data = {
                        list: response?.list,
                        totalRecords: response?.totalRecords,
                        statusCode: response?.statusCode,
                    }
                    dispatch({type: "CREDIT_HISTORY", payload: data})
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
