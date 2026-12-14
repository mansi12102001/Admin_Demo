import React from 'react';
import { useSelector } from 'react-redux';
import moment from 'moment';
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import NoDataFound from "ubs-framework/v2/no-data-found";
import { COLOR } from "../../../../common/constant";
import UTags from "ubs-framework/v2/UTags";
import UPopup from "ubs-framework/v2/UPopup";

const List = ({ list, loader }) => {
    const _PUF = useSelector(e => e.auth.productUsageFilter);

    const baseColumns = [
        { label: 'Company', key: 'company' },
        { label: 'Category', key: 'category' },
        { label: 'Date of Creation', key: 'createdAt' },
    ];

    const allProductColumns = [
        { label: 'Super HRMS', key: 'hrms' },
        { label: 'Super Payroll', key: 'payroll' },
        { label: 'Super Project', key: 'pms' },
        { label: 'Super Chat', key: 'chat' },
        { label: 'Super Survey', key: 'survey' },
        { label: 'Super ATS', key: 'recruit' },
        { label: 'Super Performance', key: 'performance' },
        { label: 'Super Asset', key: 'assets' },
        { label: 'Super Track', key: 'track' },
        { label: 'Super VMS', key: 'vms' },
        { label: 'Super Compliance', key: 'compliance' },
    ];

    const activeProductColumns = _PUF?.products?.length > 0
        ? allProductColumns.filter(col => _PUF.products.includes(col.key))
        : allProductColumns;

    const columns = [...baseColumns, ...activeProductColumns, { label: 'Total Employees', key: 'totalUsers' }];
    const renderCellValue = (data, col) => {
        const val = data?.[col.key];
        if (col.key === 'company') {
            return (
                <div className="u_flex u_direction-column">
                    <span className="u_text-bold u_color-title">{data?.companyName || '-'}</span>
                    <span className="u_small-font u_color-gray">{data?.orgId || '-'}</span>
                </div>
            );
        }
        if (col.key === 'category') return data?.category || '-';
        if (col.key === 'createdAt') return data?.createdAt ? moment(data.createdAt).format('DD/MM/YYYY') : '-';
        
        // Product columns and Total Employee
        return (
            <UPopup params={{ className: "u_tooltip" }} desc={<span>Employees</span>}>
                <span className="u_cp">{val !== 0 && val !== undefined && val !== null ? val : '-'}</span>
            </UPopup>
        );
    };

    return (
        <div className="u_flex-1 u_overflow-y-auto">
            <div className="u_employee-list-section">
                <div className="u_table-resource u_table-resource-xnowrap u_table-resource-hover u_table-bordered u_first-column-sticky">
                    <table>
                        <thead className="u_table-resource-header">
                            <tr>
                                {columns.map((col, idx) => (
                                    <th key={idx} className={idx > 2 ? 'u_text-center' : ''}>{col.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loader ? <TSkeleton col={columns.length} /> :
                                list?.length !== 0 ? list?.map((data, i) => (
                                    <tr key={i}>
                                        {columns.map((col, idx) => (
                                            <td key={idx} className={idx > 0 ? 'u_text-center' : 'u_ws-initial'}>
                                                {renderCellValue(data, col)}
                                            </td>
                                        ))}
                                    </tr>
                                )) : null
                            }
                        </tbody>
                    </table>
                    {!loader && list?.length === 0 && <NoDataFound />}
                </div>
            </div>
        </div>
    );
};

export default List;
