import React from 'react';
import {useSelector} from "react-redux";

import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import NoDataFound from "ubs-framework/v2/no-data-found";
import TaskFormSkeleton from "../../../common/components/skeleton/taskFormSkeleton";
import {convertTime, setDate} from "ubs-framework/v2/common/function";
import moment from "moment";
import {FORMAT} from "../../../common/constant";

const CompanyList = () => {
    const _CD = useSelector((e) => e.auth.companyDashboard)
    return (
        <React.Fragment>
            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_employee-list-section">
                        <div className="u_table-resource u_table-resource-no-sticky u_table-resource-hover">
                            <table>
                                <thead className="u_table-resource-header">
                                <tr>
                                    <th>Company</th>
                                    <th>Last Payroll Date</th>
                                    <th>Total Emp</th>
                                    <th>Clock In</th>
                                    <th>Time Track</th>
                                    <th>Leave</th>
                                    <th>OT</th>
                                    <th>Task Created</th>
                                    <th>Task Completed</th>
                                    <th>Task Tracked</th>
                                    <th>Message</th>
                                    <th className="u_text-left">Project</th>
                                </tr>
                                </thead>
                                <tbody>
                                {_CD?.dashboardData?.map((data) => {
                                    return (<CompanyItem key={data?._id} _id={data?._id} companyDetails={data?.details}
                                                         stage={data?.stage?.title}
                                                         totalEmp={data?.totalUser} clockInReport={data?.clockInReport}
                                                         clockInRatio={data?.clockInRatio}
                                                         lastPayrollRun={data?.lastPayrollRun}
                                                         timeTrack={data?.timeTrackReport}
                                                         leave={data?.leaveRequest}
                                                         OT={data?.overTimeRequest}
                                                         taskCreated={data?.taskCreated}
                                                         taskCompleted={data?.taskCompleted}
                                                         trackedTask={data?.trackedTask}
                                                         message={data?.messagesCreated}
                                                         project={data?.projectCreated}
                                                         onShow={() => showDetail(data._id)}/>)
                                })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {_CD?.dashboardData?.length === 0 && <NoDataFound/>}
                    {_CD?.statusCode !== 200 && <TaskFormSkeleton/>}
                </UCustomScrollBar>
            </div>
        </React.Fragment>
    );
};
const CompanyItem = React.memo((props) => {
    return <tr>
        <td className="">
            <span className="u_color-title">{props?.companyDetails?.company}</span>
            <span
                className="u_block u_mt-3">{setDate(props?.companyDetails?.createdAt, 'ddd DD MMM, YYYY')} - {props?.stage}</span>
        </td>
        <td className="">{props?.lastPayrollRun ? moment(props?.lastPayrollRun).format(FORMAT.DATE_TIME) : '-'}</td>
        <td className="">{props?.totalEmp}</td>
        <td className="">{props?.clockInReport} ({props?.clockInRatio}%)</td>
        <td className="">{convertTime(props?.timeTrack)} </td>
        <td className="">{props?.leave}  </td>
        <td className="">{props?.OT}  </td>
        <td className="">{props?.taskCreated}  </td>
        <td className="">{props?.taskCompleted ?? 0}  </td>
        <td className="">{props?.trackedTask ?? 0}  </td>
        <td className="">{props?.message}  </td>
        <td className="u_text-left">{props?.project}  </td>
    </tr>
})
export default CompanyList;
