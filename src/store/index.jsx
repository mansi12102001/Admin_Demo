import {applyMiddleware, compose, createStore} from 'redux';
import rootReducer from './reducer';
import thunk from 'redux-thunk';
import {createLogger} from 'redux-logger'
import {persistReducer, persistStore} from "redux-persist";
import storage from 'redux-persist/lib/storage'


const logger = createLogger({
    duration: true,
    timestamp: true,
    diff: true,
    collapsed: true
});

const composeEnhancers = typeof window === 'object' && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__({
}) : compose;

const enhancer = composeEnhancers(
    applyMiddleware(thunk)
);
const persistConfig = {
    key: 'root',
    storage,
    whitelist: ['memorize']
}

const persistedReducer = persistReducer(persistConfig, rootReducer)

export default () => {
    let store = createStore(persistedReducer, enhancer)
    let persistor = persistStore(store)
    return {store, persistor}
}

