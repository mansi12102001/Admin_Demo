import {bankService} from "../service";
import {ERROR} from "./common";
import {notificationToast} from "ubs-framework/v2/common/function";


export function getBankList(data, next) {
    return (dispatch) => {
        bankService?.getBankList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        list: response?.rows,
                        totalRecords: response?.totalRecords,
                        limit: response?.limit ?? data?.limit,
                        currentPage: response?.currentPage
                    }
                    dispatch({type: "BANK_LIST", payload: data})

                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function downloadFormat(data, next) {
    return (dispatch) => {
        bankService?.downloadFormat(data).then(response => {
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

export function removeBankFormat(data, next) {
    return (dispatch) => {
        bankService?.deleteBankFormat(data).then(response => {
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

export function cloneBankFormat(data, next) {
    return (dispatch) => {
        bankService?.cloneBankFormat(data).then(response => {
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

export function getBankFieldList(data, next) {
    return (dispatch) => {
        bankService?.getBankFieldList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    let list = [];
                    response?.rows?.map(e => {
                        list?.push({value: e?._id, label: e?.name, type: e?.type, sub: e?.options, isCompanyBaseField: e?.isCompanyBaseField})
                    })
                    dispatch({type: "BANK_FIELD_LIST", payload: {data: list}})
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

export function fetchBankFormat(data, next) {
    return (dispatch) => {
        bankService?.fetchBankFormat(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error || response?.message))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getBanks(data, next) {
    return (dispatch) => {
        bankService?.getBanks(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    let list = [];
                    response?.rows?.map(e => {
                        list?.push({value: e?._id, label: e?.name, code: e?.code})
                    })
                    dispatch({type: "BANKS", payload: {data: list}})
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

export function addBankFormat(data, next) {
    return (dispatch) => {
        bankService?.addBankFormat(data).then(response => {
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

export function updateBankFormat(data, next) {
    return (dispatch) => {
        bankService?.updateBankFormat(data).then(response => {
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

/**
 * Global bank list */
export function getGlobalBankList(data, next) {
    return (dispatch) => {
        bankService?.getGlobalBankList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    const data = {
                        currentPage: response?.currentPage,
                        totalRecords: response?.totalRecords,
                        bankList: response?.rows
                    }
                    if (next) next(response)
                    dispatch({type: "GLOBAL_BANK_LIST", payload: data})
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getVideoURL(data, next) {
    return (dispatch) => {
        bankService.getVideoURL(data).then(response => {
            if (next) next(response)
            if (response?.error) {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function updateVideoURL(data, next) {
    return (dispatch) => {
        bankService.updateVideoURL(data).then(response => {
            if (next) next(response)
            if (response?.error) {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}


/**
 * Add Global bank
 * */
export function addGlobalBank(data, next) {
    return (dispatch) => {
        bankService?.addGlobalBank(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

/**
 * Update Global bank
 * */
export function updateGlobalBank(data, next) {
    return (dispatch) => {
        bankService?.updateGlobalBank(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

/**
 * Delete Global bank
 * */
export function deleteGlobalBank(data, next) {
    return (dispatch) => {
        bankService?.deleteGlobalBank(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
