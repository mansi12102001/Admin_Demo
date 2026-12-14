import React from 'react';
import * as Icon from 'ubs-icons';
import UPopup from "ubs-framework/v2/UPopup";
import UTags from "ubs-framework/v2/UTags";
import { COLOR, NOTE_CATEGORY, NOTE_CATEGORY_TAG } from "../../../../../common/constant";
import UNoDataFound from 'ubs-framework/v2/UErrorPages/UNoDataFound';
import UAvatar from "ubs-framework/v2/UAvatar";
import UEditor from '../../../../../common/components/editor/UEditor';
import moment from "moment/moment";
import InlineNoteEditor from './InlineNoteEditor';
import {useSelector} from "react-redux";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const NotesFeed = ({ notes, dataLoading, onTogglePin, onEdit, onView, onDelete, orgId, onNoteAdded, editProps, onCancelEdit }) => {

    const _AUD = useSelector(e => e.auth.adminUserData)
    const _UD = useSelector(e => e.auth.userDetail);
    const _C_CN = useUAC("companyOverview", "notes")
    // Check if note is editable (within 24 hours of creation)
    const isNoteEditable = (note) => {
        const createdAt = moment(note?.createdAt);
        const now = moment();
        const hoursDiff = now.diff(createdAt, 'hours');
        return hoursDiff < 24;
    };
    const isActive = _AUD?.organizations?.find(item=>item?.email === _UD?.email)
    return (
        <div className="u_flex u_flex-col u_h-full">
            {/* Notes List - Scrollable */}
            <div className="u_flex-1 u_overflow-y-auto u_p-15">
                {notes && notes.length > 0 ? (
                    <div className="u_notes-grid">
                        {notes?.map((data, index) => (
                            <div key={data.note_id || index} className={`u_bg-white u_p-15 u_mb-15 u_radius-8 u_b-light`}>
                                {/* Note Header */}
                                <div className="u_flex u_content-between u_align-center u_mb-10 u_bb-light u_pb-10">
                                    <div className="u_flex u_align-center">
                                        <UAvatar name={data.firstName?.toUpperCase() || 'U'} width={36} />
                                        <div className="u_ml-10 ">
                                            <p className="u_small-font u_color-font u_pb-5">
                                                {data?.edited ? "Updated By" : "Added By"} {data.firstName} {data.lastName}
                                            </p>
                                            <p className="u_small-font u_color-font">
                                                {moment(data?.edited ? data?.updatedAt : data?.createdAt).format('DD/MM/YYYY hh:mm A')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="u_flex u_align-center">
                                        <UPopup params={{ className: "u_tooltip" }} desc={<span>{data.isPinned ? "Unpin Note" : "Pin Note"}</span>}>
                                            <div className="u_cp u_mr-8" onClick={() => onTogglePin(data)}>
                                                {data.isPinned ? <Icon.Pin fill='#007aff' size={14} /> :
                                                    <Icon.UnPin fill={COLOR.u_icon_bg} size={14} />}
                                            </div>
                                        </UPopup>
                                        {data.files?.length > 0 && (
                                            <UPopup params={{ className: "u_tooltip" }} desc={<span>View Attachment</span>}>
                                                <div className="u_flex u_align-center u_mr-8 u_cp" onClick={() => onView(data)}>
                                                    <Icon.Attachment fill={COLOR.u_icon_bg} size={14} />
                                                    <span className="u_small-font u_color-font u_ml-5">{data.files.length}</span>
                                                </div>
                                            </UPopup>
                                        )}
                                        {(isActive?._id === data?.userId && _C_CN?.update) && <UPopup params={{ className: "u_tooltip" }} desc={<span>{isNoteEditable(data) ? "Edit Note" : "Cannot edit after 24 hours"}</span>}>
                                            <div className={isNoteEditable(data) ? "u_cp" : "u_cp u_opacity-50"}
                                                onClick={() => isNoteEditable(data) && onEdit(data)}
                                                style={{ cursor: isNoteEditable(data) ? 'pointer' : 'not-allowed' }}
                                            >
                                                <Icon.Edit fill={isNoteEditable(data) ? COLOR.u_icon_bg : '#ccc'} size={14} />
                                            </div>
                                        </UPopup>}
                                    </div>
                                </div>

                                {/* Note Content */}

                                <div className="u_note-content u_cp">
                                    <UEditor
                                        id={`note-${data.note_id}`}
                                        content={data?.note}
                                        enabled={false}
                                        hideToolbar={true}
                                        mentionList={[]}
                                        showCharCount={false}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="u_t-center u_mt-50">
                        <UNoDataFound
                            image="/images/no-data-found.svg"
                            message="No notes available"
                        />
                    </div>
                )}
            </div>

            {/* Inline Editor - Fixed at bottom */}
            {_C_CN?.create && <InlineNoteEditor orgId={orgId} onNoteAdded={onNoteAdded} editProps={editProps} onCancelEdit={onCancelEdit}/>}
        </div>
    );
};

export default NotesFeed;
