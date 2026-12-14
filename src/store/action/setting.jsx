import {settingsService} from "../service";
import {ERROR} from "./common";

export function getAdminUserList(data, next) {
    return (dispatch) => {
        settingsService.adminUserList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        totalRecords: response?.organizations?.totalRecords,
                        organizations: response.organizations.result,
                        statusCode: response.statusCode
                    }
                    dispatch({type: "ADMINUSERLIST", payload: data})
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

export function deleteAdminUser(data, next) {
    return (dispatch) => {
        settingsService.deleteUser(data).then(response => {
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

export function updateAdminUser(data, next) {
    return (dispatch) => {
        settingsService.updateUser(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    dispatch({type: "Edit_ADMIN_USER", payload: {data: response.result, key: "edit"}})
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

export function getUacList(data, next) {
    return (dispatch) => {
        settingsService.getUac(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        totalRecords: response?.uacList?.totalRecords,
                        statusCode: response?.statusCode,
                        uacList: response?.uacList?.result
                    }
                    dispatch({type: "UACLIST", payload: data})
                    break;
                default:
                    break;
            }
        })
    }
}

export function addUacAccessLevel(data, next) {
    return (dispatch) => {
        settingsService.uacAccessLevel(data).then(response => {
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

export function deleteUac(data, next) {
    return (dispatch) => {
        settingsService.delUac(data).then(response => {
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

export function viewUacDetail(data, next) {
    return (dispatch) => {
        settingsService.viewUac(data).then(response => {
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

export function updateAccessLevel(data, next) {
    return (dispatch) => {
        settingsService.updateAccess(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "EDIT_UACLIST", payload: {data: response.result, key: "edit"}})
                    break;
                default:
                    break;
            }
        })
    }
}

export function createAccessLevel(data, next) {
    return (dispatch) => {
        settingsService.createUac(data).then(response => {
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

export function getManagerList(data, next) {
    return (dispatch) => {
        settingsService.adminUserList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        totalRecords: response?.organizations?.totalRecords,
                        organizations: response.organizations.result,
                        statusCode: response.statusCode
                    }
                    dispatch({type: "ADMINUSERLIST", payload: data})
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
export function invoiceSettingList(data, next) {
    return (dispatch) => {
        settingsService.invoiceSettingList(data).then(response => {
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
export function globalInvoiceSettingUpdate(data, next) {
    return (dispatch) => {
        settingsService.globalInvoiceSettingUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    // notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function globalInvoiceSettingFetch(data, next) {
    return (dispatch) => {
        settingsService.globalInvoiceSettingFetch(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "GLOBAL_INVOICE_SETTING", payload: response?.result})
                    break;
                case 400:
                    // notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function getIPBlockingList(data, next) {
    return (dispatch) => {
        settingsService.ipBlockingList(data).then(response => {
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

export function createIPBlocking(data, next) {
    return (dispatch) => {
        settingsService.createIPBlocking(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                case 412:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}

export function fetchIPBlockingById(_id, next) {
    return (dispatch) => {
        settingsService.ipBlockingFetch({_id}).then(response => {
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

export function updateIPBlocking(data, next) {
    return (dispatch) => {
        settingsService.updateIPBlocking(data).then(response => {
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

export function deleteIPBlocking(item, next) {
    return (dispatch) => {
        settingsService.deleteIPBlocking(item).then(response => {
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

export function getAssignList(_id, next) {
    return (dispatch) => {
        settingsService.getAssignList({_id}).then(response => {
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
export function userIPBlockingAssign(data, next) {
    return (dispatch) => {
        settingsService.userIPBlockingAssign(data).then(response => {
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
export function getIPAssignHistoryList(data, next) {
    return (dispatch) => {
        settingsService.getIPAssignHistory(data).then(response => {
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
export function readItems(data, next) {
    return (dispatch) => {
        settingsService.readItems(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        totalRecords: response?.organizations?.totalRecords,
                        itemList: response?.result,
                        statusCode: response.statusCode,
                        totalRecord: response?.totalRecords
                    }
                    dispatch({type: "SETTINGITEMLIST", payload: data})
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
export function createItem(data, next) {
    return (dispatch) => {
        settingsService.createItem(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                case 412:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function updateItem(data, next) {
    return (dispatch) => {
        settingsService.updateItem(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                case 412:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function deleteItem(data, next) {
    return (dispatch) => {
        settingsService.deleteItem(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                case 409:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}