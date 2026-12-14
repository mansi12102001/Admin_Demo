import {organizationService} from "../service";
import {toFileUrl} from "../../common/file-url";

function ERROR(error) {
    return { type: 'ERROR', payload: error };
}

export function editNote(data, next) {
    return (dispatch) => {
        organizationService.editNote(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    if (next) next(response)
                    break;
                }
                case 400: {
                    if (next) next(response)
                    break;
                }
                default:
                    break;
            }
        })
    }
}

export function addNote(data, next) {
    return (dispatch) => {
        organizationService.addNote(data).then(response => {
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

export function deleteNote(data, next) {
    return (dispatch) => {
        organizationService.deleteNote(data).then(response => {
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

export function getNote(data, next) {
    return (dispatch) => {
        organizationService.getNote(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    const list = (response?.notes?.result || []).map(note => ({
                        ...note,
                        files: (note?.files || []).map(file => ({...file, url: toFileUrl(file?.url)})),
                    }));
                    if (response?.notes) response.notes.result = list;
                    if (next) next(response)
                    dispatch({
                        type: "NOTE_LIST",
                        payload: {
                            list,
                            totalRecords: response.notes.totalRecords || 0
                        }
                    })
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