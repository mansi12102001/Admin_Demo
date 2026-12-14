import {dashboardService} from "../service";
import {ERROR} from "./common";

export function analyticsCompanyList(data, next) {
    return (dispatch) => {
        dashboardService.analyticsCompanyList(data).then(response => {
            switch (response?.statusCode) {
                case 200:
                    const data = {
                        totalRecords: response?.result?.totalRecords,
                        statusCode: response?.statusCode,
                        dashboardData: response?.result?.rows
                    }
                    dispatch({type: "COMPANY_DASHBOARD_DATA", payload: data})
                    if (next) next(response)
                    break;
                case 400:
                    dispatch(ERROR(response?.error))
                    break;
            }
        }).catch((e) => dispatch(ERROR(e)));
    }
}
