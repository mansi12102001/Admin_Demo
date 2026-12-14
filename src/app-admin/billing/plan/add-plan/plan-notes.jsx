import moment from 'moment';
import React from 'react'
import UAvatar from "ubs-framework/v2/UAvatar";
import {COLOR} from 'ubs-framework/v2/common/constant'
import * as Icon from 'ubs-icons'

const ViewPlanNotes = ({ data, handleClose }) => {
    const notes = Array.isArray(data) ? data : (typeof data === "string" ? data.split(",") : []);
    return (
        <React.Fragment>
            <div className='u_notes'>
                <div className="u_modal-overlay" />
                <div className='u_side-modal-notes'>
                    <div className="u_side-modal-header u_flex u_align-center u_content-between" id="u_side-modal-header">
                        <div className="u_task-header-left">
                            <h6 className="u_one-line u_task-darkname">Notes</h6>
                        </div>
                        <div className="u_task-header-right u_flex u_align-center">
                            <div className="u_cp u_color-blue u_blue-bgicon" onClick={()=>handleClose(false)}>
                                <Icon.Close size={14} fill={COLOR.u_blue} />
                            </div>
                        </div>
                    </div>
                    <div className='u_notes_main' style={{marginTop:'10px'}}>
                        {notes?.length ? notes.map((d, i) =>
                            <div className='u_notes_card' key={i}>
                                <div className='u_notes_card_header'>
                                    <div className='header_label'>
                                        <UAvatar name={typeof d === "string" ? d.trim().charAt(0).toUpperCase() : d.firstName?.toUpperCase()} width='28'/>
                                        <label>{typeof d === "string" ? d.trim() : `${d.firstName} ${d.lastName}`}</label>
                                    </div>
                                    <div className='header_menu'>{typeof d !== "string" &&
                                        <label>{moment(d.updatedAt).fromNow()}</label>}
                                    </div>
                                </div>
                                <div className='u_notes_card_desc'>
                                    <p>{typeof d === "string" ? d.trim() : d.note}</p>
                                </div>
                            </div>
                        ): null}
                    </div>
                </div>
            </div>
        </React.Fragment>
    )
}

export default ViewPlanNotes