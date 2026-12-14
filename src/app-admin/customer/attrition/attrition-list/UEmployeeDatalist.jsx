import React, { useEffect, useMemo, useState } from 'react';
import {constant, MONTHS, PAGINATION} from "../../../../common/constant";
import {getName, getThumbor} from "ubs-framework/v2/common/function";
import * as UTable from "ubs-framework/v2/common/UTable";
import UModal from 'ubs-framework/v2/UModal/NewUModal';
import { dateFormatter } from "ubs-framework/v2/common/function";
import { useSelector, useDispatch } from "react-redux";
import {getAttritionEmployeeList} from "../../../../store/action/plan";
import {useParams} from "react-router-dom";
import UAvatar from "ubs-framework/v2/UAvatar";



const EmployeeDetail = (props) => {
    const _AF = useSelector(e => e.auth.attritionFilter)
    const dispatch = useDispatch();
    let {orgId} = useParams();

    const [dataLoading, setDataLoading] = useState(true);
    const [activityLogs, setActivityLogs] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [allValues, setAllValues] = useState(() => {
        const selectedYear = Number(props?.filterYear);
        const selectedMonth = props?.data?.value;
        let from, to;
        if (selectedMonth) {
            const startDate = new Date(selectedYear, selectedMonth - 1, 1);
            from = new Date(startDate);
            to = new Date(startDate);

            const filterStartDate = _AF?.startDate;
            const filterEndDate = _AF?.endDate;

            if (filterStartDate && filterEndDate) {
                from = new Date(filterStartDate);
                const endOfMonth = new Date(selectedYear, selectedMonth, 0);
                to = new Date(Math.min(filterEndDate.valueOf(), endOfMonth.valueOf()));
            } else {
                from = new Date(selectedYear, selectedMonth - 1, 1);
                to = new Date(selectedYear, selectedMonth, 0);
            }
        }
        return {
            currentPage: PAGINATION.CURRENT_PAGE,
            limit: PAGINATION.LIMIT,
            year: selectedYear,
            month: selectedMonth,
            type: props?.type,
            userIds: props?.type === 'new' ? props?.newEmployeeId : props?.exitUserId,
            from: from?.valueOf(),
            to: to?.valueOf(),
            filter: {
                ...(props?.filter?.department?.value && { department: [props?.filter?.department?.value] }),
                ...(props?.filter?.location?.value && { location: [props?.filter?.location?.value] }),
                ...(props?.filter?.subLocation?.value && { subLocation: [props?.filter?.subLocation?.value] }),
                ...(props?.filter?.companyId && { companyId: [props?.filter?.companyId] }),
                ...(props?.filter?.jobTitle?.value && { jobTitle: [props?.filter?.jobTitle?.value] }),
                ...(props?.filter?.subDepartment?.length && { subDepartment: props?.filter?.subDepartment?.map((item) => item?.value) }),
            }
        };
    });
    const table = {
        pagination: (payload) => {
            let params = { limit: payload?.limit, year: allValues?.year,  userIds : allValues?.userIds,from: allValues?.from, to: allValues?.to, month: allValues?.month, type: allValues?.type, currentPage: payload?.currentPage, filter: allValues?.filter };
            setAllValues(params);
        },
    }

    const getData = () => {
        setDataLoading(true)

        const params = {
            currentPage: allValues?.currentPage,
            limit: allValues?.limit,
            year: allValues?.year,
            type: allValues?.type,
            userIds: allValues?.userIds,
            filter: allValues?.filter,
            month: allValues?.month,
            orgId: orgId,
            dbId: props.dbId
        };

        dispatch(getAttritionEmployeeList(params, res => {
            if (res?.statusCode === 200) {
                setActivityLogs(res?.response?.rows || []);
                setTotalRecords(res?.response?.totalRecords || 0);
                setAllValues(allValues);
            }
            setDataLoading(false);
        }));
    };


    useEffect(() => {
        getData();
    }, [allValues]);


    const header = useMemo(() => {
        const baseHeaders = [
            {
                title: "Employee Name",
                param: 'user',
                render: data => <div className="u_flex u_align-center">
                    <UAvatar name={`${data?.firstName} ${data?.lastName}`} width={30}
                             thumb={48}
                             image={data?.profileImage} s3Url={constant.S3_URL}
                             thumbor={getThumbor()}/>
                    <span className="u_one-line u_pl-10 u_color-title">{getName(data)}</span>
                </div>
            },
            {
                title: "Employee ID",
                param: 'employeeId',
                render: data => data?.employeeId || "-"
            },
        ];

        if (allValues?.type === 'new' || allValues?.type === 'exit' || allValues?.type === 'all' || allValues?.type === 'variations') {

            if (allValues?.type === 'new' || allValues?.type === 'variations' || allValues?.type === 'all') {
                baseHeaders.push({
                    title: 'Employee Created Date',
                    param: "createdAt",
                    render: data => data?.createdAt ? dateFormatter({ date: data?.createdAt }) : '-'
                });
                baseHeaders.push({
                    title: 'Employee Re-Joining At',
                    param: "rejoinAt",
                    render: data => data?.rejoinAt ? dateFormatter({ date: data?.rejoinAt }) : '-'
                });
            }

            if (allValues?.type === 'new' || allValues?.type === 'all' || allValues?.type === 'variations') {
                baseHeaders.push({
                    title: 'Employee Joining Date',
                    param: "joiningDate",
                    render: data => data?.joiningDate ? dateFormatter({ date: data?.joiningDate }) : '-'
                });
            }

            if (allValues?.type === 'variations' || allValues?.type === 'all' || allValues?.type === 'new') {
                baseHeaders.push({
                    title: 'Employee Previous Joining Date',
                    param: "previousJoiningDate",
                    render: data => data?.previousJoiningDate ? dateFormatter({ date: data?.previousJoiningDate }) : '-'
                });
            }

            if (allValues?.type === 'variations' || allValues?.type === 'exit' || allValues?.type === 'all' || allValues?.type === 'new') {
                baseHeaders.push({
                    title: 'Employee Exit Created Date',
                    param: "exitCreatedAt",
                    render: data => data?.exitCreatedAt ? dateFormatter({ date: data?.exitCreatedAt }) : '-'
                });
            }

            if (allValues?.type === 'exit' || allValues?.type === 'all' || allValues?.type === 'variations' || allValues?.type === 'new') {
                baseHeaders.push({
                    title: 'Last Working Date',
                    param: "end",
                    render: data => data?.end ? dateFormatter({ date: data?.end }) : '-'
                });
            }

        }
        return baseHeaders;
    }, [ allValues?.type , allValues?.data, allValues?.year]);



    return (
        <React.Fragment>
            <UModal
                open={props?.open}
                maxWidth={1000}
                onClose={props?.close}
                header={<h4>{allValues?.userIds?.length > 0 ? `${allValues.userIds.length}` : '0'} {allValues?.type === 'new' ? 'New Employees' : allValues?.type === 'exit' ? 'Exit Employees' : allValues?.type === 'variations' ? 'Variations Employees' : 'All Employees'} - {`${MONTHS?.find(data => data.value === props?.data)?.label || ''} / ${props?.year}`}</h4>}
            >
                <div className="u_activity-log-details">
                    <UTable.Table
                        header={header}
                        data={activityLogs}
                        onPagination={table.pagination}
                        totalRecords={totalRecords}
                        currentPage={allValues?.currentPage}
                        limit={allValues?.limit}
                        dataLoading={dataLoading}
                        skeletonColumn={5}
                        className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    />
                </div>
            </UModal>
        </React.Fragment>
    );
};

export default EmployeeDetail;
