import React, { useMemo } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import HighchartsMore from "highcharts/highcharts-more";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
import {COLOR} from "ubs-framework/v2/common/constant";
HighchartsMore(Highcharts);

const Chart = ({ list = [], loader }) => {

    /* 🎨 Attendance Color Logic */
    const getAttendanceColor = (percent = 0) => {
        if (percent >= 90) return COLOR?.u_green;
        if (percent >= 75) return COLOR?.u_orange;
        return COLOR?.u_red;
    };

    /* =========================================================
       📊 CHART 1 — Attendance %
    ========================================================= */
    const attendanceChartOptions = useMemo(() => {

        const categories = list.map(c => c.company);

        const data = list.map(c => ({
            y: Number(c.clockInPercentage || 0),
            color: getAttendanceColor(c.clockInPercentage),
            clockedIn: c.clockInCount,
            total: c.totalUsers
        }));

        return {
            chart: { type: 'bar', height: 420 },
            title: { text: 'Company-wise Attendance %' },
            xAxis: { categories },
            yAxis: {
                min: 0,
                max: 100,
                title: { text: 'Attendance %' }
            },
            tooltip: {
                useHTML: true,
                formatter: function () {
                    return `
                        <b>${this.key}</b><br/>
                        Attendance: <b>${this.y.toFixed(1)}%</b><br/>
                        Clocked In: ${this.point.clockedIn} / ${this.point.total}
                    `;
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 6,
                    dataLabels: {
                        enabled: true,
                        format: '{y:.1f}%'
                    }
                }
            },
            series: [{ name: 'Attendance %', data }],
            credits: { enabled: false }
        };
    }, [list]);

    /* =========================================================
       📊 CHART 2 — Clocked In vs Absent
    ========================================================= */
    const employeeChartOptions = useMemo(() => {

        const categories = list.map(c => c.company);

        const clockedIn = list.map(c => c.clockInCount);
        const absent = list.map(c => (c.totalUsers - c.clockInCount));

        return {
            chart: { type: 'column', height: 420 },
            title: { text: 'Employees Presence Overview' },
            xAxis: { categories, crosshair: true },
            yAxis: {
                min: 0,
                title: { text: 'Employees' },
                stackLabels: { enabled: true }
            },
            tooltip: { shared: true },
            plotOptions: {
                column: {
                    stacking: 'normal',
                    borderRadius: 6
                }
            },
            series: [
                {
                    name: 'Clocked In',
                    data: clockedIn,
                    color: COLOR?.u_green
                },
                {
                    name: 'Absent',
                    data: absent,
                    color: COLOR?.u_dark_gray,
                }
            ],
            credits: { enabled: false }
        };
    }, [list]);

    if (loader) return <div className={"u_p-20"}>{[...Array(10)].map((_, i) => (<Skeleton className={"u_mb-10"} key={i} height={30}/>))}</div>;
    if (!list.length) return  <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>;

    return (
        <div className="u_employee-list-section" style={{ display: 'grid', gap: 24 }}>
            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={attendanceChartOptions} />
            </div>
            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={employeeChartOptions} />
            </div>
        </div>
    );
};

export default Chart;
