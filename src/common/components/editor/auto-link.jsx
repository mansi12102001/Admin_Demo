import normalizeUrl from 'normalize-url';

const DEFAULT_OPTIONS = {
    paste: true,
    type: true,
};

const REGEXP_GLOBAL = /((https?:\/\/|www\.)[\S]+)|(?:[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])/g;
const REGEXP_WITH_PRECEDING_WS = /(https?:\/\/[\S]+)|(www.[\S]+)|(mailto:[\S]+)|(emailto:[\S]+)|(tel:[\S]+)|(?:[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])/;
const REGEXP_URL = /(https?:\/\/[\S]+)|(www.[\S]+)/;
const REGEXP_MAIL = /(?:[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])/;
const sliceFromLastWhitespace = (str) => {
    const whitespaceI = str.lastIndexOf(' ');
    const sliceI = whitespaceI === -1 ? 0 : whitespaceI + 1;
    return str.slice(sliceI);
};
export const normalize = (url) => {
    if (REGEXP_URL.test(url)) return normalizeUrl(url, {stripWWW: false});
    else if (REGEXP_MAIL.test(url)) return `mailto:${url}`;
    return url;
};

function registerTypeListener(quill) {
    quill.keyboard.addBinding({
        collapsed: true,
        key: ' ',
        prefix: REGEXP_WITH_PRECEDING_WS,
        handler: (range, context) => {
            const url = sliceFromLastWhitespace(context.prefix);
            const retain = range.index - url.length;
            const ops = retain ? [{retain}] : [];
            ops.push(
                {'delete': url.length},
                {insert: url, attributes: {link: normalize(url)}},
            );
            quill.updateContents({ops});
            return true;
        },
    });
}

function registerPasteListener(quill) {
    quill.clipboard.addMatcher(Node.TEXT_NODE, (node, delta) => {
        if (typeof node.data !== 'string') {
            return;
        }
        const matches = node.data.match(REGEXP_GLOBAL);
        if (matches && matches.length > 0) {
            const ops = [];
            let str = node.data;
            matches.forEach(match => {
                const split = str.split(match);
                const beforeLink = split.shift();
                if (match) {
                    ops.push({insert: beforeLink});
                    ops.push({insert: match, attributes: {link: normalize(match)}});
                    str = split.join(match);
                }
            });
            ops.push({insert: str});
            delta.ops = ops;
        }

        return delta;
    });
}

export default class AutoLink {
    constructor(quill, options = {}) {
        const opts = {...DEFAULT_OPTIONS, ...options};

        if (opts.type) {
            registerTypeListener(quill);
        }
        if (opts.paste) {
            registerPasteListener(quill);
        }
    }
}
