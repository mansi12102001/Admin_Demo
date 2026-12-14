import React from 'react';
import UAvatar from "ubs-framework/v2/UAvatar";
import UPopup from "ubs-framework/v2/UPopup";
import {getName,getThumbor} from "ubs-framework/v2/common/function";

export const listTooltip = (users, s3_url) => {

    return (
        <div className="u_flex u_align-center">
            {
                users?.length ?
                    <>
                        <div className="u_flex-shrink">
                            <UAvatar
                                name={users?.[0]?.label || getName(users?.[0])}
                                width={28}
                                thumbor={getThumbor('32x32')}
                                image={users?.[0]?.profileImage}
                                s3Url={s3_url}
                            />
                        </div>
                        <span className="u_one-line u_table-one-line u_ml-5">
                            {users?.[0]?.label || getName(users?.[0])}
                        </span>
                        {
                            users?.length > 1 &&
                            <UPopup
                                params={{
                                    className: "u_tooltip u_tooltip_more",
                                    position: 'bottom right',
                                    on: ['click']
                                }}
                                desc={<div className="u_popover-more-text">
                                    <div className="u_popover-more-text-inner">
                                        {
                                            users?.slice(1).map((user, index) => (
                                                <div key={index} className={`u_flex u_align-center ${users?.slice(1)?.length - 1 === index ? '' : 'u_mb-10'}`}>
                                                    <div className="u_flex-shrink">
                                                        <UAvatar
                                                            name={user?.label || getName(user)}
                                                            width={28}
                                                            thumbor={getThumbor('32x32')}
                                                            image={user?.profileImage}
                                                            s3Url={s3_url}
                                                        />
                                                    </div>
                                                    <p className="u_ml-5">{user?.label || getName(user)}</p>
                                                </div>
                                            ))
                                        }
                                    </div>
                                </div>}
                            >
                                <span className="u_table-list-total u_cp">
                                    +{users?.length - 1}
                                </span>
                            </UPopup>
                        }
                    </>
                    : '-'
            }
        </div>
    );
};
