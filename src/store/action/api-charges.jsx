import {apiChargesService} from "../service";
import {ERROR} from "./common";

export function apiChargesData(data, next) {
    return (dispatch) => {
        apiChargesService.apiChargesData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: 'API_CHARGES_DATA', payload: {list: response?.list ?? [], totalRecords: response?.totalRecords}})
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


export function createAPICharges(data, next) {
    return (dispatch) => {
        apiChargesService.createAPICharges(data).then(response => {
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

export function updateAPICharges(data, next) {
    return (dispatch) => {
        apiChargesService.updateAPICharges(data).then(response => {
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

export function selectAPIs(data, next) {
    return (dispatch) => {
        apiChargesService.selectAPIs(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response?.error ?? response?.message))
            if (next) next(response)
        }).catch(error => {
            dispatch(ERROR(error?.message))
            if (next) next(null)
        })
    }
}

export function updateSelectAPIs(data, next) {
    return (dispatch) => {
        apiChargesService.updateSelectAPIs(data).then(response => {
            if (response?.statusCode !== 200) dispatch(ERROR(response?.error ?? response?.message))
            if (next) next(response)
        }).catch(error => {
            dispatch(ERROR(error?.message))
            if (next) next(null)
        })
    }
}
