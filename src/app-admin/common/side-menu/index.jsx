/**
 * =========================================================================================
 * Side Menu
 * =========================================================================================
 */

import React, {useEffect, useState} from 'react';
import {useHistory, useLocation, useRouteMatch} from 'react-router-dom';
import USideMenuSearch, {USideMenuEmpty, useSideMenuSearch} from 'ubs-framework/v2/USideMenu/search';

const SideMenu = (props) => {
    const {url} = useRouteMatch();
    const location = useLocation();

    const history = useHistory();
    const [active, setActive] = useState('company-details');
    const [innerRouteActive, setInnerRouteActive] = useState('department');

    const {search, setSearch, isSearching, visibleList, className: searchClassName, isSearchOpen, toggleSearchOpen} = useSideMenuSearch(props?.list, props?.searchable);

    useEffect(() => {
        const split = location.pathname.split('/');
        if (split[4]) {
            setActive(split[4])
            setInnerRouteActive(split[5])
        } else if (split[3]) {
            setActive(split[3])
            setInnerRouteActive(split[4])
        } else {
            setActive(split[2])
            setInnerRouteActive(split[3])
        }
        if (split[2] === "affiliate-user") setActive('affiliate-user')
    }, [location.pathname]);

    useEffect(() => {
        const split = location.pathname.split('/');
        let currentRoute = split[4] || split[3] || split[2];
        let currentInnerRoute = split[5] || split[4] || '';

        const currentMenu = props?.list?.find(item => item?.route === currentRoute);
        if (currentMenu?.inner_list) {
            const currentInnerAccess = currentMenu?.inner_list?.find(item => item?.route === currentInnerRoute)?.isAccess;
            if (!currentInnerRoute || !currentInnerAccess) {
                const firstAccessible = currentMenu?.inner_list?.find(item => item?.isAccess);
                if (firstAccessible) {
                    history.replace(`${url}/${currentRoute}/${firstAccessible.route}`);
                    return;
                }
            }
        }

        const canAccess = currentMenu?.isAccess;

        if (!canAccess) {
            const firstAllowed = props.list.find(item => item.isAccess);
            if (firstAllowed) {
                const path = firstAllowed.inner_list?.[0]
                    ? `${firstAllowed.route}/${firstAllowed.inner_list[0].route}`
                    : firstAllowed.route;
                history.replace(`${url}/${path}`);
                return;
            }
        }

        setActive(currentRoute);
        setInnerRouteActive(split[5] || split[4] || '');
    }, [location.pathname, props.list, history, url]);

    const menuChange = (param, e) => {
        if (param?.inner_list && toggleSearchOpen(param.route)) return;

        if (param?.inner_list) {
            history.push(`${url}/${param.route}/${param?.inner_list?.[0]?.route}`);
        } else {
            history.push(`${url}/${param.route}`);
        }
    };

    const menuInnerChange = (e, data, li) => {
        e.stopPropagation();
        const aaa = `${url}/${data.route}/${li.route}`

        history.push(aaa);
    }

    return (
        <React.Fragment>

            {/* Side Menu */}
            <ul className={`u_sidemenu ${searchClassName}`}>
                <USideMenuSearch searchable={props?.searchable} search={search} onSearch={setSearch} placeholder={props?.searchPlaceholder}/>
                <USideMenuEmpty isSearching={isSearching} visibleList={visibleList}/>
                {
                    visibleList?.map((data, i) => {
                        return (
                            <React.Fragment key={i}>
                                {
                                    data?.isAccess &&
                                    <li onClick={(e) => menuChange(data, e)}
                                        className={`${data?.inner_list ? 'u_sidemenu-has-list' : ''} ${data.route === active ? 'u_sidemenu-item-active' : ''} ${isSearchOpen(data?.route) || data.route === active ? 'u_sidemenu-item-open' : ''} ${data?.commentFlag ? 'u_unread' : ''}`}>
                                        <div className="u_sidemenu-item">
                                            <p>{data.name}</p>
                                        </div>

                                        {
                                            data?.inner_list &&
                                            <ul className="u_sidemenu-item-list">
                                                {
                                                    data?.inner_list?.map((inner_li, i) => {
                                                        return inner_li?.isAccess &&
                                                            <li key={i} className={`${innerRouteActive === inner_li.route ? 'u_sidemenu-item-list-active' : ''} u_cp`}
                                                                onClick={(e) => menuInnerChange(e, data, inner_li)}>{inner_li.name}</li>
                                                    })

                                                }
                                            </ul>
                                        }
                                    </li>
                                }
                            </React.Fragment>
                        )
                    })
                }
            </ul>

        </React.Fragment>
    );
};

export default SideMenu;
