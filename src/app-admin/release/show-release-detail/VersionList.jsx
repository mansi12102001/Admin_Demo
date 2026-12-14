import React, {useCallback, useState} from 'react';
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import {useDispatch, useSelector} from "react-redux";
import {notificationToast} from "ubs-framework/v2/common/function";
import UPopup from "ubs-framework/v2/UPopup";
import * as Icon from "ubs-icons"
import {DragDropContext, Draggable, Droppable} from "react-beautiful-dnd";
import useUAlert from "ubs-framework/v2/UAlert";
import {deleteRelease, getReleaseList, moveRelease} from "../../../store/action/release";
import AddVersion from "./AddVersion";
import {useParams} from "react-router-dom"
import NoDataFound from "ubs-framework/v2/no-data-found";
import TaskFormSkeleton from "../../../common/components/skeleton/taskFormSkeleton";
import useUAC from "ubs-framework/v2/hooks/useUAC";

const grid = 1;
const getListStyle = isDraggingOver => ({
    background: isDraggingOver ? "#f5f6f7" : "#f5f6f7",
    padding: grid,
    width: 250
});
const getItemStyle = (isDragging, draggableStyle) => ({
    // some basic styles to make the items look a bit nicer
    userSelect: "none",
    padding: grid * 2,
    margin: `0 0 ${grid}px 0`,

    // change background colour if dragging
    background: isDragging ? "lightgreen" : "grey",


    // styles we need to apply on draggables
    ...draggableStyle
});
const reorder = (list, startIndex, endIndex) => {
    const result = Array.from(list);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    return result;
};

const VersionList = React.memo(() => {
    const dispatch = useDispatch()
    const {id} = useParams()
    const _N_PR = useUAC("newRelease", "productReleases")
    const _RD = useSelector((e) => e.auth.releaseData)
    const _RS = useSelector((e) => e.auth.releaseData?.statusCode)
    const [openModal, setOpenModal] = useState({
        open: false,
        data: {}
    });
    const editVersion = (data) => {
        setOpenModal({open: true, data})
    }
    const onDragEnd = (result) => {
        const {source, destination} = result;
        if (!destination) {
            return;
        }
        const ssi = +source?.index;
        const dsi = +destination?.index
        if (ssi !== dsi) {
            const items = reorder(_RD?.release, ssi, dsi);
            const finalList = []
            items.map((data, index) => {
                finalList.push({...data, id: data._id, sortOrder: index + 1})
            })
            dispatch(moveRelease(finalList, res => {
                if (res?.statusCode === 200) {
                }
            }))
            dispatch({type: "RELEASE_DATA", payload: {release: items}})
        }

    }
    return (
        <React.Fragment>
            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_draggable-table u_flex u_align-center u_content-between">
                        {/*<span className="u_pl-25"/>*/}
                        <h2>Title</h2>
                        <h2>Type</h2>
                        <h2>Description</h2>
                        {( _N_PR?.update || _N_PR?.delete ) && <h2>Action</h2>}
                    </div>
                    <DragDropContext onDragEnd={onDragEnd} style={{display: "flex"}}>
                        < Droppable droppableId={`${0}`} type="section" key={0}>
                            {(provided, snapshot) => (
                                <div {...provided.droppableProps}
                                     ref={provided.innerRef}
                                     style={getListStyle(snapshot.isDraggingOver)}
                                     className="u_droppable"
                                >
                                    {_RD?.release?.map((data, index) =>
                                        <Draggable draggableId={`${data._id}`} index={index}
                                                   key={data._id}>
                                            {(provided, snapshot) => (
                                                <div
                                                    ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                                                    style={getItemStyle(snapshot.isDragging, provided.draggableProps.style)}
                                                    className="u_draggable">
                                                    <Version key={data._id}
                                                             title={data?.title} type={data?.type}
                                                             description={data?.description}
                                                             _id={data._id} index={index}
                                                             onEdit={() => editVersion(data)}/>
                                                </div>)}
                                        </Draggable>
                                    )}
                                    {provided.placeholder}
                                </div>)}
                        </Droppable>
                    </DragDropContext>
                    <AddVersion edit={openModal?.data} openModal={openModal?.open} onClose={() => {
                        setOpenModal({data: {}, open: false})
                    }}/>
                    {_RD?.release?.length === 0 && <NoDataFound/>}
                    {_RS !== 200 && <TaskFormSkeleton/>}
                </UCustomScrollBar>
            </div>

        </React.Fragment>
    );
});

const Version = React.memo((props) => {
    const {id} = useParams()
    const alert = useUAlert();
    const dispatch = useDispatch()
    const _N_PR = useUAC("newRelease", "productReleases")
    const editData = useCallback(e => {
        e.stopPropagation();
        props?.onEdit()
    }, [props])
    const sendParams = () => {
        const params = {
            "id": id,
            "isActivated": "active"
        }
        dispatch(getReleaseList(params, res => {
        }))
    }
    const deleteData = useCallback(e => {
        e.stopPropagation();
        alert.show({
            title: `Are you sure?`,
            description: `<h6>Are you sure you want to delete this release?</h6>`,
            icon: <span className="u_icon u_red-bgicon u_m-auto">
                <Icon.Delete fill="#FF6961" size={30}/>
            </span>,
            onSubmit: () => {
                dispatch(deleteRelease({id: props?._id}, res => {
                    if (res?.statusCode === 200) {
                        notificationToast("success", "Deleted", "Release detelted successfully.")
                        sendParams()
                    }
                }))
            }
        })
    }, [props?._id])
    return <React.Fragment>
        <div className="u_draggable-body u_flex u_align-center u_content-between">
            <span className="u_threedot u_flex"><Icon.ThreeDotsVertical size={16} fill="#4E525F"/></span>
            <p>{props?.title}</p>
            <p>{props?.type}</p>
            <p className="u_ws-initial u_w-30"><span className="u_two-line">{props?.description}</span></p>
            {( _N_PR?.update || _N_PR?.delete ) && <p>
                <div className="u_draggable-body-btn">
                    <span className="u_more-menu">
                        <Icon.HorizontalMenu size={20} fill="#4E525F"/>
                    </span>
                    <div className="u_more-menu-btn">
                        {_N_PR?.update  && <UPopup
                            params={{className: "u_tooltip"}}
                            desc={<span>Edit</span>}>
                            <span className="u_icon-rollover u_cp u_ml-5"
                                  onClick={editData}><Icon.Edit
                                size={16}
                                fill="#007AFF"/></span>
                        </UPopup>}
                        {_N_PR?.delete && <UPopup
                            params={{className: "u_tooltip"}}
                            desc={<span>Delete</span>}>
                            <span className="u_icon-rollover u_cp u_ml-5" onClick={deleteData}>
                                <Icon.Delete
                                    size={16} fill="#007AFF"/>
                            </span>
                        </UPopup>}
                    </div>
                </div>
            </p>}
        </div>
    </React.Fragment>
})
export default VersionList;
