import React from 'react';
import UInput from "ubs-framework/v2/UInput";

const Commonreadonly = (props) => {
    return (
        <div className="u_col-4">
            <UInput className="u_mb-20" label={`${props.label}`} hasError={false}>
                <input value={`${props.value ?? "-"}`} name="" placeholder=" " readOnly className="u_login-input" disabled={true}/>
            </UInput>
        </div>
    );
};

export default Commonreadonly;