import {constant} from '../../../../common/constant';

export const withCdnUrl = (a) => (a?.key && constant?.S3_URL)
    ? {...a, url: `${constant.S3_URL}${constant.S3_URL.endsWith('/') ? '' : '/'}${a.key}`}
    : a;

export const TDS_STATUS = {
    PENDING: 1,
    PAID: 2,
    REJECTED: 3,
};

export const TDS_STATUS_OPTIONS = [
    {label: 'Pending', color: '#FFA700', value: TDS_STATUS.PENDING},
    {label: 'Paid', color: '#60B158', value: TDS_STATUS.PAID},
    {label: 'Rejected', color: '#FF6961', value: TDS_STATUS.REJECTED},
];

export const TDS_PAYOUT_MODE_LABEL = {
    1: 'Manual (Bank Transfer)',
    2: 'Razorpay',
};

export const TDS_ACTOR = { CLIENT: 1, ADMIN: 2 };
