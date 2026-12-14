import React, {useEffect, useState} from 'react';
import {useHistory} from "react-router-dom";
import Header from "../../../../common/components/header";
import UAvatar from "ubs-framework/v2/UAvatar";
import {COLOR, constant} from "../../../../common/constant";
import {COLOR as ICON_COLOR} from "ubs-framework/v2/common/constant";
import {getThumbor, notificationToast} from "ubs-framework/v2/common/function";
import {useDispatch, useSelector} from "react-redux";
import {getPartner, affiliateData} from "../../../../store/action/affiliate";
import UPopup from "ubs-framework/v2/UPopup";
import Popup from "reactjs-popup";
import Select, {components} from "react-select";
import * as Icon from "ubs-icons"
import {copyToClipboard} from "ubs-framework/v2/common/function";
import ChangePassword from "./component/change-password";
import EditProfile from "./component/edit-profile";
import PartnerProfile from "./profile";
import DocumentList from "./documents";
import AffiliateCompany from "../../affiliate-company";
import AffiliateInquiry from "../../affiliate-lead";

const AffiliateUserDetails = () => {
    const history = useHistory()
    const dispatch = useDispatch()
    const [activityTab, setActivityTab] = useState('profile'); // profile, documents
    const [changePasswordModal, setChangePasswordModal] = useState(false);
    const [editProfileModal, setEditProfileModal] = useState(false);

    const partner = useSelector((e) => e.auth.partnerDetail)
    const partnerId = location.pathname.split('/')[3];
    const [affiliateURL, setAffiliateURL] = useState('https://superworks.com');
    const [searchOptions, setSearchOptions] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [inputValue, setInputValue] = useState("");

    useEffect(() => {
        if (window.location.hostname.includes('beta')) setAffiliateURL('https://beta.superworks.com')
    }, [window.location.hostname])

    useEffect(() => {
        dispatch(getPartner({user: partnerId}))
    }, [partnerId])

    const getData = () => {
        dispatch(getPartner({user: partnerId}))
    }

    const handleSearch = (val) => {
        setInputValue(val);
        if (val.length >= 3) {
            setIsSearching(true);
            dispatch(affiliateData({search: val, limit: 20, currentPage: 1}, (res) => {
                setIsSearching(false);
                const options = (res?.result || []).map(u => ({
                    label: `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || u?.email,
                    value: u?._id,
                    email: u?.email,
                    referralCode: u?.referralCode,
                }));
                setSearchOptions(options);
            }));
        } else {
            setSearchOptions([]);
        }
    };

    const onPartnerSelect = (option) => {
        if (option) {
            setInputValue("");
            setSearchOptions([]);
            setActivityTab('profile');
            history.push(`/affiliate/affiliate-user/${option.value}`);
        }
    };

    const handle = {
        tab: e => {
            setActivityTab(e);
        }
    }

    const copyLink = (link) => {
        copyToClipboard(`${affiliateURL}/?referralcode=${link || ''}`)
        notificationToast("success", "Copied", "Referral Code copied successfully.")
    }

    return (
        <React.Fragment>
            <div className="u_layout-storage">
                <Header text={`${`${partner?.firstName || ''} ${partner?.lastName || ''}`.trim() ? `Partners / ${`${partner?.firstName || ''} ${partner?.lastName || ''}`.trim()}` : 'Partners'}`} button={true} history={"/affiliate/affiliate-user"}/>
                <div className="u_bg-white u_bb-light u_flex u_p-10 u_content-between">
                    <div className="u_flex">
                        <div className="u_flex-align u_br-light">
                            <UAvatar
                                name={`${partner?.firstName || ''} ${partner?.lastName || ''}`}
                                width={40}
                                image={partner?.profileImage || ""}
                                s3Url={constant.S3_URL}
                                thumbor={getThumbor()}
                            />
                            <div className="u_mx-10">
                                <UPopup params={{className: "u_tooltip"}} desc={<span>Partner</span>}>
                                    <p className="u_font-16 u_color-title u_pb-4 u_text-bold">{`${partner?.firstName || ''} ${partner?.lastName || ''}`}</p>
                                </UPopup>
                                <UPopup params={{className: "u_tooltip"}} desc={<span>Referral Code</span>}>
                                    <p className="u_small-font u_task-name">{partner?.referralCode || '-'}</p>
                                </UPopup>
                            </div>
                            <Popup
                                trigger={
                                    <div className="u_rollover u_cp u_p-5 u_flex u_mr-10">
                                        <Icon.DownArrow size={18} fill={ICON_COLOR.u_icon_bg}/>
                                    </div>
                                }
                                position="bottom left"
                                on="click"
                                closeOnDocumentClick
                                mouseLeaveDelay={300}
                                mouseEnterDelay={0}
                                contentStyle={{padding: '0px', border: 'none', background: 'transparent'}}
                                arrow={false}
                            >
                                {(close) => (
                                    <div className="u_bg-white u_box-shadow u_br-4 u_p-10" style={{width: '300px', marginTop: '5px'}}>
                                        <Select
                                            options={searchOptions}
                                            onInputChange={handleSearch}
                                            onChange={(opt) => {
                                                onPartnerSelect(opt);
                                                if (opt) close();
                                            }}
                                            isLoading={isSearching}
                                            placeholder="Search partner..."
                                            isClearable
                                            autoFocus
                                            className="u_select"
                                            classNamePrefix="u_select"
                                            inputValue={inputValue}
                                            components={{
                                                Option: (props) => (
                                                    <components.Option {...props}>
                                                        <div className="u_search">
                                                            <p className="u_text-bold u_small-font u_pb-4">{props.data.label}</p>
                                                            {props.data.email && <p className="u_font-14 u_color-light u_pb-4">{props.data.email}</p>}
                                                            {props.data.referralCode && <p className="u_font-14 u_color-light">Referral Code: {props.data.referralCode}</p>}
                                                        </div>
                                                    </components.Option>
                                                ),
                                                SingleValue: () => null
                                            }}
                                        />
                                    </div>
                                )}
                            </Popup>
                        </div>

                        <UPopup params={{className: "u_tooltip"}} desc={<span>Email</span>}>
                            <div className="u_flex-align u_br-light">
                                <Icon.Mail className="u_ml-10" size={14} fill={ICON_COLOR.u_icon_bg}/>
                                <p className="u_small-font u_pl-5 u_mr-10">{partner?.email || '-'}</p>
                            </div>
                        </UPopup>
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Contact Number</span>}>
                            <div className="u_flex-align u_br-light">
                                <Icon.Mobile className="u_ml-10" size={14} fill={ICON_COLOR.u_icon_bg}/>
                                <p className="u_small-font u_pl-5 u_mr-10">{partner?.contactNumber || '-'}</p>
                            </div>
                        </UPopup>
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Company Name</span>}>
                            <div className="u_flex-align u_br-light">
                                <Icon.Bank className="u_ml-10" size={14} fill={ICON_COLOR.u_icon_bg}/>
                                <p className="u_small-font u_pl-5 u_mr-10">{partner?.companyName || '-'}</p>
                            </div>
                        </UPopup>
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Position</span>}>
                            <div className="u_flex-align u_br-light">
                                <Icon.BriefCase className="u_ml-10" size={14} fill={ICON_COLOR.u_icon_bg}/>
                                <p className="u_small-font u_pl-5 u_mr-10">{partner?.position || '-'}</p>
                            </div>
                        </UPopup>
                        <UPopup params={{className: "u_tooltip"}} desc={<span>Location</span>}>
                            <div className="u_flex-align">
                                <Icon.Location className="u_ml-10" size={14} fill={ICON_COLOR.u_icon_bg}/>
                                <p className="u_small-font u_pl-5 u_mr-10">{partner?.location || '-'}</p>
                            </div>
                        </UPopup>
                    </div>
                    {partner?.referralCode && (
                        <div className="u_flex-align u_mr-30">
                            <UPopup params={{className: "u_tooltip u_tooltip-full"}} desc={<span className="u_text-c">Copy Partner Link</span>}>
                                <span className="u_cp u_flex-align" onClick={() => copyLink(partner?.referralCode || '')}>
                                    <Icon.Copy fill={COLOR.u_blue} size={16}/>
                                    <span className="u_small-font u_color-blue u_pl-5">Copy Partner Link</span>
                                </span>
                            </UPopup>
                        </div>
                    )}
                </div>

                <div className="u_bg-white u_tab-container u_bb-light">
                    <a className={`u_cp ${activityTab === 'profile' ? 'active-tab' : ''}`} onClick={() => handle.tab('profile')}>Profile</a>
                    <a className={`u_cp ${activityTab === 'documents' ? 'active-tab' : ''}`} onClick={() => handle.tab('documents')}>Documents</a>
                    <a className={`u_cp ${activityTab === 'companies' ? 'active-tab' : ''}`} onClick={() => handle.tab('companies')}>Referred Companies</a>
                    <a className={`u_cp ${activityTab === 'inquiry' ? 'active-tab' : ''}`} onClick={() => handle.tab('inquiry')}>Inquiry</a>
                </div>

                {activityTab === 'profile' && <PartnerProfile
                    user={partner}
                    onEdit={() => setEditProfileModal(true)}
                    onChangePassword={() => setChangePasswordModal(true)}
                />}
                {activityTab === 'documents' && <DocumentList/>}
                {activityTab === 'companies' && <AffiliateCompany partnerId={partnerId}/>}
                {activityTab === 'inquiry' && <AffiliateInquiry partnerId={partnerId}/>}

                {changePasswordModal && <ChangePassword close={() => setChangePasswordModal(false)}/>}

                {editProfileModal && <EditProfile user={partner} onClose={(refetch) => {
                    setEditProfileModal(false);
                    if (refetch) getData();
                }}/>}
            </div>
        </React.Fragment>
    );
};

export default AffiliateUserDetails;
