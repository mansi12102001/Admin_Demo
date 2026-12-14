import React from 'react';
import Select from "react-select";
import UInput from "ubs-framework/v2/UInput";
import UTags from "ubs-framework/v2/UTags";
import { COLOR } from "ubs-framework/v2/common/constant";
import { portalMenu } from "./sections/common";

const COMPANY_KEY = "company";

const EntitySwitcher = ({ profiles, selected, onSelect, disabled }) => {
    const options = profiles.map(p => ({ value: p.subCompanyId || COMPANY_KEY, id: p.subCompanyId, setUp: p.setUp, label: `${p.name} (${p.setUp ? "Set up" : "Not set up"})` }));
    const current = options.find(o => o.value === (selected || COMPANY_KEY)) || null;
    const entities = profiles.filter(p => p.subCompanyId);
    const setUpCount = entities.filter(p => p.setUp).length;

    return (
        <div>
            <div className="u_flex u_align-center u_gap-10">
                <div className={`u_flex-1 ${disabled ? "u_disable" : ""}`}>
                    <UInput label="Billing profile" select selectValue={current}>
                        <Select
                            className="u_input-select-inner"
                            classNamePrefix="u_select"
                            {...portalMenu()}
                            options={options}
                            placeholder=" "
                            value={current}
                            isDisabled={disabled}
                            onChange={e => e && onSelect(e.id)}
                        />
                    </UInput>
                </div>
                {current && <UTags className="u_ib" color={current.setUp ? COLOR.u_green : COLOR.u_font} title={current.setUp ? "Set up" : "Not set up"} />}
            </div>
            <div className="u_font-12 u_color-font u_mt-5">
                {`${entities.length} legal ${entities.length === 1 ? "entity" : "entities"}: ${setUpCount} set up, ${entities.length - setUpCount} not set up`}
            </div>
        </div>
    );
};

export default EntitySwitcher;
