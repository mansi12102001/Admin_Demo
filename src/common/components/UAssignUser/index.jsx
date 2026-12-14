/**
 * =========================================================================================
 * Component - UAssignUser - Assign Users
 * =========================================================================================
 *
 **/

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import * as Icon from 'ubs-icons';
import UAvatar from "ubs-framework/v2/UAvatar";
import UModal from "ubs-framework/v2/UModal/NewUModal";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UButton from "ubs-framework/v2/UButton";
import { COLOR } from "../../constant";
import LSkeleton from "ubs-framework/v2/skeleton/list-skeleton";
import UFilterSearch from 'ubs-framework/v2/common/UFilters/UFilterSearch/UFilterSearch';
import NoDataFound from "ubs-framework/v2/no-data-found";
import UPopup from "ubs-framework/v2/UPopup";
import AssignHistory from "../../../app-admin/config/ip-blocking/history";

/* ======= User Group List ======= */
const UserGroupList = React.memo((props) => {

    const [open, setOpen] = useState(props?.index === 0);
    const count = useMemo(() => {
        let i = 0;
        props?.list?.forEach(e => {
            if (props?.column === 'right' ? props?.assigned.includes(e?._id) : !props?.assigned.includes(e?._id)) i++;
        });
        return i;
    }, [props?.list, props?.assigned, props?.column]);

    const handleOpen = () => {
        if (props?.groupBy) setOpen(!open);
    }

    useEffect(() => {
        setOpen(props?.groupBy ? props?.index === 0 : true);
    }, [props?.groupBy]);

    return (
        <>
            <div className={`u_assign-list__header ${props?.groupBy ? 'u_assign-list__header-group' : ''} ${count === 0 ? 'u_event-none' : ''}`}>
                <div className={`u_dashboard-title ${props?.groupBy ? 'u_cp' : ''}`} onClick={handleOpen}>
                    <span className="u_one-line">{props?.groupName}</span>
                    <p>({count})</p>
                </div>

                <div className="u_flex u_align-center">
                    <span className="u_assign-list__header-btn" onClick={() => props?.onClick(props?.list)}>
                        {props?.column === 'right' ? "Remove All" : "Add All"}
                    </span>

                    {props?.groupBy &&
                        <i className="u_ml-10" onClick={handleOpen}><Icon.DownArrow fill={COLOR?.u_font} size={14} /></i>}
                </div>
            </div>

            <div className={`u_assign-list__employees ${open ? 'active' : ''}`}>
                {open && props?.list?.map(user => {
                    if (props?.column === 'right' ? props?.assigned.includes(user?._id) : !props?.assigned.includes(user?._id)) {
                        return (
                            <UserList
                                key={user?._id}
                                userId={user?._id}
                                userName={user?.name}
                                profileImage={user?.avatarURL}
                                active={user?.isActive}
                                assigned={props?.assigned.includes(user?._id)}
                                isSuperAdmin={user?.isSuperAdmin}
                                onClick={() => props?.onClick([user])}
                            />
                        );
                    }
                    return null;
                })}
            </div>
        </>
    );
});

UserGroupList.propTypes = {
    index: PropTypes.number,
    groupName: PropTypes.string,
    list: PropTypes.arrayOf(PropTypes.object),
    column: PropTypes.string,
    assigned: PropTypes.arrayOf(PropTypes.string),
    onClick: PropTypes.func,
    groupBy: PropTypes.string
};

UserGroupList.defaultProps = {
    index: 0,
    groupName: '',
    list: [],
    column: 'right',
    assigned: [],
    onClick: () => { }
};

/* ======= Individual User List ======= */
const UserList = React.memo((props) => {
    return (
        <div className={`u_assign-employee ${props?.active ? '' : 'u_assign-employee-inactive'}`}>
            <div className="u_ae__name">
                <UAvatar name={props?.userName} src={props?.profileImage} />
                <div className="u_ae__info">
                    <div className="u_ae__info-name">
                        <p className="u_one-line u_table-one-line">{props?.userName}</p>
                        {props?.isSuperAdmin &&
                            <span className="u_admin-label u_font-medium u_ml-10">Super Admin</span>}
                    </div>
                </div>
            </div>
            <button className={`u_ae__emp-action ${props?.assigned ? 'u_ae__emp-remove' : 'u_ae__emp-add'}`}
                    onClick={() => props?.onClick()}>
                {props?.assigned ?
                    <Icon.Delete fill="#FF6961" size="14" /> :
                    <Icon.Plus fill="#FFFFFF" size="10" />}
            </button>
        </div>
    );
});

UserList.propTypes = {
    userName: PropTypes.string,
    profileImage: PropTypes.string,
    assigned: PropTypes.bool,
    active: PropTypes.bool,
    isSuperAdmin: PropTypes.bool,
    onClick: PropTypes.func
};

UserList.defaultProps = {
    userName: '',
    profileImage: '',
    assigned: false,
    active: true,
    onClick: () => { }
};

/* ======= Main UAssignUser Component ======= */
const UAssignUser = React.memo((props) => {
    const [groupBy, setGroupBy] = useState(null);
    const [filterBy, setFilterBy] = useState('active');
    const [search, setSearch] = useState('');
    const [userList, setUserList] = useState([]);
    const [userTab, setUserTab] = useState('left');
    const [assigned, setAssigned] = useState([...props?.assignedUser]);
    const [dataLoading, setDataLoading] = useState(props?.loading);
    const [viewHistory, setViewHistory] = useState({
        open: false,
        ipId: null,
    });


    const handle = {
         addUser : useCallback((data) => {
            const ids = data?.map(e => e?._id);
            setAssigned(prev => [...prev, ...ids]);
        }, []),
         removeUser : useCallback((data) => {
            const ids = data?.map(e => e?._id);
            setAssigned(prev => prev.filter(e => !ids.includes(e)));
        }, []),
         save : () => {
            const newAssign = assigned?.filter(x => !props?.assignedUser?.includes(x));
            const removeAssign = props?.assignedUser?.filter(x => !assigned?.includes(x));
            props.save({
                newAssign,
                removeAssign,
                _id: props?._id,
                module: props?.module
            });
        },
        activityLog: () => {
            setViewHistory({
                open: true,
                ipId: props?._id,
            });
        },
        closeHistory: () => {
            setViewHistory({
                open: false,
                ipId: null,
            });
        },
    };

    useEffect(() => {
        setAssigned([...props?.assignedUser]);
    }, [props?.assignedUser]);


    useEffect(() => {
        if (!props?.loading) {

            const filtered = props?.users?.filter(u => {
                const name = u?.name?.toLowerCase() || '';
                const param = search?.toLowerCase() || '';

                return param.length ? name.includes(param) : true;
            });

            const grouped = filtered.reduce((acc, u) => {
                const key = groupBy ? u[groupBy] : 'all';
                acc[key] = [...(acc[key] || []), u];
                return acc;
            }, {});

            const result = Object.keys(grouped).map(key => ({
                group: key === 'all' ? null : key,
                list: grouped[key]
            }));

            setUserList(result);
            setDataLoading(false);
        }
    }, [groupBy, search, props?.users, props?.loading]);

    return (
        <UModal
            open={true}
            maxWidth={900}
            className="u_assign_users u_sidebar-modal"
            onClose={() => props?.close()}
            position={'right'}
            header={
                <div  className="u_assign-header u_flex u_flex-align u_content-between">
                    <div className="u_assign-header__title">
                        <h4>Assign Users</h4>
                        <p className="u_mt-5 u_one-line">{props?.header} - {props?.name}</p>
                    </div>
                    <div className="u_assign-header__filters">
                        <UFilterSearch search={search} onSearch={setSearch}/>
                        <UPopup params={{className: "u_tooltip"}} desc={<span>View Activity Log</span>}>
                            <div className="u_icon-rollover u_filters-icon u_small-btn u_b-light  u_ml-10  " onClick={() => handle.activityLog()}>
                                <Icon.History fill={COLOR.u_icon_bg} size={18}/>
                            </div>
                        </UPopup>
                    </div>
                </div>
            }
            footer={
                <div className="u_row u_pl-20 u_pr-20">
                    <div className="u_col-8" />
                    <div className="u_col-2">
                        <UButton variant="white" type="cancel" onClick={() => props.close()} />
                    </div>
                    <div className="u_col-2">
                        <UButton variant="blue" type="save" onClick={handle.save} />
                    </div>
                </div>
            }
        >
            <div className="u_assign-emp-body">
                <div className="u_assign-tab u_route-tabs u_bb-light">
                    <ul className="u_flex u_align-center">
                        <li onClick={() => setUserTab('left')}><span className={`${userTab === 'left' ? 'active' : ''}`}>Unassigned</span></li>
                        <li onClick={() => setUserTab('right')}><span className={`${userTab === 'right' ? 'active' : ''}`}>Assigned</span></li>
                    </ul>
                </div>

                <div className="u_flex u_h-full">
                    <div className={`u_assign-list u_assign-list-left ${groupBy ? 'u_assign-list-group' : ''} ${userTab === 'left' ? 'active' : ''}`}>
                        <UCustomScrollBar>
                            {groupBy && <div className="u_assign-list__header"><h6>Un-Assigned Users</h6></div>}
                            {dataLoading ? <LSkeleton col={1} /> :
                                (userList.length === 0 ? <NoDataFound /> :
                                        userList.map((list, i) =>
                                            <UserGroupList
                                                key={i}
                                                index={i}
                                                column="left"
                                                list={list?.list}
                                                assigned={assigned}
                                                groupName={list?.group || "Un-Assigned Users"}
                                                onClick={handle.addUser}
                                                groupBy={groupBy}
                                            />
                                        )
                                )}
                        </UCustomScrollBar>
                    </div>

                    <div className={`u_assign-list u_assign-list-right ${groupBy ? 'u_assign-list-group' : ''} ${userTab === 'right' ? 'active' : ''}`}>
                        <UCustomScrollBar>
                            {groupBy && <div className="u_assign-list__header"><h6>Assigned Users</h6></div>}
                            {dataLoading ? <LSkeleton col={1} /> :
                                (assigned?.length === 0 ? <NoDataFound /> :
                                        userList.map((list, i) =>
                                            <UserGroupList
                                                key={i}
                                                index={i}
                                                column="right"
                                                list={list?.list}
                                                assigned={assigned}
                                                groupName={list?.group || "Assigned Users"}
                                                onClick={handle.removeUser}
                                                groupBy={groupBy}
                                            />
                                        )
                                )}
                        </UCustomScrollBar>
                    </div>
                </div>
            </div>
            {viewHistory?.open && <AssignHistory  open={viewHistory.open} ipId={viewHistory.ipId} close={handle.closeHistory} />}
        </UModal>
    );
});

UAssignUser.propTypes = {
    users: PropTypes.arrayOf(PropTypes.object),
    assignedUser: PropTypes.arrayOf(PropTypes.string),
    loading: PropTypes.bool,
    close: PropTypes.func,
    save: PropTypes.func,
};

UAssignUser.defaultProps = {
    users: [],
    assignedUser: [],
    loading: false,
    close: () => { },
    save: () => { }
};

export default UAssignUser;
