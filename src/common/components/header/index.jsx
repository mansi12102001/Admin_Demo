/**
 * Header
 */

import React from 'react'
import * as Icon from 'ubs-icons';
import {useHistory} from "react-router-dom"
import UPopup from "ubs-framework/v2/UPopup";
import {isMobileDevice} from "ubs-framework/v2/common/function";
import {COLOR} from "../../constant";
import {useSidebarCollapse} from "../../sidebar-context";
import {DownloadIcon, useDownloads} from "../../downloads";

const Header = (props) => {
    const history = useHistory();
    const sidebar = useSidebarCollapse();
    const downloads = useDownloads();

    return (
        <div className={`u_project-header u_flex u_align-center u_content-between`} id="u_project-header">
            <div className="u_flex u_align-center u_header-breadcrumb">
                {sidebar && (
                    <UPopup
                        params={{className: "u_tooltip", disabled: isMobileDevice()}}
                        desc={<span>{sidebar.collapsed ? 'Expand menu' : 'Collapse menu'}</span>}
                    >
                        <button
                            type="button"
                            className={`u_sidebar-collapse-btn ${sidebar.collapsed ? 'u_sidebar-collapse-btn__flip' : ''}`}
                            onClick={sidebar.toggle}
                            aria-label={sidebar.collapsed ? 'Expand menu' : 'Collapse menu'}
                            aria-expanded={!sidebar.collapsed}
                        >
                            <Icon.SidebarCollapse size={17} stroke={COLOR.u_icon_bg}/>
                        </button>
                    </UPopup>
                )}
                {props?.button && <span onClick={() => props?.history ? history.push(props.history) : history.goBack()}
                                        className="u_icon-rollover u_header-breadcrumb-arrow u_mr-10 u_cp"><Icon.RightArrow size={16} fill={COLOR.u_icon_bg}/></span>}
                <ul className="u_flex u_align-center u_flex-shrink">
                    <li>{props?.text}</li>
                </ul>
            </div>
            {downloads?.showDownloadIcon ? <div className="u_flex u_align-center u_content-end">{props?.filter}<DownloadIcon/></div> : props?.filter}
        </div>
    )
}

export default Header
