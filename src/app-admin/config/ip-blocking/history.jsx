import React, { useEffect, useMemo, useState } from "react";
import * as UTable from "ubs-framework/v2/common/UTable";
 import {PAGINATION, PAYMENT_STATUS_OPTIONS} from "../../../common/constant";
import moment from "moment";
import { getName } from "ubs-framework/v2/common/function";
import SideModal from "../../../common/components/side-modal";
import {useDispatch, useSelector} from "react-redux";
import {getIPAssignHistoryList} from "../../../store/action/setting";
import {FilterSelect} from "ubs-framework/v2/common/UFilters/FilterSelect/filter-select";

const AssignHistory = ({ open, close, ipId }) => {
    const dispatch = useDispatch();
    const [historyResponse, setHistoryResponse] = useState({});
    const [filter, setFilter] = useState({
        limit: PAGINATION.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE,
    });
    const [loading, setLoading] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const ACTION_LABEL = {
        1: "Added",
        2: "Removed",
    };

    const userOptions = useMemo(() => {
        return (historyResponse?.users || []).map(user => ({
            label: `${user?.firstName} ${user?.lastName}`,
            value: user?._id,
        }));
    }, [historyResponse?.users]);


    const getAssignHistory = () => {
        if (!ipId) return;

        setLoading(true);

        const params = {
            _id: ipId,
            limit: filter?.limit ?? 20,
            currentPage: filter?.currentPage ?? 1,
        };
        if(selectedUser?.value) params.user=selectedUser.value;

        dispatch(getIPAssignHistoryList(params, (res) => {
            setLoading(false);

            if (res?.statusCode === 200) {
                const usersMap = (res.users || []).reduce((acc, user) => {
                    acc[user?._id] = user;
                    return acc;
                }, {});

                const normalizedLogs = (res.logs || []).map(log => ({
                    ...log,
                    actionBy: usersMap[log.actionBy] || null,
                    user: usersMap[log.user] || null,
                }));

                setHistoryResponse({
                    ...res,
                    logs: normalizedLogs,
                });
            }
        }));

    };


    useEffect(() => {
        if (open) {
            getAssignHistory();
        }
    }, [open, filter, ipId]);

    /* ================= TABLE ================= */
    const table = {
        pagination: (payload) => {
            setFilter({
                limit: payload?.limit,
                currentPage: payload?.currentPage,
            });
        },
    };

    const header = useMemo(() => {
        return [
            {
                title: "Date",
                render: (data) =>
                    data?.createdAt
                        ? moment(data.createdAt).format("DD/MM/YYYY hh:mm A")
                        : "-",
            },
            {
                title: "Action By",
                param: "actionBy",
                render: (data) =>
                    data?.actionBy ? (
                        <div className="u_font">
                            {getName(data.actionBy)}
                        </div>
                    ) : "-",
            },
            {
                title: "Action",
                param: "action",
                render: (data) => ACTION_LABEL[data?.action] || "-",
            },
            {
                title: "User",
                param: "user",
                render: (data) =>
                    data?.user ? (
                        <div className="u_font">
                            {getName(data.user)}
                        </div>
                    ) : "-",
            },
            {
                title: "IP Address",
                param: "ipAddress",
                render: (data) => data?.ipAddress || "-",
            },
        ];
    }, []);

    return (
        <SideModal
            open={open}
            onClose={close}
            name="Assign History"
            header={<h4 className="u_text-c">Activity Logs</h4>}
            footer={<></>}
            maxWidth={1100}
        >
            <div className="u_activity-log-details">
                <div className="u_activity-log-details-header u_flex u_flex-align u_items-center u_content-between u_px-20 u_py-10">
                    <h4 className="u_color-blue u_font-18">Activity Logs</h4>
                    <div>
                        <FilterSelect
                            type="user"
                            params={{
                                options: userOptions,
                                value: selectedUser,
                                onChange: (option) => {
                                    setSelectedUser(option);
                                    setFilter(prev => ({
                                        ...prev,
                                        currentPage: 1,
                                    }));
                                },
                                isClearable: true,
                                placeholder: "All Users",
                            }}
                        />

                    </div>
                </div>
                <UTable.Table
                    header={header}
                    data={historyResponse?.logs}
                    totalRecords={historyResponse?.totalRecords}
                    onPagination={table.pagination}
                    currentPage={filter.currentPage}
                    limit={filter.limit}
                    dataLoading={loading}
                    skeletonColumn={5}
                    className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky"
                />
            </div>
        </SideModal>
    );
};

export default AssignHistory;
