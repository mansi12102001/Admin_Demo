import React, {useCallback} from 'react';
import UToggleSwitch from "ubs-framework/v2/UToggleSwitch"
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from 'ubs-icons';
import {useDispatch, useSelector} from "react-redux";
import moment from 'moment';
import {useHistory, useParams, useRouteMatch} from "react-router-dom"
import NoDataFound from "ubs-framework/v2/no-data-found";
import TaskFormSkeleton from "../../../common/components/skeleton/taskFormSkeleton";
import {editVersionList, getVersionList} from "../../../store/action/release";
import {notificationToast, fixed, navigateTo} from "ubs-framework/v2/common/function";
import useUAlert from "ubs-framework/v2/UAlert";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const ReleaseList = (props) => {
    const _VD = useSelector((e) => e.auth.versionData)
    const _VS = useSelector((e) => e.auth.versionData?.statusCode)
    const _N_PR = useUAC("newRelease", "productReleases")
    const {url} = useRouteMatch()
    const history = useHistory()
    const deleteRelease = (data) => {
        props?.delete(data)
    }
    const editRelease = (data) => {
        props?.editRelease(data)
    }
    const showDetail = (id) => {
       navigateTo(`${url}/${id}`)
    }
    return (<React.Fragment>
            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_employee-list-section">
                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover">
                            <table>
                                <thead className="u_table-resource-header">
                                <tr>
                                    <th>Version Name</th>
                                    <th>Date</th>
                                    {_N_PR?.update && <th>Status</th>}
                                    {( _N_PR?.update || _N_PR?.delete ) && <th>Action</th>}
                                </tr>
                                </thead>
                                <tbody>
                                {_VD?.versions?.map((data) => {
                                    return (<Item key={data?._id} _id={data?._id} version={data?.versions}
                                                  status={data?.status}
                                                  date={data?.date}
                                                  onDelete={() => deleteRelease(data)}
                                                  onEdit={() => editRelease(data)}
                                                  onShow={() => showDetail(data._id)}/>)
                                })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {_VD?.versions?.length === 0 && <NoDataFound/>}
                    {_VS !== 200 && <TaskFormSkeleton/>}
                </UCustomScrollBar>
            </div>
        </React.Fragment>
    );
};

const Item = React.memo((props) => {
    const alert = useUAlert();
    const dispatch = useDispatch()
    const {module} = useParams()
    const _N_PR = useUAC("newRelease", "productReleases")
    const _VF = useSelector((e) => e.auth.versionFilter)
    const sendParams = () => {
        const params = {
            "appName": module?.toUpperCase(),
            "limit": _VF.limit,
            "currentPage": _VF.currentPage,
            status: _VF.status,
        }
        if (_VF?.search) {
            params["search"] = _VF?.search
            params["action"] = 'version'
        }
        dispatch(getVersionList(params, res => {
        }))
    }

    const handleToggle = useCallback(() => {
        alert.show({
            title: `Are you sure?`,
            description: `<h6>Are you sure you want to  ${props?.status === 2 ? 'unpublish' : 'publish'} this release?</h6>`,
            icon: <span className={`u_m-auto ${props.status === 2 ? ' u_red-bgicon' : 'u_green-bgicon'}`}>
                <Icon.ReleaseNote fill={props.status === 2 ? "#FF6961" : "#60B158"} size={34}/>
            </span>,
            onSubmit: () => {
                dispatch(editVersionList({id: props?._id, status: props?.status === 1 ? 2 : 1}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", 'Success', `Release ${res?.result?.status === 1 ? 'Unpublish' : 'Publish'} successfully.`)
                        sendParams()
                    }
                }))
            }
        })
    }, [props?.status])
    return <tr className="u_cp" onClick={props?.onShow}>
        <td className="u_color-blue">{fixed(props?.version, 2)}</td>
        <td><span>{moment(props?.date).format('DD MMM,YYYY')}</span></td>
        {_N_PR?.update && <td className={` u_table-status`} onClick={e => {
            e.stopPropagation()
        }}>
            <UToggleSwitch id={props?._id}
                           checked={props?.status === 2}
                           onChange={() => props?.status === 1 ? handleToggle() : false}
            />
        </td>}
        {( _N_PR?.update || _N_PR?.delete ) && <td>
            <div className="u_table-resource-action">
                <div className="u_cp u_table-resource-menu">
                    <span className="u_more-menu-icon">
                        <Icon.HorizontalMenu size={20} fill="#4E525F"/>
                    </span>
                </div>
                <div className="u_table-resource-buttons">
                    {_N_PR?.update && <UPopup
                        params={{className: "u_tooltip"}}
                        desc={<span>Edit</span>}>
                        <span className="u_icon-rollover u_cp u_ml-5" onClick={e => {
                            e.stopPropagation();
                            props?.onEdit()
                        }}><Icon.Edit
                            size={16}
                            fill="#007AFF"/></span>
                    </UPopup>}
                    {_N_PR?.delete && <UPopup
                        params={{className: "u_tooltip"}}
                        desc={<span>Delete</span>}>
                        <span className="u_icon-rollover u_cp u_ml-5" onClick={e => {
                            e.stopPropagation();
                            props?.onDelete()
                        }}>
                            <Icon.Delete
                                size={16} fill="#007AFF"/>
                        </span>
                    </UPopup>}
                </div>
            </div>
        </td>}
    </tr>
})
export default ReleaseList;
