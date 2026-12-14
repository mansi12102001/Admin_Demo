import React, { useEffect, useRef, useState } from 'react';
import { useForceUpdate } from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import { useSelector, useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import UInput from "ubs-framework/v2/UInput";
import AsyncEmployeeSelect from "../../../../../../../common/components/async-employee-select";
import { addContactLists } from "../../../../../../../store/action/organization";
import { notificationToast, errorFocus } from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const AccountSalesManager = () => {
    let { orgId } = useParams();
    const dispatch = useDispatch();
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: { forceUpdate }
    }));
    const _C_CSG = useUAC("companyOverview", "companySettinggeneral")
    const _CD = useSelector((e) => e.auth.companyDetail)

    const [isChange, setIsChange] = useState(false);
    const [allValues, setAllValues] = useState({
        accountManager: null,
        salesManager: null,
    });

    const handle = {
        select: (e, name) => {
            setAllValues({ ...allValues, [name]: e });
            setIsChange(true)
        },
        save: () => {
            if (validator?.current?.allValid()) {
                const data = {
                    orgId,
                    accountManager: allValues?.accountManager?.value,
                    salesManager: allValues?.salesManager?.value,
                }
                dispatch(addContactLists(data, res => {
                    if (res.statusCode === 200) {
                        notificationToast("success", "Update", "Updated Successfully!");
                        setIsChange(false)
                    }
                }))
            } else {
                errorFocus()
                validator?.current?.showMessages();
            }
        },
        discard: () => {
            if (validator?.current) validator.current.fields = {};
            setAllValues({ accountManager: _CD?.accountManager ?? null, salesManager: _CD?.salesManager ?? null })
            setIsChange(false)
            validator?.current?.hideMessages();
        }
    }

    useEffect(() => {
        setAllValues({ accountManager: _CD?.accountManager ?? null, salesManager: _CD?.salesManager ?? null })
    }, [_CD?.accountManager, _CD?.salesManager]);
    return (
        <React.Fragment>
            <div className="u_company-setting u_org-details u_bg-white">
                <div className="u_setting-heading u_bb-light u_p-15 u_flex u_align-center u_content-between">
                    <h2>Account & Sales Manager</h2>
                    {isChange && <div className="u_flex">
                        <button className={`u_setting-btn u_btn__blue`} onClick={handle.save}>Save</button>
                        <button className={`u_setting-btn u_btn__white u_ml-10`} onClick={handle.discard}>Cancel</button>
                    </div>}
                </div>
                <div className={`u_p-15 ${!_C_CSG ?.update ? "u_disable" : ""}`}>
                    <div className="u_row u_m-5">
                        <div className="u_mb-20 u_col-4">
                            <UInput asterisk label='Account Manager' selectValue={allValues?.accountManager}
                                hasError={validator?.current.message('Account Manager', allValues?.accountManager, 'required')}>
                                <AsyncEmployeeSelect onChange={(e) => handle?.select(e, 'accountManager')} value={allValues?.accountManager} />
                            </UInput>
                        </div>
                        <div className="u_mb-20 u_col-4">
                            <UInput asterisk label='Sales Manager' selectValue={allValues?.salesManager}
                                hasError={validator?.current.message('Sales Manager', allValues?.salesManager, 'required')}>
                                <AsyncEmployeeSelect onChange={(e) => handle?.select(e, 'salesManager')} value={allValues?.salesManager} />
                            </UInput>
                        </div>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
};

export default AccountSalesManager;
