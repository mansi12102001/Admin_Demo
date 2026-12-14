import {constant} from "./constant";

const S3_HOST_STYLE = /^https?:\/\/[^/]+\.s3[.-][^/]*amazonaws\.com\/(.+)$/i;
const S3_PATH_STYLE = /^https?:\/\/s3[.-][^/]*amazonaws\.com\/[^/]+\/(.+)$/i;

export const toFileUrl = (url) => {
    const value = String(url || "").trim();
    if (!value || /^(blob|data):/i.test(value)) return value;
    const key = (value.match(S3_HOST_STYLE) || value.match(S3_PATH_STYLE) || [])[1];
    if (key) return `${constant.S3_URL}${key}`;
    if (/^https?:\/\//i.test(value)) return value;
    return `${constant.S3_URL}${value.replace(/^\/+/, "")}`;
};
