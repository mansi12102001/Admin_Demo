import React, {useEffect, useMemo, useState} from 'react';
import * as UTable from "ubs-framework/v2/common/UTable";
import moment from "moment/moment";
import SideModal from "../../../../../common/components/side-modal";
import {PAGINATION} from "../../../../../common/constant";
import {useDispatch} from "react-redux";
import {getPlanHistory} from "../../../../../store/action/plan";

const PAYMENT_DURATION_LABEL = {
    1: "Monthly",
    3: "Quarterly",
    6: "Half Yearly",
    12: "Yearly"
};
const PlanActivityLog = (props) => {
    const dispatch = useDispatch();

    const [historyResponse, setHistoryResponse] = useState({});
    const [historyFilter, setHistoryFilter] = useState({
        limit: PAGINATION?.LIMIT,
        currentPage: PAGINATION.CURRENT_PAGE
    });
    const [loading, setLoading] = useState(false);
    const [totalRecords, setTotalRecords] = useState(0);
    const fetchPlanActivityLogs = () => {
        setLoading(true);

        const params = {
            historyIds: props?.productDetail?._id ? [props.productDetail._id] : [],
            dbId: props?.dbId,
            currentPage: historyFilter.currentPage,
            limit: historyFilter.limit,
        };

        if (props?.isViewAll && props?.allPlans && Array.isArray(props?.allPlans)) {
            params.historyIds = props?.allPlans?.map(plan => plan._id).filter(Boolean);
        }

        dispatch(getPlanHistory(params, (res) => {
            setLoading(false);
            if (res?.result) {
                setHistoryResponse(res);
                setTotalRecords(res?.result?.totalRecords);
            }
        }));
    };

    useEffect(() => {
        fetchPlanActivityLogs()
    }, [historyFilter, props?.isViewAll, props?.allPlans, props?.productDetail])

    const table = {
        pagination: (payload) => {
            let params = {limit: payload?.limit, currentPage: payload?.currentPage};
            setHistoryFilter({...params})
        },
    }
    const tableData = useMemo(() => {
        if (!Array.isArray(historyResponse?.result?.history)) return [];

        return historyResponse?.result?.history.map(item => {
            const changeLog = item.changes.map(change => {
                const label = change.subKey
                    ? `${change.field} ${change.subKey}`
                    : change.field;

                return {
                    desc: label
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, str => str.toUpperCase()),
                    old: change.old,
                    new: change.new
                };
            });

            return {
                ...item,
                changeLog,
                actionBy: {
                    firstName: item.actionByName?.split(' ')[0] || '',
                    lastName: item.actionByName?.split(' ').slice(1).join(' ') || ''
                }
            };
        });
    }, [historyResponse]);


    const renderFieldNames = (changeLogs = []) => {
        if (!Array.isArray(changeLogs) || !changeLogs.length) return '-';

        return (
            <div>
                {changeLogs.map((log, index) => {
                    // Get the original change to check for subKey
                    const originalChange = historyResponse?.result?.history
                        ?.flatMap(item => item.changes)
                        ?.find(change => {
                            const label = change.subKey
                                ? `${change.field} ${change.subKey}`
                                : change.field;
                            return label.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()) === log.desc;
                        });

                    // Format field name
                    let fieldName;
                    if (originalChange?.field === 'payment_duration') {
                        fieldName = 'Billing Cycle';
                    } else if (originalChange?.field) {
                        fieldName = originalChange.field
                            .replace(/([A-Z])/g, ' $1')
                            .replace(/^./, str => str.toUpperCase())
                            .trim();
                    } else {
                        fieldName = log.desc;
                    }

                    let subKeyName = null;
                    if (originalChange?.subKey) {
                        if (originalChange.subKey === 'value') {
                            subKeyName = 'Access';
                        } else {
                            subKeyName = originalChange.subKey.charAt(0).toUpperCase() + originalChange.subKey.slice(1);
                        }
                    }

                    return (
                        <div key={index} className={index > 0 ? "u_mt-8" : ""}>
                            <span className="u_small-font u_color-font">
                                <span className="u_text-bold">{fieldName}</span>
                                {subKeyName && (
                                    <>
                                        <span className="u_mx-5" style={{color: '#6c757d'}}> &gt;&gt; </span>
                                        <span style={{color: '#0066cc', fontWeight: '500'}}>{subKeyName}</span>
                                    </>
                                )}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderLogValue = (changeLogs = [], type = 'old') => {
        if (!Array.isArray(changeLogs) || !changeLogs.length) return '-';

        return (
            <div>
                {changeLogs.map((log, index) => {
                    const value = log[type];
                    const isNull = value === null || value === undefined || value === '';
                    
                    // Get the original change to check field name
                    const originalChange = historyResponse?.result?.history?.flatMap(item => item.changes)?.find(change => {
                            const label = change.subKey
                                ? `${change.field} ${change.subKey}`
                                : change.field;
                            return label.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()) === log.desc;
                        });

                    // Check if field is 'start' or 'end' for date formatting
                    const isDateField = originalChange?.field === 'start' || originalChange?.field === 'end';
                    const isPaymentDuration = originalChange?.field === 'payment_duration';
                    
                    let displayValue;
                    if (isNull) {
                        displayValue = '-';
                    } else if (isDateField && value) {
                        // Format date for start/end fields
                        displayValue = moment(value).format('DD/MM/YYYY hh:mm A');
                    } else if (isPaymentDuration && value) {
                        displayValue = PAYMENT_DURATION_LABEL[value] || value;
                    } else {
                        displayValue = formatValue(value);
                    }

                    return (
                        <div key={index} className={index > 0 ? "u_mt-8" : ""}>
                            <span className="u_small-font u_color-font">
                                {displayValue}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    const formatValue = (value) => {
        if (typeof value === 'boolean') {
            return value ? 'True' : 'False';
        }

        if (Array.isArray(value)) {
            return value.join(', ');
        }

        if (typeof value === 'object' && value !== null) {
            return Object.entries(value)
                .map(([k, v]) => `${k}: ${v}`)
                .join(', ');
        }

        return value;
    };

    const header = useMemo(() => ([
        {
            title: "Date/Time",
            render: data => (
                <span className="u_small-font u_color-font">
                    {moment(data?.createdAt).format('DD/MM/YYYY hh:mm A')}
                </span>
            )
        },
        {
            title: "Product",
            render: data => {
                const productName = data?.appName 
                    ? `Super ${data.appName.charAt(0).toUpperCase() + data.appName.slice(1)}`
                    : '-';
                return (
                    <span className="u_small-font u_color-font u_text-bold">
                        {productName}
                    </span>
                );
            }
        },
        {
            title: "Field",
            param: 'field',
            render: data => renderFieldNames(data?.changeLog)
        },
        {
            title: "Old Value",
            render: data => renderLogValue(data?.changeLog, 'old')
        },
        {
            title: "New Value",
            render: data => renderLogValue(data?.changeLog, 'new')
        },
        {
            title: "Action By",
            render: ({ actionBy }) => {
                const fullName = [actionBy?.firstName, actionBy?.lastName].filter(Boolean).join(' ');

                return (
                    <span className="u_small-font u_color-font">
                {fullName || '-'}
            </span>
                );
            }
        },
        {
            title: "IP Address",
            param: 'ip'
        }
    ]), [historyResponse]);

    return (
        <SideModal
            open={props?.open}
            name={props?.isViewAll ? "All Activity Logs" : "Activity Logs"}
            onClose={() => props?.onClose(false)}
            header={<h4 className="u_text-c">{props?.isViewAll ? "All Activity Logs" : "Activity Logs"}</h4>}
            footer={<></>}
            maxWidth={1400}
        >
            <div className="u_activity-log-details">
                <UTable.Table
                    header={header}
                    data={tableData}
                    limit={historyFilter?.limit}
                    currentPage={historyFilter?.currentPage}
                    totalRecords={totalRecords}
                    onPagination={table.pagination}
                    dataLoading={loading}
                    skeletonColumn={7}
                    className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky"
                />
            </div>
        </SideModal>
    );
};

export default PlanActivityLog;
