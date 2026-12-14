import React, {useEffect, useMemo, useState} from "react";
import SubHeader from "../../../common/components/sub-header";
import Select, {components} from "react-select";
import * as Icon from "ubs-icons";
import {ASSIGN_CONSTANT, COLOR} from "../../../common/constant";
import {Table} from 'ubs-framework/v2/common/UTable'
import {proformaInvoiceList} from "../../../store/action/organization";
import {useDispatch, useSelector} from "react-redux";
import {deleteIPBlocking, getAdminUserList, getAssignList, getIPBlockingList} from "../../../store/action/setting";
import {useHistory} from "react-router-dom";
import UPopup from "ubs-framework/v2/UPopup";
import useUAlert from "ubs-framework/v2/UAlert";
import {settingsService} from "../../../store/service";
import UAssign from "../../../common/components/UAssign";
import {notificationToast} from "ubs-framework/v2/common/function";
import UAssignUser from "../../../common/components/UAssignUser";
import SettingsHistory from "../../customer/company/company-details/components/company-settings/history";
import IPBlockingListHistory from "./components/ipblocking-list-history";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const IPBlocking=()=>{
    const dispatch = useDispatch();
    const alert = useUAlert();

    const [loader,setLoader] = useState(false);
    const _API = useSelector(e => e.auth?.ipBlockingData);
    const _S_IPR = useUAC("settings", "ipRestrictions");
    const history = useHistory();

    const [list, setList] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [openAssign, setOpenAssign] = useState(null);
    const [assignData, setAssignData] = useState({ user: [], assignEmployee: [] });
    const [assignLoading, setAssignLoading] = useState(false);
    const [activeIP, setActiveIP] = useState(null);
    const [viewHistory, setViewHistory] = useState({
        open: false,
        ipId: null,
    });

    const getIPBlockings = () => {
        setLoader(true);
        const params = {
            limit: _API?.limit ?? 20,
            currentPage: _API?.currentPage ?? 1,
        };
        dispatch(getIPBlockingList(params, (res) => {
            if (res?.statusCode === 200) {
                setLoader(false);
                setList(res?.result);
                setTotalRecords(res?.totalRecords);
            }
        }));
    };

    useEffect(() => {
        getIPBlockings();
    }, [_API]);

    const handle = {
        add: () => {
            // if (P_IPR?.create)
                history.push(`/config/ip-restriction/add`);
        },
        edit: (id) => {
            history.push(`/config/ip-restriction/edit/${id}`);
        },
        activityLog: (id) => {
            setViewHistory({
                open: true,
               ipId: id,
            });
        },
        closeHistory: () => {
            setViewHistory({
                open: false,
                ipId: null,
            });
        },

    }

    const assign = {
        open: (data) => {
            setOpenAssign({ _id: data?._id, name: data?.name });
            setActiveIP(data);
            setAssignLoading(true);

            dispatch(getAssignList(data?._id, (res) => {

                const leftUsers = res?.left || [];
                const rightUsers = res?.right || [];

                setAssignData({
                    users: [...leftUsers, ...rightUsers].map(u => ({
                        ...u,
                        name: `${u.firstName} ${u.lastName}`
                    })),
                    assignedUser: rightUsers?.map(u => u._id) ?? []
                });

                setAssignLoading(false);
            }));
        },

        close: () => {
            setAssignData({ user: [], assignEmployee: [] });
            setOpenAssign(null);
            setActiveIP(null);
        }
    };

    const deletePopup = (id) => {
            alert.show({
                title: `Delete IP Network`,
                description: `Are you sure want to delete IP Network?`,
                icon: <Icon.Delete fill={COLOR.u_red} size={30}/>,
                onSubmit: () => {
                    dispatch(
                        deleteIPBlocking({ _id: id }, (res) => {
                            if (res?.statusCode === 200) {
                                getIPBlockings();
                                notificationToast('success', 'Deleted', "IP Network Deleted Successfully",);
                            }
                        })
                    );
                }
            })
    }

    const header = useMemo(() => {
        return [
            {
                title: 'Network Name',
                param: 'name'
            },
            {
                title: 'IP Address',
                param: 'ipRanges',
               render: (data) => data?.ipRanges && `${data?.ipRanges[0]?.from} ${data?.ipRanges[0]?.to ? ` - ${data?.ipRanges[0]?.to}` : ''}`
            },
            {
                title: 'Assign Users',
                param: 'activeCount',
                render: data => data?.activeCount || data?.inActiveCount > 0 && true ?
                    <span className="u_hover_blue u_cp" onClick={() => _S_IPR?.create && assign.open(data)}>{`${data.activeCount} Assign / ${data?.inActiveCount} Un-assigned`}</span>
                    :
                    <div className="u_add-time-btn u_flex u_flex-align u_cp" onClick={() =>_S_IPR?.create && assign.open(data)}>
                            <Icon.Plus fill={COLOR.u_blue} size={14}/>
                            <span className="u_ml-10 u_color-blue u_font-medium">Assign Users</span>
                    </div>
            },
            {
                title:'Actions',
                param: 'action',
                render: data => {
                    return  <div>
                        <div className="u_table-resource-action">
                            {/* <Icon.NoTask size={20} fill={COLOR.u_icon_bg} /> */}
                            <div className="u_cp u_table-resource-menu">
                            <span className="u_more-menu-icon">
                                <Icon.HorizontalMenu size={20} fill={COLOR.u_icon_bg} />
                            </span>
                            </div>

                            <div className="u_flex u_item-center u_content-center">
                                <div className="u_table-resource-buttons">
                                    <UPopup
                                        params={{className: "u_tooltip"}}
                                        desc={<span>History</span>}
                                    >
                                     <span
                                         onClick={() => handle.activityLog(data?._id)}
                                         className="u_icon-rollover u_cp u_ml-5"><Icon.History
                                         size={16}
                                         fill={COLOR.u_blue}/></span>
                                    </UPopup>
                                </div>
                                {_S_IPR?.update && <div className="u_table-resource-buttons">
                                    <UPopup
                                        params={{className: "u_tooltip"}}
                                        desc={<span>Edit IP Restrictions</span>}
                                    >
                                     <span
                                         onClick={() => handle.edit(data?._id)}
                                         className="u_icon-rollover u_cp u_ml-5"><Icon.Edit
                                         size={16}
                                         fill={COLOR.u_blue}/></span>
                                    </UPopup>
                                </div>}
                                {data?.activeCount === 0 && _S_IPR?.delete &&<div className="u_table-resource-buttons">
                                    <UPopup
                                        params={{className: "u_tooltip"}}
                                        desc={<span>Delete IP Restrictions</span>}
                                    >
                            <span
                                onClick={() => deletePopup(data?._id)}
                                className="u_icon-rollover u_cp u_ml-5"><Icon.Delete
                                size={16}
                                fill={COLOR.u_blue}/></span>
                                    </UPopup>
                                </div>}
                            </div>

                        </div>
                    </div>
                }
            },
        ]
    }, [])
   return(
       <React.Fragment>
           <div className="u_layout-storage">
               <div className="u_header-filters">
                   <SubHeader text={`IP Restrictions`}/>
                   <div className="u_header-filters-list u_filters-search">
                       {_S_IPR?.create && <div className="u_form-group u_flex u_align-center u_content-end">
                               <span className="u_add-btn u_filters-icon u_flex u_cp u_ml-10"
                                     onClick={() => handle.add()}>
                                <Icon.Plus className="u_m-auto" size={16} fill={COLOR.u_white}/></span>
                       </div>}


                   </div>
               </div>
               {/* Content */}
               <Table
                   header={header}
                   data={list}
                     dataLoading={loader}
                   skeletonColumn={4}
                   className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
               />
               {openAssign && (
                   <UAssignUser
                       header="IP Restriction"
                       name={openAssign?.name}
                       _id={openAssign?._id}
                       module={ASSIGN_CONSTANT?.IP_RESTRICTION}
                       users={assignData?.users}
                       assignedUser={assignData?.assignedUser}
                       loading={assignLoading}
                       save={(data) =>
                           settingsService.userIPBlockingAssign(data).then(res => {
                               if (res?.statusCode === 200) {
                                   const message =
                                       data?.removeAssign?.length > 0
                                           ? 'Users remove assigned successfully'
                                           : 'Users assigned successfully'
                                   notificationToast(
                                       'success',
                                       'Updated',
                                            message,
                                   );
                                   assign.close();
                                   getIPBlockings();
                               }
                           })
                       }
                       close={assign.close}
                   />

               )}
               {
                   viewHistory.open && <IPBlockingListHistory open={viewHistory?.open} onClose={handle?.closeHistory} ipId={viewHistory?.ipId} ipBlocking={true}/>
               }
           </div>
       </React.Fragment>
   );
}
export default  IPBlocking;