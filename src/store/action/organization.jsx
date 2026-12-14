import {bankService, organizationService, settingsService} from "../service";
import {ERROR} from "./common";
import {notificationToast} from "ubs-framework/v2/common/function";

export function getOrganizationList(data, next) {
    return (dispatch) => {
        organizationService.getOrganizationList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    let total = 0;
                    for (let i = 0; i < response?.organizations?.result.length; i++) {
                        total = total + response?.organizations?.result[i].activeUsers;
                    }
                    const data = {
                        orgLists: response?.organizations?.result,
                        totalRecords: response?.organizations?.totalRecords,
                        statusCode: response?.statusCode,
                        totalActiveEmp: total,
                        stages: response?.organizations?.stages?.map(data => ({
                            ...data,
                            value: data._id,
                            label: data.title
                        }))
                    }
                    dispatch({type: "MASTERDATA", payload: data})
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getAllOrganizationData() {
    return (dispatch) => {
    organizationService.getOrganizationList({filter : {manager: true, sales: true},sort: {createdAt: 1}}).then(res=>{
        let newData = res?.organizations?.result.reduce((acc,cur)=>{
            if (cur.managerFirstName && cur.salesPersonFirstName) {
                return {
                    manager:[...acc.manager,{label: cur.managerFirstName ? cur.managerFirstName + cur.managerLastName : '', value: cur.managerFirstName}],
                    sales:[...acc.sales,{label: cur.salesPersonFirstName ? cur.salesPersonFirstName + cur.salesPersonLastName : '', value: cur.managerFirstName}],
                }
            } else if (cur.managerFirstName) {
                return {
                    manager:[...acc.manager,{label: cur.managerFirstName ? cur.managerFirstName + cur.managerLastName : '', value: cur.managerFirstName}],
                    sales:[...acc.sales]
                }
            }else if (cur.salesPersonFirstName) {
                return {
                    manager:[...acc.manager],
                    sales:[...acc.sales,{label: cur.salesPersonFirstName ? cur.salesPersonFirstName + cur.salesPersonLastName : '', value: cur.salesPersonFirstName}]
                }
            } else {
                return {
                    manager:[...acc.manager],
                    sales:[...acc.sales]
                }
            }
        },{manager:[],sales:[]})
        dispatch({type: "ALLMASTERDATA", payload: newData})
    }).catch((e) => dispatch(ERROR(e)));
}
}


export function getOrganizationDetail(data, next) {
    return (dispatch) => {
        organizationService.getOrganizationDetail(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    if (next) next(response)
                    dispatch({type: "COMPANY_DETAIL", payload: response?.result})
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

export function assignPartner(data, next) {
    return (dispatch) => {
        organizationService.assignPartner(data).then(response => {
            if (next) next(response)
            if (response?.statusCode === 400) dispatch(ERROR(response?.error))
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getDashBoardDetail(data, next) {
    return (dispatch) => {
        organizationService.getDashBoardDetail(data).then(response => {
            switch (response?.statusCode) {
                case 200: {
                    const data = {
                        statusCode: response?.statusCode,
                        organization: response?.organization
                    }
                    if (next) next(response)
                    dispatch({type: "DASHBOARD_DETAIL", payload: data})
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

export function getSettings(data, next) {
    return (dispatch) => {
        organizationService.getSettings(data).then(response => {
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
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function getCurrency(data, next) {
    return (dispatch) => {
        organizationService.getCurrency(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function autoBillingInvoice(data, next) {
    return (dispatch) => {
        organizationService.autoBillingInvoice(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function proformaInvoiceList(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceList(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function proformaInvoiceView(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceView(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function proformaInvoiceEdit(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceEdit(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function proformaInvoiceDelete(item, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceDelete(item).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        })
    }
}

export function proformaInvoiceSendMail(item, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceSendMail(item).then(response => {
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

export function proformaInvoiceDownload(invoiceId, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceDownload({invoiceId}).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}

export function proformaInvoiceApprove(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceApprove(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.message))
                    if (next) next(response)
                    break;
                default:
                    break;
            }
        })
    }
}
export function recordAdvancePayment(data, next) {
    return (dispatch) => {
        organizationService.recordAdvancePayment(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function getAdvancePaymentList(data, next) {
    return (dispatch) => {
        organizationService.advancePaymentList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function proformaInvoiceLogsList(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceLogsList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function proformaInvoiceLogView(data, next) {
    return (dispatch) => {
        organizationService.proformaInvoiceLogView(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}

export function taxInvoiceList(data, next) {
    return (dispatch) => {
        organizationService.taxInvoiceList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function taxInvoiceView(data, next) {
    return (dispatch) => {
        organizationService.taxInvoiceView(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function taxInvoiceEdit(data, next) {
    return (dispatch) => {
        organizationService.taxInvoiceEdit(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function paymentReceiptList(data, next) {
    return (dispatch) => {
        organizationService.paymentReceiptList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}
export function paymentReceiptView(data, next) {
    return (dispatch) => {
        organizationService.paymentReceiptView(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
                default:
                    break;
            }
        })
    }
}

export function changeEmpDate(data, next) {
    return (dispatch) => {
        organizationService.empDateSettings(data).then(response => {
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
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function createOrganization(data, next) {
    return (dispatch) => {
        organizationService.createOrg(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                default:
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function deleteOrganization(data, next) {
    return (dispatch) => {
        organizationService.deleteOrganization(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "DELETE_ORG", payload: response})
                    break;
            }

        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function disableOrganization(data, next) {
    return (dispatch) => {
        organizationService.disableOrganization(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response);
                    break
            }

        }).catch((e) => {
            dispatch(ERROR(e))
        });
    }
}

export function exportModule(exportEndPoint, data, next) {
    return (dispatch) => {
        dispatch({type: 'ITEM_IS_LOADING', payload: true});
        organizationService.exportModule(exportEndPoint, data).then(response => {
            if (response?.url) window.open(response?.url, '_blank')
            next()
            dispatch({type: 'ITEM_IS_LOADING', payload: false});
        }).catch((e) => dispatch(ERROR(e)));
    };
}

export function importModule(data, next) {
    return (dispatch) => {
        organizationService.importModule(data).then(response => {
            if (response?.data) next(response)
        }).catch((e) => dispatch(ERROR(e)));
    };
}
export function updateStage(data, next) {
    return (dispatch) => {
        organizationService.updateStage(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: 'UPDATE_STAGE', payload: data})
                    break;
                case 400:
                    if (next) next(response);
                    break
            }

        }).catch((e) => {
            dispatch(ERROR(e))
        });
    }
}

export function updatePaid(data, next) {
    return (dispatch) => {
        organizationService.updatePaid(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: 'UPDATE_PAID_STATUS', payload: data})
                    break;
                case 400:
                    if (next) next(response);
                    break
            }

        }).catch((e) => {
            dispatch(ERROR(e))
        });
    }
}

export function updateG2Review(data, next) {
    return (dispatch) => {
        organizationService.updateG2Review(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: 'UPDATE_G2_REVIEW_STATUS', payload: data})
                    break;
                case 400:
                    if (next) next(response);
                    break
            }

        }).catch((e) => {
            dispatch(ERROR(e))
        });
    }
}

export function updateSupportModule(data, next) {
    return (dispatch) => {
        organizationService.updateSupportModule(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: 'UPDATE_SUPPORT_MODULE_STATUS', payload: data})
                    break;
                case 400:
                    if (next) next(response);
                    break
            }

        }).catch((e) => {
            dispatch(ERROR(e))
        });
    }
}

export function updateNextCallDate(data, next) {
    return (dispatch) => {
        organizationService.updateNextCallDate(data).then(response => {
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

export function getBiometricsDevice(data, next) {
    return (dispatch) => {
        organizationService.biometricsDevice(data).then(response => {
            if (response?.error) {
                dispatch(ERROR(response?.error))
            } else {
                if (next) next(response)
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getBiometricsDeviceQueue(data, next) {
    return (dispatch) => {
        organizationService.biometricsDeviceQueue(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function createBiometricsDeviceQueue(data, next) {
    return (dispatch) => {
        organizationService.createBiometricsDeviceQueue(data).then(response => {
            if (next) next(response)
            if (response?.error) {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}


export function getAPIKeys(data, next) {
    return (dispatch) => {
        organizationService.getAPIKeys(data).then(response => {
            if (response?.statusCode === 200) {
                if (next) next(response?.result)
            } else {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function createAPIKey(data, next) {
    return (dispatch) => {
        organizationService.createAPIKey(data).then(response => {
            if (next) next(response)
            if (response?.error) {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function getProductUser(data, next) {
    return (dispatch) => {
        organizationService.getProductUser(data).then(response => {
            if (next) next(response)
            if (response?.error) {
                dispatch(ERROR(response?.error))
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}

export function changeOrgPassword(data, next) {
    return (dispatch) => {
        organizationService.changeOrgPassword(data).then(response => {
            switch (response.statusCode) {
                case 200:
                    if (next) next(response);
                    break;
                case 400:
                    if (next) next(response)
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
export function addContactLists(data, next) {
    return (dispatch) => {
        organizationService?.addContactList(data).then(response => {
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


export function updateCompanyDetails(data, next) {
    return (dispatch) => {
        organizationService?.updateCompanyDetails(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    dispatch({type: "COMPANY_DETAIL", payload: response?.organization})
                    break;
                case 400:
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    if (next) next(response)
                    break;
                default:
                    if (next) next(response)
                    break;
            }
        }).catch((e) => {
            dispatch(ERROR(e))
            if (next) next({statusCode: 500})
        });
    }
}

export function searchAdminUser(data, next) {
    return (dispatch) => {
        organizationService?.searchAdminUser(data).then(response => {
            switch (response?.code) {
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

export function getSearchedOrganization(data, next) {
    return (dispatch) => {
        organizationService.getSearchedOrganization(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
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

export function companyModuleData(data, next) {
    return (dispatch) => {
        organizationService?.companyModuleData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                default:
                    if (next) next(response || {});
                    notificationToast("error", "Error", response?.error || response?.message || "Could not download the company list");
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => {
            if (next) next({});
            dispatch(ERROR(e));
        });
    };
}

export function billingModuleData(data, next) {
    return (dispatch) => {
        organizationService?.billingModuleData(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response);
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    };
}
export function faceAppUpdate(data, next) {
    return (dispatch) => {
        organizationService?.faceAppUpdate(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response);
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    };
}

export function faceAppGet(data, next) {
    return (dispatch) => {
        organizationService?.faceAppGet(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    if (next) next(response)
                    break;
                case 400:
                    if (next) next(response);
                    notificationToast("error", "Error", response?.error || response?.message);
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    };
}

