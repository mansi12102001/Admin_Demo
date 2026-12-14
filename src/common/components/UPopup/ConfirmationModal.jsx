import React from 'react';
import useEscKey from "ubs-framework/v2/hooks/useEscKey";
import * as Icon from 'ubs-icons';
import {COLOR} from "../../constant";

const ConfirmationModal = (props) => {
    useEscKey(() => {
        props?.close();
    });

    return (
        <React.Fragment>
            <div className={`u_modal u_confirmation-modal`}>
                <div className="u_modal-overlay"/>
                <div
                    className={`u_modal-content u_bg-white u_relative u_backInDown u_animate ${props?.open ? 'active' : ''}`}>
                    {props?.header && <div className="u_confirmation-header">
                        <div className="u_flex u_align-center u_content-between">
                            <h3>{props?.header}</h3>
                            <span className="u_cp u_color-blue u_blue-bgicon" onClick={props?.close}><Icon.Close size={14} fill={COLOR.u_blue}/></span>
                        </div>
                    </div>}
                    <div className="u_confirmation-body">
                        {props?.icon && <div className="u_mb-20">{props?.icon}</div>}

                        <h3 className="u_mb-15 u_t-center">{props?.title}</h3>
                        <p className="u_t-center u_mb-15 ">{props?.description} {props?.name && (<strong>{props?.name} ?</strong>)} </p>
                        {props?.error && <p className="u_t-center u_mb-15 u_error">{props?.error}</p>}
                        {props?.conMsg}

                        {props?.input}
                    </div>

                    <div className="u_confirmation-footer">
                        <div className="u_flex u_align-center u_content-between">
                            <button className="u_btn u_btn__gray"
                                    onClick={props.close}>{props?.cancleButtonTitle ? props?.cancleButtonTitle : 'Cancel'}</button>
                            {props.confirmationButton}

                        </div>
                    </div>

                </div>
            </div>
        </React.Fragment>
    )
}

ConfirmationModal.propTypes = {};

export default ConfirmationModal;
