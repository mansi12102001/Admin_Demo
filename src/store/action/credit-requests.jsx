import {creditRequests} from "../service";
import {ERROR} from "./common";

export function getList(data, next) {
    return (dispatch) => {
        creditRequests.getList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function updateCreditStatus(data, next) {
    return (dispatch) => {
        creditRequests.updateCreditStatus(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function createCreditReq(data, next) {
    return (dispatch) => {
        creditRequests.createCreditReq(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                }
                default:
                    break;
            }
        })
    }
}