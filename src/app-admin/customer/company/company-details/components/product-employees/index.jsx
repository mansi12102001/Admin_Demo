import React, {useEffect, useState} from 'react';
import {getProductUser} from "../../../../../../store/action/organization";
import {useDispatch} from "react-redux";
import {useParams} from "react-router-dom";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import Header from "../../../../../../common/components/header";
import UInput from "ubs-framework/v2/UInput";
import UDatePicker from "ubs-framework/v2/UDatePicker";


const APP_NAME = {
    hrms: "Super HRMS",
    pms: "Super PMS",
    payroll: "Super Payroll",
    chat: "Super Chat",
    survey: "Super Survey",
    recruit: "Super Recruit",
}
const ProductEmployees = () => {
    let {orgId} = useParams();
    const [dataLoading, setDataLoading] = useState(true);
    const [list, setList] = useState([])
    const [date, setDate] = useState(new Date((new Date()).valueOf() - 1000 * 60 * 60 * 24))
    const dispatch = useDispatch();

    const getData = () => {
        dispatch(getProductUser({orgId, date: new Date(date).getTime()}, res => {
            const data = []
            for (let key in APP_NAME) {
                data.push({name: key, count: res.count?.[key], newEmployee: res?.newEmployee, exitEmployee: res?.exitEmployee, allEmployees: res?.allEmployees })
            }
            setList(data)
            setDataLoading(false)
        }))
    }
    const handle = {
        changeDate: e => {
            setDate(e)
        },
    }

    useEffect(() => {
        getData()
    }, [date]);

    return (
        <React.Fragment>
            <div className="u_header-filters">
                <h2>Product Wise Users</h2>
                    <div className={`u_filters u_filters-select-active-`}>
                        <UInput label="Start Date" datepicker selectDate={new Date()}>
                            <UDatePicker
                                selected={date}
                                onChange={handle.changeDate}
                                showDisabledMonthNavigation
                                name="date"
                                dateFormat="dd/MM/yyyy"
                                maxDate={new Date((new Date()).valueOf() - 1000 * 60 * 60 * 24)}
                                popperPlacement="bottom-end"
                            />
                        </UInput>
                    </div>
            </div>
            <div className="u_layout-scrollview">
                <div className="u_table-resource u_table-resource-nowrap u_table-resource-no-sticky">
                    <table>
                        <thead className="u_table-resource-header">
                        <tr>
                            <th>Product Name</th>
                            <th>New Employees</th>
                            <th>Exit Employees</th>
                            <th>Summary</th>
                            <th>Total Employees</th>
                        </tr>
                        </thead>

                        <tbody className="u_table-resource-body u_text-left">

                        {dataLoading ?
                            <TSkeleton col={4}/>
                            :
                            list?.map((data, i) => {
                                return <tr key={i}>
                                    <td>
                                        <div className="u_product-access-name">{APP_NAME[data.name]}</div>
                                    </td>
                                    <td>
                                        {data?.newEmployee ?? '-'}
                                    </td>
                                    <td>
                                        {data?.exitEmployee ?? '-'}
                                    </td>
                                    <td>
                                        {((data?.newEmployee??0) + (data?.allEmployees??0)) - ((data?.exitEmployee??0))}
                                    </td>
                                    <td>
                                        {data?.count ? <span className="u_hover_blue u_cp">{data?.count} Employees</span> : '-'}
                                    </td>
                                </tr>
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </React.Fragment>
    );
};

export default ProductEmployees;
