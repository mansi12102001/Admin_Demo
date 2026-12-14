import {masterFieldsSetting} from "../service";
import {ERROR} from "./common";
import {FIELDS} from "../../common/constant";

export const optionsByField = (options = {}) => Object.fromEntries(FIELDS.map(({ label, value }) => [
    label,
    (options?.[value] || []).map(m => ({ value: String(m._id), label: m.name, slug: m.slug, type: m.type })),
]));

export function loadMasterFieldsList(types) {
    return (dispatch) => {
        masterFieldsSetting.readFieldOptions({ types }).then((response) => {
            if (response?.statusCode !== 200) return;
            const masterFieldsList = Object.values(response?.data?.options || {}).flat().map(i => ({ value: i._id, label: i.name, type: i.type }));
            dispatch({ type: 'MASTER_FIELD_DATA', payload: { masterFieldsList } });
        });
    };
}

export function readFieldOptions(types, next) {
    return () => {
        masterFieldsSetting.readFieldOptions({ types }).then((response) => {
            if (typeof next === 'function') next(response);
        });
    };
}

export function readFields(filter, next) {
    return (dispatch) => {
        masterFieldsSetting.readFields({ ...filter }).then((response) => {
            switch (response?.statusCode) {
                case 200: {
                    const result = response?.data?.result ?? [];
                    const masterFieldsList = result.map(i => ({
                        value: i._id,
                        label: i.name,
                        type: i.type,
                    }));
                    dispatch({
                        type: 'MASTER_FIELD_DATA',
                        payload: {
                            masterFieldsList,
                            totalRecords: response?.totalRecords ?? 0,
                            filter,
                        },
                    });
                    if (typeof next === 'function') next(response);
                    break;
                }
                case 400:
                    dispatch(ERROR(response?.error));
                    if (typeof next === 'function') next(response);
                    break;
                default:
                    if (typeof next === 'function') next(response);
                    break;
            }
        });
    };
}

export function createField(data, next) {
    return (dispatch) => {
        masterFieldsSetting.createField(data).then(response => {
            switch (response?.statusCode) {
                case 200:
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

export function updateField(data, next) {
    return (dispatch) => {
        masterFieldsSetting.updateField(data).then(response => {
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

export function deleteField(data, next) {
    return (dispatch) => {
        masterFieldsSetting.deleteField(data).then(response => {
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