import {setToken} from "../service";

const initialState = {
    companyName: "",
    id: null
}
export default function (state = initialState, action) {
    switch (action.type) {
        case 'COMPANYNAME_HEADER':
            return {...state, companyName: action.payload}
        case 'LOGIN': {
            return {...state, id: action.payload.id}
        }
        default:
            return state;
    }
}
