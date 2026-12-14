const initialState = {}

export default function superAdmin(state = initialState, action) {
    switch (action.type) {
        case 'ITEM_HAS_ERRORED':
            return action.hasErrored;
        default:
            return state;
    }
}
