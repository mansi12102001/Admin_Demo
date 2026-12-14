import React from 'react';
import {useSelector} from "react-redux";

const Error403 = () => {
    const _UR = useSelector((e) => e.auth.uacRole)
    return (
        <React.Fragment>
            {<React.Fragment>
                <div className="u_error-page u_error-page-404">
                    <div className="u_error-page-desc u_mb-30">
                        <img src="/images/error_403.svg" alt="OOPS! PAGE NOT FOUND"/>
                        <h2 className={'u_pastelred'}>Access Forbidden</h2>
                    </div>
                    {/*<div className="u_ib">*/}
                    {/*    <Link className="u_error-page-link u_btn u_btn__smallBtn u_btn__blue" to={``}>Go to Dashboard</Link>*/}
                    {/*</div>*/}
                </div>
            </React.Fragment>}
        </React.Fragment>
    );
};

export default Error403;
