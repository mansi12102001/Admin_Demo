import {InquiryService} from "../service";
import {ERROR} from "./common";
import {getLabelValue} from "ubs-framework/v2/common/function";

export function getInquieryDetail(data, next) {
    return (dispatch) => {
        InquiryService.getInquiryList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    const data = {
                        statusCode: response?.statusCode,
                        totalRecords: response?.organizations?.totalRecords,
                        inquiryList: response?.organizations?.result,
                    }
                    dispatch({type: "GETINQUIRYLIST", payload: data})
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

export function editInquiry(data, next) {
    return (dispatch) => {
        InquiryService.editInquiryList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "UPDATE_INQUIRY", payload: response.result})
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

export function deleteInquiryData(data, next) {
    return (dispatch) => {
        InquiryService.deleteInquiryList(data).then(response => {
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

export function addInquiryList(data, next) {
    return (dispatch) => {
        InquiryService.addInquiry(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400 :
                case 429 :
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}

export function getCountryInfo(data, next) {
    return (dispatch) => {
        InquiryService.getCountryList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "COUNTRY_INFO", payload: getLabelValue(response?.results)});
                    break;
                case 400 :
                case 429 :
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
