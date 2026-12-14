import React, { useMemo } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import moment from 'moment';
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
const Chart = ({ list, loader }) => {
    // Detect view type
    const viewType = useMemo(() => {
        if (list.length > 0 && list[0].dailyStats && list[0].dailyStats.length > 0) {
            const firstStat = list[0].dailyStats[0];
            if (firstStat.week) return 'week';
            if (firstStat.month) return 'month';
            return 'day';
        }
        return 'day';
    }, [list]);

    /** ================== 1️⃣ OVERALL HEADCOUNT TREND ================== */
    const overallTrendOptions = useMemo(() => {
        if (!list.length) return {};

        let dateTotals = {};

        list.forEach(company => {
            company.dailyStats?.forEach(stat => {
                const key = stat.date || stat.week || stat.month;
                const count = stat.beginDayCount || stat.beginWeekCount || stat.beginMonthCount || 0;
                if (!dateTotals[key]) dateTotals[key] = 0;
                dateTotals[key] += count;
            });
        });

        const sortedKeys = Object.keys(dateTotals).sort();
        const categories = sortedKeys.map(k => viewType === 'day' ? moment(k).format('DD MMM') : k);

        return {
            chart: { type: 'areaspline', height: 320 },
            title: { text: 'Overall Headcount Trend', align: 'left' },
            xAxis: { categories },
            yAxis: { title: { text: 'Total Employees' }},
            series: [{
                name: 'Total Headcount',
                data: sortedKeys.map(k => dateTotals[k]),
                fillOpacity: 0.15
            }],
            credits: { enabled: false }
        };
    }, [list, viewType]);

    /** ================== 2️⃣ COMPANY-WISE TREND ================== */
    const companyTrendOptions = useMemo(() => {
        if (!list.length) return {};

        const firstCompanyStats = list[0]?.dailyStats || [];
        const categories = firstCompanyStats.map(stat => {
            const key = stat.date || stat.week || stat.month;
            return viewType === 'day' ? moment(key).format('DD MMM') : key;
        });

        const series = list.map(company => {
            return {
                name: company.companyName,
                data: (company.dailyStats || []).map(stat => 
                    stat.beginDayCount || stat.beginWeekCount || stat.beginMonthCount || 0
                )
            };
        });

        // 🔥 Get max value across all companies
        const allValues = series.flatMap(s => s.data);
        const maxVal = Math.max(...allValues, 0);

        // 🎯 Dynamic tick interval logic
        const getTickInterval = (max) => {
            if (max <= 10) return 2;
            if (max <= 50) return 10;
            if (max <= 100) return 20;
            if (max <= 300) return 50;
            if (max <= 1000) return 100;
            return Math.ceil(max / 5);
        };

        const tickInterval = getTickInterval(maxVal);

        return {
            chart: { type: 'spline', height: 350 },
            title: { text: 'Company-wise Headcount Trend', align: 'left' },
            xAxis: { categories },
            yAxis: {
                min: 0,
                max: Math.ceil(maxVal / tickInterval) * tickInterval,
                tickInterval: tickInterval,
                title: { text: 'Employee Count' }
            },
            tooltip: { shared: true },
            credits: { enabled: false },
            series
        };
    }, [list, viewType]);


    /** ================== 3️⃣ JOINS vs EXITS ================== */
    const joinsExitsOptions = useMemo(() => {
        if (!list.length) return {};

        let dateMap = {};

        list.forEach(company => {
            company.dailyStats?.forEach(stat => {
                const key = stat.date || stat.week || stat.month;
                if (!dateMap[key]) dateMap[key] = { joins: 0, exits: 0 };

                if (stat.newAdded > 0) dateMap[key].joins += stat.newAdded;
                if (stat.exitEmp > 0) dateMap[key].exits += stat.exitEmp;
            });
        });

        const sortedKeys = Object.keys(dateMap).sort();
        const categories = sortedKeys.map(k => viewType === 'day' ? moment(k).format('DD MMM') : k);

        return {
            chart: { type: 'column', height: 320 },
            title: { text: 'Joins vs Exits', align: 'left' },
            xAxis: { categories },
            yAxis: {
                min: 0,
                title: { text: 'Employees' }
            },
            plotOptions: { column: { stacking: 'normal' } },
            series: [
                {
                    name: 'Joins',
                    data: sortedKeys.map(k => dateMap[k].joins),
                    color: '#4CAF50'
                },
                {
                    name: 'Exits',
                    data: sortedKeys.map(k => dateMap[k].exits),
                    color: '#F44336'
                }
            ],
            credits: { enabled: false }
        };
    }, [list, viewType]);

    if (loader) return <div className={"u_p-20"}>{[...Array(10)].map((_, i) => (<Skeleton className={"u_mb-10"} key={i} height={30}/>))}</div>;
    if (!list.length) return  <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>;

    return (
        <div className={"u_flex u_direction-column"} style={{ gap: '24px' }}>

            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={overallTrendOptions} />
            </div>

            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={companyTrendOptions} />
            </div>

            <div className="u_chart-card">
                <HighchartsReact highcharts={Highcharts} options={joinsExitsOptions} />
            </div>

        </div>
    );
};

export default Chart;
