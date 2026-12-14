import {billingWalletService} from "../service";
import {ERROR} from "./common";

export function walletSettingFetch(data, next) {
    return (dispatch) => {
        billingWalletService.settingFetch(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletSettingUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.settingUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletSettingHistory(data, next) {
    return (dispatch) => {
        billingWalletService.settingHistory(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoicePreview(data, next) {
    return (dispatch) => {
        billingWalletService.settingInvoicePreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceTermPreview(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceTermPreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceTermGenerate(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceTermGenerate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceCatchupPreview(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceCatchupPreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceCatchupGenerate(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceCatchupGenerate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceOveragePreview(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceOveragePreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletInvoiceOverageGenerate(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceOverageGenerate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletDryRunInvoicesList(data, next) {
    return (dispatch) => {
        billingWalletService.invoiceDryRunInvoicesList(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletMailTemplateList(data, next) {
    return (dispatch) => {
        billingWalletService.mailTemplateList(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletMailTemplateCreate(data, next) {
    return (dispatch) => {
        billingWalletService.mailTemplateCreate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletMailTemplateUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.mailTemplateUpdate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletMailTemplateDelete(data, next) {
    return (dispatch) => {
        billingWalletService.mailTemplateDelete(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletMailTemplatePreview(data, next) {
    return (dispatch) => {
        billingWalletService.mailTemplatePreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletSettingNotifyClient(data, next) {
    return (dispatch) => {
        billingWalletService.settingNotifyClient(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletGlobalSettingFetch(data, next) {
    return (dispatch) => {
        billingWalletService.globalSettingFetch(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletGlobalSettingUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.globalSettingUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletGlobalSettingActivity(data, next) {
    return (dispatch) => {
        billingWalletService.globalSettingActivity(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) - callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletCompanyBlockFetch(data, next) {
    return (dispatch) => {
        billingWalletService.companyBlockFetch(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    // enforcement screen shows errors INLINE - no global toast (deduction-actions pattern)
                    if (next) next(response);
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) - callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletCompanyBlockUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.companyBlockUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    // enforcement screen shows errors INLINE - no global toast (deduction-actions pattern)
                    if (next) next(response);
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) - callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletBalanceRead(data, next) {
    return (dispatch) => {
        billingWalletService.balanceRead(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletHistoryExport(data, next) {
    return (dispatch) => {
        billingWalletService.historyExport(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletHistoryRead(data, next) {
    return (dispatch) => {
        billingWalletService.historyRead(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletEntryCreate(data, next) {
    return (dispatch) => {
        billingWalletService.entryCreate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletEntryUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.entryUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletEntryDelete(data, next) {
    return (dispatch) => {
        billingWalletService.entryDelete(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentQuote(data, next) {
    return (dispatch) => {
        billingWalletService.paymentQuote(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentGenerate(data, next) {
    return (dispatch) => {
        billingWalletService.paymentGenerate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentGenerateAndSend(data, next) {
    return (dispatch) => {
        billingWalletService.paymentGenerateAndSend(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentResend(data, next) {
    return (dispatch) => {
        billingWalletService.paymentResend(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentSyncStatus(data, next) {
    return (dispatch) => {
        billingWalletService.paymentSyncStatus(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentCancel(data, next) {
    return (dispatch) => {
        billingWalletService.paymentCancel(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

// deduction actions: NO global ERROR toast on 4xx — the run-deduction modal is a money
// screen that shows every error INLINE; a toast would double-report the same message
export function walletDeductionPreview(data, next) {
    return (dispatch) => {
        billingWalletService.deductionPreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletDeductionRun(data, next) {
    return (dispatch) => {
        billingWalletService.deductionRun(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletPaymentList(data, next) {
    return (dispatch) => {
        billingWalletService.paymentList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.message ?? response?.error))
                    if (next) next(response); // callers must always get the response (reset saving/loader state)
                    break;
                default:
                    if (next) next(response);
                    break;
            }
        }).catch((e) => {
            // hard reject (network/thrown) — callers must STILL get a response,
            // else their loading/saving flags stay stuck forever
            dispatch(ERROR(e));
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimList(data, next) {
    return (dispatch) => {
        billingWalletService.tdsList(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimDetail(data, next) {
    return (dispatch) => {
        billingWalletService.tdsDetail(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimComment(data, next) {
    return (dispatch) => {
        billingWalletService.tdsComment(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimApprove(data, next) {
    return (dispatch) => {
        billingWalletService.tdsApprove(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimPaymentUpdate(data, next) {
    return (dispatch) => {
        billingWalletService.tdsPaymentUpdate(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function walletTdsClaimReject(data, next) {
    return (dispatch) => {
        billingWalletService.tdsReject(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function cronQAList(data, next) {
    return (dispatch) => {
        billingWalletService.cronQAList(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function cronQAPreview(data, next) {
    return (dispatch) => {
        billingWalletService.cronQAPreview(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}

export function cronQARun(data, next) {
    return (dispatch) => {
        billingWalletService.cronQARun(data).then(response => {
            if (next) next(response);
        }).catch((e) => {
            if (next) next({ statusCode: 500, message: e?.message ?? "Request failed - please retry" });
        });
    }
}
