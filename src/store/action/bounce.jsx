import {bounceAlert} from "../service";
import {ERROR} from "./common";

export function getBounceAlert(data, next) {
    return (dispatch) => {
        bounceAlert.bounceAlertDetail(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.bounceAlertsHistory?.totalRecords,
                        bounceList: response?.bounceAlertsHistory?.result || []
                    }
                    dispatch({type: "BOUNCEALERT_LIST", payload: data})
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
export function DeleteEmail(data, next) {
    return (dispatch) => {
        bounceAlert.deleteEmailDetail(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                    }
                    dispatch({type: "ADD_DATA", payload: data})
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

export function addAlert(data, next) {
    return (dispatch) => {
        bounceAlert.addBounceAlert(data).then(response => {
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

export function deleteAlert(data, next) {
    return (dispatch) => {
        bounceAlert.deleteBounceAlert(data).then(response => {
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



