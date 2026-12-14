/**
 * =========================================================================================
 * Component - Employee Select Filter
 * =========================================================================================
 *
 **/

import React, {useEffect, useState} from 'react';

import Select from 'react-select';
import useDebouncedEffect from 'use-debounced-effect';

import {LIMIT} from "ubs-framework/v2/common/constant";
import { useDispatch } from 'react-redux';
import { getSearchedOrganization } from '../../../store/action/organization';

const CompanySelect = ({
                           change = () => {
                           }, company = '', requestData = {}, params = {}
                       }) => {


    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState(company);
    const [companyListOption, setCompanyListOption] = useState([]);
    const [allValues, setAllValues] = useState({
        searchEmpText: ''
    });

    useEffect(() => {
        setSelectedCompany(company);
    }, [company]);

    useDebouncedEffect(() => {
        if (allValues?.searchEmpText?.length >= LIMIT.SEARCH_CHARACTER) {
            let params = {search: allValues?.searchEmpText, ...requestData}
            dispatch(getSearchedOrganization(params, (res) => {
                if (res?.statusCode !== 200) return;
                const options = res?.list?.map((e) => ({
                    label: e?.company,
                    orgId: e?.orgId,
                    value: e?._id
                })) || [];
                setCompanyListOption(options);
            }));
            
        } else setCompanyListOption([]);
    }, LIMIT.DE_BOUNCING_TIME_OUT, [allValues?.searchEmpText]);

    const searchEmployee = value => {
        setAllValues({...allValues, searchEmpText: value});
        setLoading(true)
    }

    const optionChange = (option) => {
        setSelectedCompany(option);
        change(option);
    }

    return (
        <React.Fragment>
            <Select
                name="company"
                isClearable={true}
                className="u_input-select-inner"
                classNamePrefix="u_select"
                value={selectedCompany}
                onInputChange={searchEmployee}
                onChange={optionChange}
                placement={params?.placement || ''}
                options={companyListOption}
                filterOption={option => option}
                noOptionsMessage={() => allValues?.searchEmpText?.length < 3 ? `Type three character to search company.` : loading ? 'Loading...' : 'No Record Found'}
                defaultOptions={companyListOption}
                menuPlacement={'auto'}
                menuPosition="fixed"
                onKeyDown={e => {
                    if ((e.keyCode === 32 || e.keyCode === 8 || e.keyCode === 9) && !e.target.value) e.preventDefault();
                }}
                {...params}
            />
        </React.Fragment>
    )
}

export default CompanySelect;