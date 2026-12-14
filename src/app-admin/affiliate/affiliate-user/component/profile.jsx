import React from 'react';
import UTags from "ubs-framework/v2/UTags";
import * as Icon from "ubs-icons";
import {COLOR} from "../../../../common/constant";

const STATUS_META = {
    0: {label: 'Pending', color: COLOR.u_orange},
    1: {label: 'Active', color: COLOR.u_green},
    2: {label: 'Rejected', color: COLOR.u_red},
};

const InfoRow = ({label, value, fullWidth}) => (
    <div className={`${fullWidth ? 'u_col-12' : 'u_col-6'} u_mb-20`}>
        <label className="u_small-font u_color-font u_mb-5 u_block">{label}</label>
        <p className="u_color-title">{value || '-'}</p>
    </div>
);

const ActionLink = ({icon, label, onClick, className = ''}) => (
    <span className={`u_cp u_flex u_align-center ${className}`} onClick={onClick}>
        {icon}
        <span className="u_small-font u_color-blue u_text-bold u_ml-5">{label}</span>
    </span>
);

const PartnerProfile = ({user, onEdit, onChangePassword}) => {
    const statusMeta = STATUS_META[user?.status];

    return (
        <div className="u_p-20">
            <div className="u_flex u_align-center u_content-between u_mb-20">
                <div className="u_flex u_align-center">
                    <h5 className="u_color-title u_mr-10">Profile Information</h5>
                    {statusMeta && <UTags color={statusMeta.color} title={statusMeta.label}/>}
                </div>
                <div className="u_flex u_align-center">
                    <ActionLink
                        icon={<Icon.Lock size={14} fill={COLOR.u_blue}/>}
                        label="Change Password"
                        onClick={onChangePassword}
                        className="u_mr-20"
                    />
                    <ActionLink
                        icon={<Icon.Edit size={14} fill={COLOR.u_blue}/>}
                        label="Edit Profile"
                        onClick={onEdit}
                    />
                </div>
            </div>

            <div className="u_row">
                <InfoRow label="First Name" value={user?.firstName}/>
                <InfoRow label="Last Name" value={user?.lastName}/>
                <InfoRow label="Email" value={user?.email}/>
                <InfoRow label="Contact Number" value={user?.contactNumber}/>
                <InfoRow label="Company Name" value={user?.companyName}/>
                <InfoRow label="Position" value={user?.position}/>
                <InfoRow label="Location" value={user?.location}/>
                <InfoRow label="Referral Code" value={user?.referralCode}/>
                <InfoRow label="Description" value={user?.description} fullWidth/>
            </div>
        </div>
    );
};

export default PartnerProfile;
