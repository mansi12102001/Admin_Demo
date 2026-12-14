// Resolves user-id index lists from the daily S3 store. Keep shape in sync with the cron writer.
export function createBillingDailyReader(data) {
    const empty = () => [];
    if (!data || !data.dict || !data.index) {
        return {
            getCounts: () => (data?.counts || {}),
            getTotalUsers: empty,
            getProductUsers: empty,
            getCompanyUsers: empty,
            getCompanyProductUsers: empty,
        };
    }

    const users = data.dict.users || [];
    const companies = data.dict.companies || [];

    const companyKeyMap = new Map();
    for (let i = 0; i < companies.length; i++) {
        companyKeyMap.set(companies[i], String(i));
    }

    // Filter falsy — undefined indices would 500 the drill resolve call via Joi rejection.
    function resolveUserIds(indexes = []) {
        const result = [];
        for (let i = 0; i < indexes.length; i++) {
            const uid = users[indexes[i]];
            if (uid) result.push(uid);
        }
        return result;
    }

    function getCompanyKey(companyId) {
        return companyKeyMap.get(companyId) || null;
    }

    return {
        getCounts() {
            return data.counts;
        },
        getTotalUsers(status = "all") {
            return resolveUserIds(data.index.total?.[status] || []);
        },
        getProductUsers(product, status = "all") {
            return resolveUserIds(data.index.byProduct?.[product]?.[status] || []);
        },
        getCompanyUsers(companyId, status = "all") {
            const companyKey = getCompanyKey(companyId);
            if (!companyKey) return [];
            return resolveUserIds(data.index.bySubCompany?.[companyKey]?.[status] || []);
        },
        getCompanyProductUsers(companyId, product, status = "all") {
            const companyKey = getCompanyKey(companyId);
            if (!companyKey) return [];
            return resolveUserIds(
                data.index.bySubCompany?.[companyKey]?.byProduct?.[product]?.[status] || []
            );
        },

    };
}

// Monthly store shape: { monthlyUnique: { dict: { users: [...] }, total: { active: [idx, ...] } } }.
export function getMonthlyUniqueUsers(store, status = "active") {
    const dict = store?.monthlyUnique?.dict;
    const indexes = store?.monthlyUnique?.total?.[status];
    if (!dict?.users || !Array.isArray(indexes)) return [];
    return indexes.map(i => dict.users[i]).filter(Boolean);
}

export function getMonthlyUniqueByProduct(store, product, status = "active") {
    const dict = store?.monthlyUnique?.dict;
    const indexes = store?.monthlyUnique?.byProduct?.[product]?.[status];
    if (!dict?.users || !Array.isArray(indexes)) return [];
    return indexes.map(i => dict.users[i]).filter(Boolean);
}

// bySubCompany shape: Array<{ companyId, <status>[idx]..., byProduct }>.
export function getMonthlyUniqueBySubCompany(store, subCompanyId, status = "active") {
    const dict = store?.monthlyUnique?.dict;
    const list = store?.monthlyUnique?.bySubCompany;
    if (!dict?.users || !Array.isArray(list) || !subCompanyId) return [];
    const entry = list.find(e => e?.companyId === subCompanyId);
    if (!entry) return [];
    const indexes = entry[status];
    if (!Array.isArray(indexes)) return [];
    return indexes.map(i => dict.users[i]).filter(Boolean);
}

export function getMonthlyUniqueBySubCompanyProduct(store, subCompanyId, product, status = "active") {
    const dict = store?.monthlyUnique?.dict;
    const list = store?.monthlyUnique?.bySubCompany;
    if (!dict?.users || !Array.isArray(list) || !subCompanyId) return [];
    const entry = list.find(e => e?.companyId === subCompanyId);
    if (!entry) return [];
    const indexes = entry?.byProduct?.[product]?.[status];
    if (!Array.isArray(indexes)) return [];
    return indexes.map(i => dict.users[i]).filter(Boolean);
}

export function getMonthChurnUsers(store, kind, {subCompanyId = '', product = ''} = {}) {
    const isJoin = kind === 'joiners';
    if (Array.isArray(store?.monthJoinedUsers) && Array.isArray(store?.monthLeftUsers)) {
        if (subCompanyId) {
            const map = isJoin ? store.monthJoinedUsersBySubCompany : store.monthLeftUsersBySubCompany;
            return {users: Array.isArray(map?.[subCompanyId]) ? map[subCompanyId] : [], source: 'month'};
        }
        if (product) {
            const map = isJoin ? store.monthJoinedUsersByProduct : store.monthLeftUsersByProduct;
            return {users: Array.isArray(map?.[product]) ? map[product] : [], source: 'month'};
        }
        return {users: isJoin ? store.monthJoinedUsers : store.monthLeftUsers, source: 'month'};
    }
    const rootKey = isJoin ? 'addedUsers' : 'removedUsers';
    if (!Array.isArray(store?.[rootKey])) return {users: [], source: 'missing'};
    if (subCompanyId) {
        const map = isJoin ? store.addedUsersBySubCompany : store.removedUsersBySubCompany;
        return {users: Array.isArray(map?.[subCompanyId]) ? map[subCompanyId] : [], source: 'bookend'};
    }
    if (product) {
        const map = isJoin ? store.addedUsersByProduct : store.removedUsersByProduct;
        return {users: Array.isArray(map?.[product]) ? map[product] : [], source: 'bookend'};
    }
    return {users: store[rootKey], source: 'bookend'};
}

// Parent-residue users = total[status] − union of every bySubCompany[i][status].
// Powers the "Parent Company" row drill on the Legal Entity tab.
export function getMonthlyParentResidueUsers(store, status = "active") {
    const dict = store?.monthlyUnique?.dict;
    const totalIndexes = store?.monthlyUnique?.total?.[status];
    if (!dict?.users || !Array.isArray(totalIndexes)) return [];
    const list = Array.isArray(store?.monthlyUnique?.bySubCompany) ? store.monthlyUnique.bySubCompany : [];
    const entityUserIds = new Set();
    for (const entry of list) {
        const indexes = entry?.[status];
        if (!Array.isArray(indexes)) continue;
        for (const idx of indexes) {
            const uid = dict.users[idx];
            if (uid) entityUserIds.add(uid);
        }
    }
    const out = [];
    for (const idx of totalIndexes) {
        const uid = dict.users[idx];
        if (uid && !entityUserIds.has(uid)) out.push(uid);
    }
    return out;
}
