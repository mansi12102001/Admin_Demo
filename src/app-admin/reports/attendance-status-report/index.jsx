/*** Attendance Status Report ***/
import React, {useState, useEffect} from 'react';
import { useParams } from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {weeklyAttendanceList} from "../../../store/action/reports";
import Filters from "./components/filters";
import List from "./components/list";
import Chart from "./components/chart";
import Pagination from 'ubs-framework/v2/common/UPagination';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UIcon from "ubs-framework/v2/UIcon";
import * as Icon from 'ubs-icons'
import {COLOR} from "ubs-framework/v2/common/constant";
import Skeleton from "ubs-framework/v2/skeleton";
const AttendanceStatusReport = () => {
    const { orgId } = useParams();
    const _ASF = useSelector(e => e.auth.attendanceStatusFilter);
    const dispatch = useDispatch();
    const [totalRecords, setTotalRecords] = useState(0);
    const [loader, setLoader] = useState(true);
    const [list, setList] = useState([]);
    const [summary, setSummary] = useState("");

    const handle = {
        change: (e, name) => {
            dispatch({type: "ATTENDANCE_STATUS_FILTER", payload: { [name]: e }});
        },
    };

    const getList = () => {
        setLoader(true);

        const params = {
            orgId: orgId,
        };
        if (_ASF?.search) params.search = _ASF.search;

        dispatch(weeklyAttendanceList(params, (res) => {
            if (res?.code === 200) {
                setLoader(false);
                setList(res?.payload?.data);
                setTotalRecords(res?.payload?.totalCount);
                setSummary(res?.payload?.summary);

            } else {
                setLoader(false);
            }
        }));
    };
    useEffect(() => {
        getList();
    }, [_ASF]);

    return (
        <React.Fragment>
            <div className="u_layout-storage u_weekly-attendance-status-report">
                <div className="u_row u_bb-light u_py-15 u_px-10">
                    {loader ? (
                        <>
                            {[1, 2, 3].map((item) => (
                                <div key={item} className="u_col-4 u_b-light u_flex-1 u_radius-8 u_mx-15">
                                    <Skeleton width="100%" height="100px" className={"u_py-10 u_radius-8"}/>
                                </div>
                            ))}
                        </>
                    ) : (
                        <>
                            <div className="u_col-4 u_b-light u_flex-1 u_radius-8 u_ml-15">
                                <div className="u_p-15 u_flex">
                                    <UIcon color={COLOR?.u_blue} thumb={50} icon={<Icon.User size={18} fill={COLOR?.u_blue} />}/>
                                    <div className="u_ml-15">
                                        <p className="u_one-lin u_mb-5">Total Active Users</p>
                                        <h3 className="u_one-line">{summary?.todayActiveUsers}</h3>
                                    </div>
                                </div>
                            </div>

                            <div className="u_col-4 u_b-light u_flex-1 u_radius-8 u_mx-15">
                                <div className="u_p-15 u_flex">
                                    <UIcon color={COLOR?.u_green} thumb={50} icon={<Icon.Clock size={18} fill={COLOR?.u_green} />}/>
                                    <div className="u_ml-15">
                                        <p className="u_one-line u_mb-5">
                                            Avg. Clock In Rate
                                            <span className="u_ml-5">(Last 7 Days)</span>
                                        </p>

                                        {summary?.avgClockInUsers && (
                                            <h3 className="u_one-line">
                                                {summary?.avgClockInUsers}
                                                <span className="u_text-muted u_ml-5">({summary?.avgClockInPercentage}%)</span>
                                            </h3>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="u_col-4 u_b-light u_flex-1 u_radius-8 u_mr-15">
                                <div className="u_p-15 u_flex">
                                    <UIcon color={COLOR?.u_pastelred} thumb={50} icon={<Icon.Warning size={18} fill={COLOR?.u_pastelred} />}/>

                                    <div className="u_ml-15">
                                        <p className="u_one-line u_mb-5">
                                            Avg. Missing Rate
                                            <span className="u_ml-5">(Last 7 Days)</span>
                                        </p>
                                        {summary?.avgMissingUsers && (
                                            <h3 className="u_one-line">
                                                {summary?.avgMissingUsers}
                                                <span className="u_text-muted u_ml-5">({summary?.avgMissingPercentage}%)</span>
                                            </h3>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
                <Filters
                    totalRecords={totalRecords}
                    search={_ASF?.search}
                    onSearchChange={(e) => handle.change(e, "search")}
                />
                <div className="u_layout-scrollview">
                    <UCustomScrollBar>
                        <div className="u_employee-list-section">
                            <List
                                list={list}
                                loader={loader}
                                totalRecords={totalRecords}
                            />
                            <Chart
                                list={list}
                                loader={loader}
                            />
                        </div>
                    </UCustomScrollBar>
                </div>
            </div>
        </React.Fragment>
    );
};

export default AttendanceStatusReport;
