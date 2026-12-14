/**
 * Company Dashboard Page
 */

import React, {useEffect} from 'react';
import * as Icon from 'ubs-icons';
import {useParams} from "react-router-dom"
import {useDispatch, useSelector} from "react-redux";
import {getDashBoardDetail} from "../../../../../../store/action/organization";
import {bytesToSize} from "ubs-framework/v2/common/function";
import UPopup from "ubs-framework/v2/UPopup";
import UIcon from "ubs-framework/v2/UIcon";
import {COLOR} from "../../../../../../common/constant";

const CompanyDashboard = () => {
    let {orgId} = useParams();
    const dispatch = useDispatch()
    const _DD = useSelector((e) => e.auth.dashboard?.organization)
    useEffect(() => {
        dispatch(getDashBoardDetail({orgId}, res => {
        }))
    }, [])
    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters u_content-header">
                    <h2>Company Dashboard</h2>

                    <UPopup
                        params={{className: "u_tooltip"}}
                        desc={<span>Refresh</span>}
                    >
                        <div className="u_refresh-btn u_cp u_rollover" onClick={() => {
                            window?.location?.reload()
                        }}><Icon.Reload size={18} fill={COLOR.u_icon_bg}/></div>
                    </UPopup>
                </div>
                <div className="u_p-20 u_overflow-x-hidden">
                    <div className="u_details u_row">
                        <div className="u_col-3 u_mb-20">
                            <div className="u_details-inner">
                                <div className="u_flex">
                                    <UIcon color="#007AFF" thumb={48}
                                           icon={<Icon.MultiUser size={20} fill={COLOR.u_blue}/>}/>
                                    <div className="u_dashboard-text u_pl-15">
                                        <p className="u_one-line">{_DD?.employees?.total}</p>
                                        <span>Total Employees</span>
                                    </div>
                                </div>
                                <ul className="u_details-text">
                                    <li>Active:<span>{_DD?.employees?.active}</span></li>
                                    <li>Clients:<span>{_DD?.employees?.client || '0'}</span></li>
                                    <li>Inactive:<span>{_DD?.employees?.inactive}</span></li>
                                </ul>
                            </div>
                        </div>
                        <div className="u_col-3 u_mb-20">
                            <div className="u_details-inner">
                                <div className="u_flex">
                                    <UIcon color="#FFA700" thumb={48}
                                           icon={<Icon.FolderOpen size={20} fill={COLOR.u_orange}/>}/>
                                    <div className="u_dashboard-text u_pl-15">
                                        <p>{_DD?.projects?.total}</p>
                                        <span>Total Projects</span>
                                    </div>
                                </div>
                                <ul className="u_details-text">
                                    <li>On Hold: <span>{_DD?.projects?.onHold}</span></li>
                                    <li>Completed: <span>{_DD?.projects?.completed}</span></li>
                                    <li>In Progress: <span>{_DD?.projects?.inProgress}</span></li>
                                    <li>Archive: <span>{_DD?.projects?.archive}</span></li>
                                    <li>Other: <span>{_DD?.projects?.noStatus}</span></li>
                                </ul>
                            </div>
                        </div>
                        <div className="u_col-3 u_mb-20">
                            <div className="u_details-inner">
                                <div className="u_flex">
                                    <UIcon color="#60B158" thumb={48}
                                           icon={<Icon.Info size={20} fill={COLOR.u_green}/>}/>
                                    <div className="u_dashboard-text u_pl-15">
                                        <p>{_DD?.tasks?.total}</p>
                                        <span>Total Tasks</span>
                                    </div>
                                </div>
                                <ul className="u_details-text">
                                    <li>Completed: <span>{_DD?.tasks?.completed}</span></li>
                                    <li>Pending: <span>{_DD?.tasks?.pending}</span></li>
                                </ul>
                            </div>
                        </div>
                        <div className="u_col-3 u_mb-20">
                            <div className="u_details-inner">
                                <div className="u_flex">
                                    <UIcon color="#9A5BFF" thumb={48}
                                           icon={<Icon.CreateChannel size={20} fill="#9A5BFF"/>}/>
                                    <div className="u_dashboard-text u_pl-15">
                                        <p>{_DD?.channels?.total}</p>
                                        <span>Total Channels</span>
                                    </div>
                                </div>
                                <ul className="u_details-text">
                                    <li>Private: <span>{_DD?.channels?.private}</span></li>
                                    <li>Public: <span>{_DD?.channels?.public}</span></li>
                                </ul>
                            </div>
                        </div>
                        <div className="u_col-3 u_mb-20">
                            <div className="u_details-inner">
                                <div className="u_flex">
                                    <UIcon color="#FF6961" thumb={48}
                                           icon={<Icon.Storage size={20} fill={COLOR.u_red}/>}/>
                                    <div className="u_dashboard-text u_pl-15">
                                        <p>{bytesToSize(_DD?.storage?.total)}</p>
                                        <span>Total Storage</span>
                                    </div>
                                </div>
                                <ul className="u_details-text">
                                    <li>HRMS: <span>{bytesToSize(_DD?.storage?.hrms)}</span></li>
                                    <li>PMS: <span>{bytesToSize(_DD?.storage?.pms)}</span></li>
                                    <li>CHAT: <span>{bytesToSize(_DD?.storage?.chat)}</span></li>
                                    <li>Other : <span>{bytesToSize(_DD?.storage?.unknown)}</span></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
};

export default CompanyDashboard;
