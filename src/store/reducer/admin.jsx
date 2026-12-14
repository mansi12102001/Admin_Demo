const initialState = {
    files: {},
}

export default function admin(state = initialState, action) {
    switch (action.type) {
        case 'ITEM_HAS_ERRORED':
            return action.hasErrored;
        case 'SET_FILES': {
            return {...state, files: action.payload};
        }
        default:
            return state;
    }
}
