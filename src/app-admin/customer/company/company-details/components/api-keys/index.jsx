import React, {useEffect, useMemo, useState} from 'react'
import SubHeader from "../../../../../../common/components/sub-header";
import * as UTable from "ubs-framework/v2/common/UTable";
import {createAPIKey, getAPIKeys} from "../../../../../../store/action/organization";
import {useParams} from "react-router-dom";
import {useDispatch} from "react-redux";
import {COLOR} from "../../../../../../common/constant";
import * as Icon from 'ubs-icons';
import {notificationToast} from "ubs-framework/v2/common/function";
import useUAC from "ubs-framework/v2/hooks/useUAC";
const APIKeys = () => {
    let {orgId} = useParams();
    const dispatch = useDispatch()
    const _C_ASA = useUAC("companyOverview", "attendanceServerApiKeys")
    const [dataLoading, setDataLoading] = useState(true)
    const [list, setList] = useState([])

    const header = useMemo(() => {
        return [{
            title: "Key",
            param: 'key',
        },
            {
                title: "Action",
                param: '',
            }]
    })

    const getData = () => {
        const params = {orgId}
        dispatch(getAPIKeys(params, res => {
            setList(res?.rows)
            setDataLoading(false)
        }))
    }
    const createAPI = () => {
        const params = {orgId}
        dispatch(createAPIKey(params, res => {
            notificationToast("success", "Success", "API Key generated successfully")
            getData()
        }))
    }

    useEffect(() => {
        getData()
    }, [])
    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <div className="u_header-filters">
                    <SubHeader text={`Attendance Server API Keys`}/>

                    {_C_ASA?.create && <span className="u_add-btn u_flex u_cp u_ml-10" onClick={() => createAPI()}>
                        <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                    </span>}
                </div>
                <UTable.Table
                    header={header}
                    data={list}
                    dataLoading={dataLoading}
                    skeletonColumn={2}
                    className={'u_table-resource u_table-resource-nowrap u_table-resource-hover'}
                />
            </div>
        </React.Fragment>
    )
}

export default APIKeys
