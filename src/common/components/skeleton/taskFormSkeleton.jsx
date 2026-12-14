import React from 'react';

const TaskFormSkeleton = React.memo(props => {
    return (
        <React.Fragment>
            <div className="u_skeleton">
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
                <div className="u_h-45 u_mb-15 u_loading"/>
            </div>
        </React.Fragment>
    );
});
export default TaskFormSkeleton;
