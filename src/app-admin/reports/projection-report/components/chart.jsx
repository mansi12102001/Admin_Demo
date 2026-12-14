import React, { useMemo, useState } from 'react';
import HighchartsReact from "highcharts-react-official";
import Highcharts from "highcharts";
import { numberWithComaToFixed } from 'ubs-framework/v2/common/function';
import UNoDataFound from "ubs-framework/v2/UErrorPages/UNoDataFound";
import Skeleton from "ubs-framework/v2/skeleton";
const Chart = ({ list = [], loader,grandSummary, dynamicMonths = [], getMonthData }) => {
    const [mode, setMode] = useState("withoutGST");
    /** --------------------------------
     * 0️⃣ ALL COMPANIES REVENUE PROJECTION
     * -------------------------------- */
    const grandTotalChartOptions = useMemo(() => {
        return {
            chart: {
                type: 'line',
                height: 420
            },
            title: {
                text: 'All Companies Revenue Forecast'
            },
            xAxis: {
                categories: dynamicMonths
            },
            yAxis: {
                title: {
                    text: 'Revenue (₹)'
                }
            },
            tooltip: {
                shared: true,
                valueFormatter: function () {
                    return numberWithComaToFixed(this.y, 'INR');
                }
            },
            legend: {
                enabled: true
            },
            series: [
                {
                    name: 'Without GST',
                    data: dynamicMonths.map(month => {
                        const m = getMonthData(grandSummary, month);
                        return m?.grandTotalAmount || 0;
                    })
                },
                {
                    name: 'With GST',
                    data: dynamicMonths.map(month => {
                        const m = getMonthData(grandSummary, month);
                        return m?.grandTotalAmountWithGst || 0;
                    })
                }
            ]
        };
    }, [grandSummary, dynamicMonths]);

    /** -----------------------------
     * 1️⃣ MULTI COMPANY LINE CHART
     * ----------------------------- */
    const lineChartOptions = useMemo(() => {
        const series = list.map(company => ({
            name: company.company,
            data: dynamicMonths.map(month => {
                const m = getMonthData(company.monthlyProjections, month);
                return mode === "withGST"
                    ? (m?.totalAmountWithGst || 0)
                    : (m?.totalAmount || 0);
            })
        }));

        return {
            chart: { type: 'line', height: 420 },
            title: { text: 'Company-wise Monthly Projection Trend' },
            xAxis: { categories: dynamicMonths },
            yAxis: {
                title: { text: 'Amount (₹)' }
            },
            tooltip: {
                shared: true,
                valueFormatter: function () {
                    return numberWithComaToFixed(this.y, 'INR');
                }
            },
            legend: { enabled: true },
            series
        };
    }, [list, dynamicMonths, mode]);

    /** --------------------------------
     * 2️⃣ PRODUCT STACKED COLUMN CHART (UPDATED)
     * -------------------------------- */
    const productChartOptions = useMemo(() => {
        const productMap = {};

        list.forEach(company => {
            dynamicMonths.forEach((month, monthIndex) => {
                const m = getMonthData(company.monthlyProjections, month);
                if (!m || !m.details) return;

                m.details.forEach(detail => {
                    const productName = detail.name;

                    if (!productMap[productName]) {
                        productMap[productName] = new Array(dynamicMonths.length).fill(0);
                    }

                    const value =
                        mode === "withGST"
                            ? (m.totalAmountWithGst * (detail.amount / m.totalAmount))
                            : detail.amount;

                    productMap[productName][monthIndex] += value;
                });
            });
        });

        const series = Object.keys(productMap).map(product => ({
            name: product,
            data: productMap[product]
        }));

        return {
            chart: {
                type: 'column',
                height: 450
            },
            title: {
                text: 'Product Revenue Distribution (Stacked)'
            },
            xAxis: {
                categories: dynamicMonths
            },
            yAxis: {
                min: 0,
                title: {
                    text: 'Revenue (₹)'
                },
                stackLabels: {
                    enabled: true,
                    formatter: function () {
                        return numberWithComaToFixed(this.total, 'INR');
                    }
                }
            },
            plotOptions: {
                column: {
                    stacking: 'normal'
                }
            },
            tooltip: {
                shared: true,
                formatter: function () {
                    return `
                    <b>${this.x}</b><br/>
                    ${this.points
                        .map(
                            p =>
                                `<span style="color:${p.color}">●</span> ${p.series.name}: <b>${numberWithComaToFixed(p.y, 'INR')}</b>`
                        )
                        .join('<br/>')}
                    <br/><b>Total: ${numberWithComaToFixed(this.points[0].total, 'INR')}</b>
                `;
                }
            },
            series
        };
    }, [list, dynamicMonths, mode]);

    if (loader) return <div className={"u_p-20"}>{[...Array(10)].map((_, i) => (<Skeleton className={"u_mb-10"} key={i} height={30}/>))}</div>;
    if (!list.length) return  <UNoDataFound image="/images/no-data-found.svg" message="No data to display"/>;

    return (
        <div style={{ padding: '10px 5px' }}>

            {/* GST Toggle */}
            <div style={{ marginBottom: 15 }}>
                <button
                    onClick={() => setMode("withoutGST")}
                    style={{ marginRight: 10, padding: '6px 12px', background: mode==="withoutGST" ? "#1677ff" : "#eee", color: mode==="withoutGST" ? "#fff" : "#000", border: 0, borderRadius: 4 }}
                >
                    Without GST
                </button>
                <button
                    onClick={() => setMode("withGST")}
                    style={{ padding: '6px 12px', background: mode==="withGST" ? "#16a34a" : "#eee", color: mode==="withGST" ? "#fff" : "#000", border: 0, borderRadius: 4 }}
                >
                    With GST
                </button>
            </div>

            {/* Line Chart */}
            {/* Grand Total Projection Chart */}
            <div style={{ marginBottom: 50 }}>
                <HighchartsReact highcharts={Highcharts} options={grandTotalChartOptions}/>
            </div>

            <div style={{ marginBottom: 50 }}>
                <HighchartsReact highcharts={Highcharts} options={lineChartOptions} />
            </div>

            {/* Product Stacked Chart */}
            <div>
                <HighchartsReact highcharts={Highcharts} options={productChartOptions} />
            </div>
        </div>
    );
};

export default Chart;
