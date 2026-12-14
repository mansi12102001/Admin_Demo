import React, {useEffect, useMemo, useRef, useState} from 'react';
import SideModal from "../../../common/components/side-modal";
import UInput from "ubs-framework/v2/UInput";
import {useDispatch} from "react-redux";
import {addUacAccessLevel, createAccessLevel, getUacList, updateAccessLevel, viewUacDetail} from "../../../store/action/setting";
import UCheckBox from "ubs-framework/v2/UCheckBox";
import {useForceUpdate} from "ubs-framework/v2/hooks/useForceUpdate";
import Validator from "simple-react-validator";
import {notificationToast} from "ubs-framework/v2/common/function";


const AddAccessLevelList = (props) => {
    const dispatch = useDispatch();

    const [fields, setFields] = useState({});
    const [levelName, setLevelName] = useState({
        name: "",
        defaultName: ""
    });
    const forceUpdate = useForceUpdate();
    const validator = useRef(new Validator({
        element: (message, className) => <div className="u_error_message">{message}</div>,
        autoForceUpdate: {forceUpdate}
    }));
    useEffect(() => {
        props?.id ? dispatch(viewUacDetail({id: props?.id}, res => {
                setFields(res?.result?.settings),
                    setLevelName({name: res?.result?.name})
            })) :
            dispatch(addUacAccessLevel({}, res => {
                setFields(res?.result?.settings)
            }))
    }, [])

    const handleHeader = (e, menu) => {
        let obj = JSON.parse(JSON.stringify(fields))
        obj[menu].view = e?.target?.checked;
        if (!e?.target?.checked) {
            Object.keys(obj[menu].modules).map(key => {
                Object.keys(obj[menu]?.modules[key].action).map(a => {
                    obj[menu].modules[key].action[a].value = false
                })
            })
        } else {
            Object.keys(obj[menu].modules).map(key => {
                Object.keys(obj[menu]?.modules[key].action).map(a => {
                    obj[menu].modules[key].action[a].value = true
                })
            })
        }
        setFields(obj);
    }
    const noAccessAll = (menu, submenu, value) => {
        let obj = JSON.parse(JSON.stringify(fields))
        Object.keys(obj[menu]?.modules[submenu].action).map(a => {
            obj[menu].modules[submenu].action[a].value = value
        });
        let count = 0;
        Object.keys(obj[menu].modules).map(key => {
            Object.keys(obj[menu]?.modules[key].action).map(a => {
                if (obj[menu].modules[key].action[a].value) count++;
            });

            obj[menu].view = count > 0;
        })
        setFields(obj);
    }
    const handleChange = (e, menu, subMenu, type) => {
        let obj = JSON.parse(JSON.stringify(fields))
        if (obj[menu]?.modules[subMenu]?.action[type]) obj[menu].modules[subMenu].action[type].value = !obj[menu].modules[subMenu].action[type].value
        if ((type === 'update' || type === 'delete' || type === 'create' || type === "approve_reject" || type === 'createorg' || type === 'approve' || type === 'reject') && e?.target?.checked && obj[menu]?.modules[subMenu]?.action['read']) obj[menu].modules[subMenu].action['read'].value = true
        if (type === 'read' && !e?.target?.checked) {
            Object.keys(obj[menu].modules[subMenu].action).map(key => {
                if (obj[menu].modules[subMenu].action[key]) obj[menu].modules[subMenu].action[key].value = false
            })
        }
        let length = Object.keys(obj[menu].modules)?.length;
        let temp = 0
        Object.keys(obj[menu].modules)?.map((sub) => {
            if (Object.values(obj[menu].modules[sub].action)?.every(_ => _.value)) temp++; else temp--;
        })
        if (length === temp) obj[menu].view = true; else obj[menu].view = false
        setFields(obj);
    }
    const getAllValuesFinal = (item) => {
        let flag = false;
        Object.keys(item?.modules).map(function (menu, index) {
            let data = item?.modules[menu];
            Object.values(data?.action)?.map(tab => {
                if (!tab?.value) flag = true
            })
        })
        return flag
    }
    const createUpdate = () => {
        if (validator?.current?.allValid()) {
            props?.id ? dispatch(updateAccessLevel({id: props?.id, settings: fields, name: levelName?.name}, res => {
                if (res?.statusCode === 200) {
                    props?.onClose(false)
                    notificationToast("success", "Updated", "Successfully access level updated")
                }
            })) : dispatch(createAccessLevel({name: levelName?.name, settings: fields}, res => {
                if (res?.statusCode === 200) {
                    notificationToast("success", "Created", "Successfully access level created")
                    props?.onClose(false)
                    dispatch(getUacList())
                }
            }))
        } else {
            validator?.current?.showMessages()
        }
    }
    return (
        <React.Fragment>
            <div className="u_access-level">
                <SideModal
                    open={props?.openModal}
                    name={`${props?.id ? "Edit" : "Add"} Access Level`}
                    maxWidth={1000}
                    onClose={() => props?.onClose(false)}
                    footer={
                        <div className="u_row u_pl-20 u_pr-20 u_align-center u_content-end">
                            <div className="u_col-2">
                                <button className={`u_btn u_btn__smallBtn u_btn__white`} onClick={() => {
                                    props?.onClose(false)
                                }}>Cancel
                                </button>
                            </div>
                            <div className="u_col-2">
                                <button onClick={createUpdate}
                                        className={`u_btn u_btn__smallBtn u_btn__blue`}>{`${props?.id ? "Update" : "Create"}`} </button>
                            </div>
                        </div>}>
                    <div className="u_pb-20">
                        <div className="u_px-10 u_py-20">
                            <UInput className="u_col-6" label="Access Level Name" asterisk
                                    hasError={validator?.current?.message("text", levelName?.name, "required")}>
                                <input name="name" placeholder=" "
                                       className="u_login-input" value={levelName?.name} autoFocus={true}
                                       onChange={(e) => {
                                           setLevelName({name: e.target.value})
                                       }}/>
                            </UInput>
                        </div>
                        {
                            Object.keys(fields).map(function (key, index) {
                                let item = fields[key]
                                return (
                                    <div className={`u_ac-view`} key={index}>
                                        <div className="u_ac-view-list">
                                            <div
                                                className="u_ac-view-list-header u_flex u_align-center u_content-between">
                                                <div className="u_flex u_align-center u_cp">
                                                    <h6 className="u_ac-view-list-header-title">{item?.name}</h6>
                                                </div>
                                                <div className='u_ib'>
                                                    <UCheckBox
                                                        id={item?.name}
                                                        label='Select all'
                                                        checked={!getAllValuesFinal(item)}
                                                        onChange={(e) => handleHeader(e, item?.key)}

                                                    />
                                                </div>
                                            </div>
                                            {Object?.keys(item?.modules).map(function (menu, index) {
                                                let data = item?.modules[menu]
                                                return (<div className="u_accordian-panel" key={index}>
                                                    <div className="u_ac-view-list-content u_flex u_align-center">
                                                        <div className="u_ac-view-list-content-name"><h6
                                                            className="u_ib">{data?.name}</h6></div>
                                                        <div className="u_flex u_align-center">
                                                            {
                                                                Object?.keys(data?.action).map(function (action, index) {
                                                                    return (<div key={index}
                                                                                 className="u_ac-view-list-content-checkbox">
                                                                        <UCheckBox
                                                                            id={`${item?.key}${data?.key}${data?.action[action]?.name}`}
                                                                            label={data?.action[action]?.name}
                                                                            checked={data?.action[action]?.value}
                                                                            onChange={e => handleChange(e, item?.key, data?.key, data?.action[action]?.key)}
                                                                        />
                                                                    </div>)

                                                                })
                                                            }
                                                        </div>
                                                        <Item action={data.action}
                                                              onClick={(flag) => noAccessAll(item?.key, data?.key, flag)}/>
                                                    </div>
                                                </div>)
                                            })
                                            }
                                        </div>
                                    </div>
                                )
                            })
                        }
                    </div>
                </SideModal>
            </div>
        </React.Fragment>
    );
};
const Item = React.memo(props => {
    const action = useMemo(() => {
        return Object.keys(props.action).every(action => props.action?.[action]?.value === true);
    }, [props.action])
    return (

        <div className="u_flex u_align-center u_ac-view-list-content-access">
            <span className={`u_cp ${action ? 'u_active' : ''}`} onClick={() => props.onClick(true)}>All</span>
            <span className="u_divider">|</span>
            <span className="u_cp" onClick={() => props.onClick(false)}>None</span>
        </div>
    )
})
export default AddAccessLevelList
