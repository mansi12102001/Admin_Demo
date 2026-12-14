import {releaseService} from "../service";
import {ERROR} from "./common";

export function getVersionList(data, next) {
    return (dispatch) => {
        releaseService.versionList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        totalRecords: response?.versions?.totalRecords,
                        versions: response.versions.result,
                        statusCode: response.statusCode
                    }
                    dispatch({type: "VERSION_DATA", payload: data})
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

export function addVersionList(data, next) {
    return (dispatch) => {
        releaseService.add(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function editVersionList(data, next) {
    return (dispatch) => {
        releaseService.edit(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function deleteVersionList(data, next) {
    return (dispatch) => {
        releaseService.delete(data).then(response => {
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

export function getReleaseList(data, next) {
    return (dispatch) => {
        releaseService.releaseList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        release: response?.result,
                        statusCode: response.statusCode,
                        searchList: response.result,
                        version: response?.version
                    }
                    dispatch({type: "RELEASE_DATA", payload: data})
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

export function addReleaseFile(data, next) {
    return (dispatch) => {
        releaseService.addReleaseFile(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "AFTER_RELEASE_EDIT", payload: response?.result, key: "add"})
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

export function addReleaseData(data, next) {
    return (dispatch) => {
        releaseService.addReleaseData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400: {
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function deleteRelease(data, next) {
    return (dispatch) => {
        releaseService.deleteRelease(data).then(response => {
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

export function editReleaseData(data, next) {
    return (dispatch) => {
        releaseService.editReleaseData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "AFTER_RELEASE_EDIT", payload: response?.result, key: "edit"})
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

export function moveRelease(data, next) {
    return (dispatch) => {
        releaseService.moveRelease(data).then(response => {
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

export function clearCache(data, next) {
    return (dispatch) => {
        releaseService.clearCache(data).then(response => {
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
