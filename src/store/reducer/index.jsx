import {combineReducers} from "redux";
import auth from "./auth";
import admin from "./admin";
import superAdmin from "./super-admin";
import memorize from "./memorize";

export default combineReducers({admin, superAdmin, auth, memorize});

