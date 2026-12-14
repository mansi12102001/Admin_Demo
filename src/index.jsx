import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';
import {Provider} from "react-redux";
import {BrowserRouter} from 'react-router-dom'
import {UAlertProvider} from 'ubs-framework/v2/UAlert';
import storeMaster from "./store"
import {PersistGate} from 'redux-persist/integration/react'
import "react-datepicker/dist/react-datepicker.css";
import 'quill/dist/quill.snow.css';
import 'quill-mention/dist/quill.mention.css';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';

const {store, persistor} = storeMaster();

ReactDOM.render(
    <React.StrictMode>
        <BrowserRouter>
            <Provider store={store}>
                <PersistGate persistor={persistor}>
                    <UAlertProvider>
                        <App/>
                    </UAlertProvider>
                </PersistGate>
            </Provider>
        </BrowserRouter>
    </React.StrictMode>,
    document.getElementById('root')
);
