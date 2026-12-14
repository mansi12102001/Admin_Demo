import {userService} from "../service";
import {ERROR} from "./common";

export function getUserList(data, next) {
    return (dispatch) => {
        userService.getAllUserList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.organizations?.totalRecords,
                        userList: response?.organizations?.result
                    }
                    dispatch({type: "GET_ALL_USERLIST", payload: data})
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getOrganizationUserList(data, next) {
    return (dispatch) => {
        userService.getUserList(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.organizations?.totalRecords,
                        orgUsers: response?.organizations?.result,
                        company: response?.organizations?.company
                    }
                    dispatch({type: "GET_USERLIST", payload: data})
                    if (next) next(response)
                    break;
                }
                case 400: {
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}


export function getEmpStorage(data, next) {
    return (dispatch) => {
        userService.getEmpStorage(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    const data = {
                        statusCode: response?.statusCode,
                        storageList: response?.organizations?.result,
                        totalRecords: response?.organizations?.totalRecords,
                        companyStorage: response?.organizations?.companyStorage
                    }
                    dispatch({type: "EMPWISESTORAGE", payload: data})
                    if (next) next(response)
                    break;
                }
                case 400: {
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getEmployeeDetail(data, next) {
    return (dispatch) => {
        userService.getEmployeeDetail(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    if (next) next(response)
                    break;
                }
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

export function getUserEdit(data, next) {
    return (dispatch) => {
        userService.getUserEdit(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    if (next) next(response)
                    break;
                }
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

const preferenceCall = (request, data, next) => () => {
    request(data).then(response => response, () => ({ statusCode: 500 })).then(result => { if (next) next(result); });
};

export function readUserPreference(data, next) {
    return preferenceCall(userService.readPreference, data, next);
}

export function saveUserPreference(data, next) {
    return preferenceCall(userService.savePreference, data, next);
}

export function listSavedFilters(data, next) {
    return preferenceCall(userService.listSavedFilters, data, next);
}

export function createSavedFilter(data, next) {
    return preferenceCall(userService.createSavedFilter, data, next);
}

export function updateSavedFilter(data, next) {
    return preferenceCall(userService.updateSavedFilter, data, next);
}

export function deleteSavedFilter(data, next) {
    return preferenceCall(userService.deleteSavedFilter, data, next);
}
