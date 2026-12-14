import React, { useMemo } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import HighchartsMore from "highcharts/highcharts-more";
import moment from "moment";
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
import {COLOR} from "ubs-framework/v2/common/constant";
HighchartsMore(Highcharts);

const Chart = ({ list = [], loader }) => {

    const categories = useMemo(
        () => list.map(i => moment(i.date).format("DD MMM")),
        [list]
    );

    /* =========================
       STACKED COLUMN (COUNTS)
    ========================== */
    const stackedOptions = useMemo(() => ({
        chart: { type: 'column' },
        title: { text: 'Daily Attendance Breakdown' },
        xAxis: { categories },
        yAxis: {
            min: 0,
            title: { text: 'Total Users' }
        },

        tooltip: {
            shared: true
        },

        plotOptions: {
            column: {
                grouping: true,   // important
                stacking: null    // remove stacking
            }
        },
        series: [
            {
                name: 'Clock In Users',
                data: list.map(i => i.totalClockInUsers),
                color: COLOR?.u_green,
            },
            {
                name: 'Missing Users',
                data: list.map(i => i.totalMissingUsers),
                color: COLOR?.u_pastelred,
            }
        ]
    }), [list]);

    /* =========================
       LINE CHART (PERCENTAGE)
    ========================== */
    const percentageOptions = useMemo(() => ({
        chart: { type: 'line' },
        title: { text: 'Attendance Percentage Trend' },
        xAxis: { categories },
        yAxis: {
            title: { text: 'Percentage (%)' },
            max: 100
        },
        tooltip: {
            valueSuffix: '%'
        },
        series: [
            {
                name: 'Clock In %',
                data: list.map(i => i.clockInPercentage),
                color: COLOR?.u_green,
            },
            {
                name: 'Missing %',
                data: list.map(i => i.missingPercentage),
                color: COLOR?.u_pastelred,
            }
        ]
    }), [list]);

    if (loader)
        return (
            <div className="u_p-20">
                {[...Array(6)].map((_, i) => (
                    <Skeleton key={i} height={40} className="u_mb-10" />
                ))}
            </div>
        );

    if (!list.length)
        return <UNoDataFound image="/images/no-data-found.svg" message="No data to display" />;

    return (
        <div className="u_employee-list-section" style={{ display: 'grid', gap: 24 }}>
            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={stackedOptions} />
            </div>

            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={percentageOptions} />
            </div>

        </div>
    );
};

export default Chart;
