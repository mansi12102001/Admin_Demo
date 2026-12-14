import React, { useEffect, useMemo, useState } from 'react';
import SideModal from "../../../../common/components/side-modal";
import moment from "moment";
import { getName } from "ubs-framework/v2/common/function";
import * as UTable from "ubs-framework/v2/common/UTable";
import { useDispatch } from "react-redux";
import {viewPlanActivityLog} from "../../../../store/action/plan";
import AddPlan from "./index";
import { planDetails } from "../../../../store/action/plan";

const PlanActivityLog = (props) => {
    const dispatch = useDispatch();
    const [planId, setPlanId] = useState('');
    const [activityLogs, setActivityLogs] = useState([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [viewData, setViewData] = useState('');

    useEffect(() => {
        if (props?.id) {
            setDataLoading(true);
            dispatch(viewPlanActivityLog({ planId: props?.id }, res => {
                setActivityLogs(res?.planLogs || []);
                setDataLoading(false);
            }));
        }
    }, [props?.id]);

    const close = () => {
        props.close()
    }
    const viewPlan = (planId) => {
        dispatch(planDetails({ planId, isHistory: true }, (res) => {
            if (!res) return;
            const payload = { _id: planId };
            Object.keys(res).forEach((key) => {
                if (!payload.hasOwnProperty(key)) {
                    payload[key] = res[key];
                }
            });
            setViewData(res);
            setPlanId(planId);
        }));
    };

    const header = useMemo(() => [
        {
            title: "Updated At",
            param: "updatedAt",
            render: (data) => (
                <div>{data?.updatedAt ? moment(data.updatedAt).format('DD/MM/YYYY hh:mm A') : '-'}</div>
            )
        },
        {
            title: "Action By",
            param: "actionBy",
            render: (data) => (
                <div>{data?.actionBy ? getName(data.actionBy) : '-'}</div>
            )
        },
        {
            title: "IP Address",
            param: "ip",
            render: (data) => (
                <div>{data?.ip || '-'}</div>
            )
        },
        {
            title: "Action",
            param: "action",
            dataClassName: 'u_table-grid-user__action',
            render: (data) => (
                <UTable.Action>
                    <UTable.ActionItem text="View Plan" type="view" onClick={() => viewPlan(data?._id)} />
                </UTable.Action>
            ),
        },
    ], []);
    return (
        <React.Fragment>
            <SideModal
                open={true}
                maxWidth={1000}
                name="Plan History"
                onClose={close}
                footer={''}
            >
                <div className="u_activity-log-details">
                    <UTable.Table
                        header={header}
                        data={activityLogs}
                        dataLoading={false}
                        skeletonColumn={5}
                        className={'u_table-resource u_table-resource-nowrap u_table-resource-no-sticky'}
                    />
                </div>
            </SideModal>
            {!!viewData && (
                <SideModal
                    open={!!viewData}
                    name="Plan Details"
                    maxWidth={1460}
                    onClose={() => {
                        setPlanId('');
                        setViewData(null);
                    }}
                    footer=""
                >
                    <div className="u_leave-details u_pt-0">
                        <AddPlan readonly={true} planId={planId} planData={viewData} />
                    </div>
                </SideModal>
            )}
        </React.Fragment>
    );
};

export default PlanActivityLog;