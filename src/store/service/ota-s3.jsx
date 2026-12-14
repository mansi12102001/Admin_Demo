import {DeleteObjectsCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import {
    OTA_ALL_CHANNELS as CHANNELS,
    OTA_DEFAULT_REGION as DEFAULT_REGION,
    OTA_LIMITS,
    OTA_PLATFORMS as PLATFORMS,
    OTA_REGEX,
    OTA_RELEASE_FIELDS as FIELDS,
} from '../../common/constant';

const IS_LIVE = window.location.href.includes('.superworks.com');
const STORAGE = IS_LIVE
    ? {bucket: 'applications.superworks.com', root: 'mobile-ota', publicUrl: 'https://s3.ap-south-1.amazonaws.com/applications.superworks.com'}
    : {bucket: 'files.superworks.app', root: 'mobile-ota-test', publicUrl: 'https://files.superworks.app'};
const BUCKET = STORAGE.bucket;
const appFolder = (id) => `${STORAGE.root}/${id}`;
const {notes: MAX_NOTES, noteLength: MAX_NOTE_LENGTH, title: MAX_TITLE, message: MAX_MESSAGE} = OTA_LIMITS;
const {semver: SEMVER, storeUrl: STORE_URL} = OTA_REGEX;

const APPS = [
    {
        id: 'hrms',
        name: 'HRMS',
        prefix: appFolder('hrms'),
        platforms: ['android', 'ios'],
        appVersions: {android: ['1.0.40'], ios: ['1.0.40']},
        publish: ['npm run stg   # or: npm run live', 'npm run ota:android   # Android', 'npm run ota:ios       # iOS'],
        cliConfig: 'hrms-ota/code-push.config.ts',
        storeUrls: {
            android: 'https://play.google.com/store/apps/details?id=com.superworks.hrms',
            ios: 'https://apps.apple.com/in/app/super-hrms-2-0/id6759592851',
        },
    },
];

let credentials = null;
let client = null;

export const setOtaAwsCredentials = (value) => {
    const accessKeyId = value?.accessKeyId || value?.AWS_ACCESS_KEY_ID;
    const secretAccessKey = value?.secretAccessKey || value?.AWS_SECRET_ACCESS_KEY;
    const region = value?.region || value?.AWS_REGION || DEFAULT_REGION;
    credentials = accessKeyId && secretAccessKey ? {accessKeyId, secretAccessKey, region} : null;
    client = null;
};

const fail = (status, message) => Object.assign(new Error(message), {status});

const s3 = () => {
    if (!credentials) throw fail(503, 'No AWS keys: user/me returned no awsCredentials. Log in again or check the user/me response.');
    if (!client) {
        client = new S3Client({
            region: credentials.region,
            forcePathStyle: true,
            credentials: {accessKeyId: credentials.accessKeyId, secretAccessKey: credentials.secretAccessKey},
        });
    }
    return client;
};

const toSemver = (version = '') => {
    const parts = String(version).trim().split('.');
    while (parts.length < 3) parts.push('0');
    return parts.slice(0, 3).join('.');
};

const appNameOf = (prefix) => prefix.slice(prefix.lastIndexOf('/') + 1);

const keyFromUrl = (url) => {
    if (typeof url !== 'string' || url === '') return undefined;
    try {
        const parsed = new URL(url);
        const key = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
        if (parsed.hostname === BUCKET || parsed.hostname.startsWith(`${BUCKET}.`)) return key;
        return key.startsWith(`${BUCKET}/`) ? key.slice(BUCKET.length + 1) : undefined;
    } catch {
        return undefined;
    }
};

const s3Status = (error) => error?.$metadata?.httpStatusCode;
const isMissing = (error) => s3Status(error) === 404 || error?.name === 'NoSuchKey' || error?.name === 'NotFound';

const isValidValue = (field, value) => {
    if (field !== 'releaseNotes') return typeof value === 'boolean';
    return Array.isArray(value) && value.length <= MAX_NOTES
        && value.every(point => typeof point === 'string' && point.trim() !== '' && point.length <= MAX_NOTE_LENGTH);
};

const s3Error = (error, action) => {
    if (error?.status) return error;
    const status = s3Status(error);
    if (status === 412) return fail(409, 'The config changed meanwhile. Reload and try again.');
    if (status === 403) return fail(403, `AWS refused the ${action} (check the keys / IAM policy).`);
    if (status === 404) return fail(404, 'File not found in S3');
    if (!status) return fail(502, 'Could not reach S3. Check the internet connection and that CORS is enabled on the bucket.');
    return fail(status, error?.message || 'S3 error');
};

const findApp = (appId) => {
    const app = APPS.find(candidate => candidate.id === appId);
    if (!app) throw fail(400, 'Unknown app');
    return app;
};

const readJson = async (key) => {
    const result = await s3().send(new GetObjectCommand({Bucket: BUCKET, Key: key, ResponseCacheControl: 'no-cache'}));
    return {value: JSON.parse(await result.Body.transformToString()), etag: result.ETag};
};

const writeJson = (key, value, condition = {}) => s3().send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: JSON.stringify(value, null, 2),
    ContentType: 'application/json',
    CacheControl: 'no-cache, no-store, max-age=0',
    ...condition,
}));

const listAll = async (prefix) => {
    const objects = [];
    let token;
    do {
        const page = await s3().send(new ListObjectsV2Command({Bucket: BUCKET, Prefix: prefix, ContinuationToken: token}));
        (page.Contents || []).forEach((item) => {
            if (item.Key) objects.push({key: item.Key, size: item.Size || 0, modified: item.LastModified?.toISOString()});
        });
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return objects;
};

const deleteKeys = async (keys) => {
    for (let start = 0; start < keys.length; start += 1000) {
        await s3().send(new DeleteObjectsCommand({
            Bucket: BUCKET,
            Delete: {Objects: keys.slice(start, start + 1000).map(Key => ({Key})), Quiet: true},
        }));
    }
};

const head = async (url) => {
    const key = keyFromUrl(url);
    if (!key) return undefined;
    try {
        const result = await s3().send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
        return {size: result.ContentLength || undefined, modified: result.LastModified?.toISOString()};
    } catch {
        return undefined;
    }
};

const checkTarget = (app, channel, platform) => {
    if (!CHANNELS.includes(channel)) throw fail(400, 'Invalid channel');
    if (!PLATFORMS.includes(platform) || !app.platforms.includes(platform)) throw fail(400, 'Invalid platform');
};

const releaseTarget = (body) => {
    const app = findApp(body.appId);
    const channel = String(body.channel);
    const platform = String(body.platform);
    const appVersion = toSemver(String(body.appVersion ?? ''));
    const version = String(body.version ?? '');
    checkTarget(app, channel, platform);
    if (!SEMVER.test(appVersion) || !SEMVER.test(version)) throw fail(400, 'Invalid version');
    const folder = `${app.prefix}/${channel}/${platform}/${appVersion}/`;
    return {app, appVersion, version, folder, configKey: `${folder}${appNameOf(app.prefix)}-ota-config.json`};
};

const appUpdateTarget = (body) => {
    const app = findApp(body.appId);
    const channel = String(body.channel);
    const platform = String(body.platform);
    checkTarget(app, channel, platform);
    return {app, platform, key: `${app.prefix}/${channel}/${platform}/${appNameOf(app.prefix)}-app-update.json`};
};

const actions = {
    apps: async () => ({apps: APPS}),

    config: async (body) => {
        const app = findApp(body.appId);
        const channel = String(body.channel);
        const platform = String(body.platform);
        checkTarget(app, channel, platform);
        const key = `${app.prefix}/${channel}/${platform}/${toSemver(body.appVersion)}/${appNameOf(app.prefix)}-ota-config.json`;
        const url = `${STORAGE.publicUrl}/${key}`;
        let history;
        try {
            history = (await readJson(key)).value;
        } catch (error) {
            if (isMissing(error)) return {url, history: null, files: {}};
            throw s3Error(error, 'read');
        }
        const files = {};
        if (body.withFiles) {
            const urls = new Set();
            Object.values(history || {}).forEach((entry) => {
                [entry?.downloadUrl, entry?.binaryPatchDownloadUrl, ...Object.values(entry?.diffPackages || {})]
                    .filter(Boolean).forEach(item => urls.add(item));
            });
            await Promise.all([...urls].map(async (item) => {
                const meta = await head(item);
                if (meta) files[item] = meta;
            }));
        }
        return {url, history, files};
    },

    tree: async (body) => {
        const app = findApp(body.appId);
        try {
            const files = (await listAll(`${app.prefix}/`))
                .map(item => ({...item, key: item.key.slice(app.prefix.length + 1)}))
                .filter(item => item.key !== '' && !item.key.endsWith('/'));
            return {prefix: app.prefix, files};
        } catch (error) {
            throw s3Error(error, 'listing (s3:ListBucket)');
        }
    },

    updateRelease: async (body) => {
        const {appVersion, version, configKey} = releaseTarget(body);
        const field = String(body.field);
        const {value} = body;
        if (!FIELDS.includes(field) || !isValidValue(field, value)) throw fail(400, 'Invalid change');
        if (version === appVersion) throw fail(400, 'The store build entry cannot be changed');
        try {
            const {value: history, etag} = await readJson(configKey);
            const entry = history[version];
            if (!entry) throw fail(404, `Release ${version} is not in ${configKey}`);
            if (field === 'releaseNotes' && value.length === 0) delete entry.releaseNotes;
            else entry[field] = field === 'releaseNotes' ? value.map(point => point.trim()) : value;
            await writeJson(configKey, history, {IfMatch: etag});
            return {ok: true};
        } catch (error) {
            throw s3Error(error, 'write');
        }
    },

    deleteRelease: async (body) => {
        const {app, appVersion, version, folder, configKey} = releaseTarget(body);
        if (version === appVersion) throw fail(400, 'The store build entry cannot be deleted');
        const deletedKey = `${folder}${appNameOf(app.prefix)}-ota-deleted.json`;
        try {
            const {value: history, etag} = await readJson(configKey);
            const entry = history[version];
            if (!entry) throw fail(404, `Release ${version} is not in ${configKey}`);
            if (entry.enabled !== false) throw fail(409, `Disable ${version} first, then delete it.`);

            const diffUrls = entry.diffPackages && typeof entry.diffPackages === 'object' ? Object.values(entry.diffPackages) : [];
            const files = [entry.downloadUrl, entry.binaryPatchDownloadUrl, ...diffUrls]
                .map(keyFromUrl)
                .filter(key => key && key.startsWith(`${folder}bundles/`));

            let deleted = {deleted: []};
            try {
                const record = (await readJson(deletedKey)).value;
                if (Array.isArray(record?.deleted)) deleted = record;
            } catch (error) {
                if (!isMissing(error)) throw error;
            }
            deleted.deleted.push({version, packageHash: entry.packageHash, deletedAt: new Date().toISOString()});
            await writeJson(deletedKey, deleted);

            delete history[version];
            await writeJson(configKey, history, {IfMatch: etag});
            if (files.length) await deleteKeys(files);
            return {ok: true, removedFiles: files.length};
        } catch (error) {
            throw s3Error(error, 'delete (s3:DeleteObject)');
        }
    },

    appFiles: async (body) => {
        const app = findApp(body.appId);
        try {
            const objects = await listAll(`${app.prefix}/`);
            const folders = [...new Set(objects
                .map(item => item.key.slice(app.prefix.length + 1).split('/').slice(0, 3).join('/'))
                .filter(folderPath => folderPath.split('/').length === 3))].sort();
            return {
                files: objects.length,
                bytes: objects.reduce((total, item) => total + item.size, 0),
                folders,
                production: folders.some(folderPath => folderPath.startsWith('production/')),
            };
        } catch (error) {
            throw s3Error(error, 'listing (s3:ListBucket)');
        }
    },

    deleteApp: async () => {
        throw fail(400, 'Deleting a project is turned off.');
    },

    appUpdate: async (body) => {
        const {app, platform, key} = appUpdateTarget(body);
        const defaults = {storeUrl: app.storeUrls?.[platform] || ''};
        try {
            const {value, etag} = await readJson(key);
            return {config: value, etag, defaults};
        } catch (error) {
            if (isMissing(error)) return {config: null, etag: null, defaults};
            throw s3Error(error, 'read');
        }
    },

    saveAppUpdate: async (body) => {
        const {key} = appUpdateTarget(body);
        const latestVersion = String(body.latestVersion ?? '').trim();
        const {force} = body;
        const title = String(body.title ?? '').trim();
        const message = String(body.message ?? '').trim();
        const storeUrl = String(body.storeUrl ?? '').trim();
        if (!SEMVER.test(latestVersion)) throw fail(400, 'Latest version must look like 1.0.40');
        if (typeof force !== 'boolean') throw fail(400, 'Force update must be on or off');
        if (!title || title.length > MAX_TITLE) throw fail(400, `Title is required (max ${MAX_TITLE} characters)`);
        if (!message || message.length > MAX_MESSAGE) throw fail(400, `Message is required (max ${MAX_MESSAGE} characters)`);
        if (!STORE_URL.test(storeUrl)) throw fail(400, 'Store URL must be a Play Store, App Store or TestFlight link (https://)');

        const config = {latestVersion, force, title, message, storeUrl, updatedAt: new Date().toISOString()};
        try {
            await writeJson(key, config, body.etag ? {IfMatch: body.etag} : {IfNoneMatch: '*'});
            return {config};
        } catch (error) {
            throw s3Error(error, 'write');
        }
    },

    removeAppUpdate: async (body) => {
        const {key} = appUpdateTarget(body);
        if (!body.etag) throw fail(400, 'There is no store update to remove.');
        let previous;
        try {
            previous = (await readJson(key)).value;
        } catch (error) {
            throw s3Error(error, 'read');
        }
        const config = {...previous, enabled: false, updatedAt: new Date().toISOString()};
        try {
            await writeJson(key, config, {IfMatch: body.etag});
            return {config};
        } catch (error) {
            throw s3Error(error, 'write');
        }
    },
};

const run = (name) => async (body = {}) => {
    try {
        return {statusCode: 200, data: await actions[name](body || {})};
    } catch (error) {
        return {statusCode: error?.status || 500, message: error?.message || 'OTA request failed'};
    }
};

export const otaService = Object.fromEntries(Object.keys(actions).map(name => [name, run(name)]));
