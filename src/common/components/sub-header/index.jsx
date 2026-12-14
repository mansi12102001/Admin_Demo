import React from 'react';

const SubHeader = (props) => {
    return (
        <React.Fragment>
            <div className="u_header-filters-title u_flex">
                <h5 className={`u_flex u_align-center ${props?.text2 ? "u_border-right" : ""}`}>
                    <strong>{props?.text}</strong>
                </h5>
                {props?.text2 && <h4>{props?.text2}</h4>}
            </div>
        </React.Fragment>
    );
};

export default SubHeader;
