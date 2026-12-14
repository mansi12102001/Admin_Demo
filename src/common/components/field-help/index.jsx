import React from 'react';
import PropTypes from 'prop-types';
import UPopup from "ubs-framework/v2/UPopup";
import { COLOR } from "ubs-framework/v2/common/constant";
import * as Icon from "ubs-icons";

/**
 * Info (i) tooltip that sits BESIDE a field (config/invoice logo-tooltip idiom).
 * Never put this inside a UInput `label` - the framework colors the whole label
 * red when the label contains a nested element (asterisk styling rule).
 * Usage:
 *   <div className="u_flex u_align-center u_gap-4">
 *       <div className="u_flex-1"><UInput ...>...</UInput></div>
 *       <FieldHelp desc={<span>Explanation...</span>} />
 *   </div>
 */
const FieldHelp = React.memo(({ desc, inModal, className }) => (
    <UPopup inModal={inModal} params={{ className: "u_tooltip" }} desc={desc}>
        <span className={`u_rollover u_cp u_flex ${className || ''}`}>
            <Icon.InfoTooltip fill={COLOR.u_icon_bg} size={18} />
        </span>
    </UPopup>
));

FieldHelp.propTypes = {
    desc: PropTypes.node.isRequired,
    inModal: PropTypes.bool,
    className: PropTypes.string,
};

FieldHelp.defaultProps = {
    inModal: false,
    className: '',
};

export default FieldHelp;
