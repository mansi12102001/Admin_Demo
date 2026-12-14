import {api, setOtaAwsCredentials} from "../service";
import {ERROR} from "./common";

export function loginSuccess(response) {
    return {
        type: 'LOGIN',
        payload: response
    }
}

export function getUserDetail(next) {
    return (dispatch) => {
        api.post("admin/auth/user/me", {})
            .then(res => res.data, err => err.response?.data || {statusCode: 0})
            .then(response => {
                if (response?.statusCode === 200) {
                    const {awsCredentials, ...userInfo} = response.result || {};
                    setOtaAwsCredentials(awsCredentials);
                    dispatch({type: "SET_USER_INFO", payload: userInfo});
                    dispatch({type: "UACROLE", payload: {...(response.result?.uacRole || {}), statusCode: 200}});
                } else if (response?.statusCode === 412) {
                    dispatch(ERROR({
                        message: response?.message || response?.error,
                        statusCode: response.statusCode
                    }));
                } else if (response?.error) {
                    dispatch(ERROR(response.error));
                }
                if (next) next(response);
            })
            .catch(e => dispatch(ERROR(e)));
    };
}

export function forgotSuccess(email) {
    return {
        type: "FORGGOT_PASSWORD",
        payload: email
    }
}

export function resetSuccess(resetDetail) {
    return {
        type: "RESET_PASSWORD",
        payload: resetDetail
    }
}


export function Pagination_Org(paninationData) {
    return {
        type: "PAGINATION_ORG",
        payload: paninationData
    }
}

export function getPaginationOrg(data, next) {
    return (dispatch) => {
        dispatch(Pagination_Org(data))
    }
}

export function PaginationUser(UserData) {
    return {
        type: "PAGINATION_USER",
        payload: UserData
    }
}

export function allPaginationUser(allpaninationUser) {
    return {
        type: "PAGINATION_ALL_USER",
        payload: allpaninationUser
    }
}


export function getPaginationUser(data, next) {
    return (dispatch) => {
        dispatch(PaginationUser(data))
    }
}

export function getallPaginationUser(data, next) {
    return (dispatch) => {
        dispatch(allPaginationUser(data))
    }
}

export function Pagination_Verification(data) {
    return {
        type: "PAGINATION_VERIFICATION",
        payload: data
    }
}

export function getPaginationVerification(data, next) {
    return (dispatch) => {
        dispatch(Pagination_Verification(data))
    }
}

export function getPaginationUsedHistory(data, next) {
    return (dispatch) => {
        dispatch({
            type: "USED_HISTORY_FILTER",
            payload: data
        })
    }
}

export function getPaginationCreditHistory(data, next) {
    return (dispatch) => {
        dispatch({
            type: "CREDIT_HISTORY_FILTER",
            payload: data
        })
    }
}

export function getPaginationCreditReq(data, next) {
    return (dispatch) => {
        dispatch({
            type: "CREDIT_REQ_FILTER",
            payload: data
        })
    }
}

// Admin-side login/forgot/reset removed: the admin panel now consumes the
// account-module session (ubs_token cookie). See middleware/auth.js on the
// backend and src/common/routes/private-routes.jsx on the frontend.


