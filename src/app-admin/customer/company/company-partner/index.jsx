import React, {useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {useParams} from "react-router-dom";
import UInput from "ubs-framework/v2/UInput";
import {notificationToast} from "ubs-framework/v2/common/function";
import AsyncPartnerSelect from "../../../../common/components/async-partner-select";
import {assignPartner, getOrganizationDetail} from "../../../../store/action/organization";

const PARTNER_STATUS = {
    0: {label: 'Pending', color: '#F5A623'},
    1: {label: 'Active', color: '#60B158'},
    2: {label: 'Rejected', color: '#FF6961'}
};

const DetailRow = ({label, value}) => (
    <div className="u_flex u_py-5">
        <div style={{width: 160}} className="u_small-font u_color-light">{label}</div>
        <div className="u_small-font u_color-title">{value || '-'}</div>
    </div>
);

const CompanyPartner = () => {
    const dispatch = useDispatch();
    const {orgId} = useParams();
    const _CD = useSelector((e) => e.auth.companyDetail);
    const partner = _CD?.referralAffiliate || null;

    const [selected, setSelected] = useState(null);
    const [saving, setSaving] = useState(false);

    const onAssign = () => {
        if (!selected?.value) {
            notificationToast("warning", "Warning", "Please select a partner");
            return;
        }
        setSaving(true);
        dispatch(assignPartner({orgId, referralAffiliate: selected.value}, res => {
            setSaving(false);
            if (res?.statusCode === 200) {
                notificationToast("success", "Assigned", "Partner assigned successfully");
                setSelected(null);
                dispatch(getOrganizationDetail({orgId}, () => {}));
            } else {
                notificationToast("warning", "Warning", res?.message || res?.error || "Something went wrong");
            }
        }));
    };

    if (partner) {
        const status = PARTNER_STATUS[partner?.status] || {label: '-', color: '#8F95A6'};
        return (
            <div className="u_p-20">
                <h3 className="u_color-title u_pb-10">Partner</h3>
                <div className="u_bg-white u_br-4 u_p-20 u_bb-light" style={{maxWidth: 560}}>
                    <DetailRow label="Name" value={`${partner?.firstName || ''} ${partner?.lastName || ''}`.trim()}/>
                    <DetailRow label="Email" value={partner?.email}/>
                    <DetailRow label="Contact Number" value={partner?.contactNumber}/>
                    <DetailRow label="Company" value={partner?.companyName}/>
                    <DetailRow label="Position" value={partner?.position}/>
                    <DetailRow label="Location" value={partner?.location}/>
                    <DetailRow label="Referral Code" value={partner?.referralCode}/>
                    <DetailRow
                        label="Status"
                        value={<span style={{color: status.color}}>{status.label}</span>}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="u_p-20">
            <h3 className="u_color-title u_pb-10">Partner</h3>
            <p className="u_small-font u_color-light u_pb-20">
                No partner is assigned to this company. Select a partner to attribute this company.
            </p>
            <div style={{maxWidth: 420}}>
                <UInput label="Partner" className="u_mb-20" selectValue={selected} asterisk>
                    <AsyncPartnerSelect
                        onChange={setSelected}
                        value={selected}
                    />
                </UInput>
                <button
                    className={`u_btn u_btn__smallBtn u_btn__blue ${saving ? 'u_btn__loading' : ''}`}
                    onClick={onAssign}
                    disabled={saving}
                >
                    Assign Partner
                </button>
            </div>
        </div>
    );
};

export default CompanyPartner;
