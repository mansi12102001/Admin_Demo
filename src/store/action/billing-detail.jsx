import {billingWalletService} from "../service";
import {ERROR} from "./common";

const call = (request, data, next) => (dispatch) => {
    request(data).then(response => {
        if (response?.statusCode === 400) dispatch(ERROR(response?.message ?? response?.error));
        return response;
    }, (e) => {
        dispatch(ERROR(e));
        return { statusCode: 500, message: e?.message ?? "Request failed - please retry" };
    }).then(result => { if (next) next(result); });
};

export function billingDetailRead(data, next) {
    return call(billingWalletService.billingDetailRead, data, next);
}

export function billingDetailUpdate(data, next) {
    return call(billingWalletService.billingDetailUpdate, data, next);
}

export function billingDetailHistory(data, next) {
    return call(billingWalletService.billingDetailHistory, data, next);
}

export function billingDetailGstinLookup(data, next) {
    return call(billingWalletService.billingDetailGstinLookup, data, next);
}

export function billingDetailDocumentUpload(data, next) {
    return call(billingWalletService.billingDetailDocumentUpload, data, next);
}

export function billingDetailDocumentDelete(data, next) {
    return call(billingWalletService.billingDetailDocumentDelete, data, next);
}
