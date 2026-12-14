import {process} from "./process";
import {REGEX} from "../../constant";

export const fromMarkdown = (ops) => {
    let final = [];
    ops.forEach((val, index) => {
        if (ops[index + 1] && ops[index + 1].attributes && ops[index + 1].attributes['code-block']) {
            val.attributes = {'code-block': true};
            final.push(val);
        } else if (typeof val.insert === 'string' && !val.attributes) {
            const arr = process([
                {
                    regex: REGEX.AT,
                    fn: (key, at) => {
                        if (at && at[2] && ((at[2].length === 3 && at[2] === 'all') || (at[2].length === 24 && at[3]))) return {
                            insert: {
                                mention: {
                                    denotationChar: '@',
                                    id: at[2],
                                    index: at.index,
                                    value: at[3],
                                },
                            },
                        };
                        else return {insert: at[0]};
                    },
                }/*, {
                    regex: REGEX.,
                    fn: (key, hash) => {
                        if (hash && hash[2] && hash[2].length === 24 && hash[3]) return {insert: {mention: {denotationChar: '#', id: hash[2], index: hash.index, value: hash[3]}}};
                        else return {insert: hash[0]};
                    },
                }, {
                    regex: constant.REGEX_EMOJI_SKIN,
                    fn: (key, emoji) => {
                        const emj = emojiIndex.search(emoji[1]).find(o => o.id === emoji[1]);
                        if (emj) return {insert: {emoji: emj.native}};
                        else return {insert: emoji[0]};
                    },
                }, {
                    regex: constant.REGEX_EMOJI,
                    fn: (key, emoji) => {
                        const emj = emojiIndex.search(emoji[1]).find(o => o.colons === emoji[0]);
                        if (emj) return {insert: {emoji: emj.native}};
                        else return {insert: emoji[0]};
                    },
                }*/])(val.insert);
            arr.forEach(a => {
                if (Array.isArray(a)) {
                    a.forEach(b => {
                        if (Array.isArray(b)) {
                            b.forEach(c => {
                                if (Array.isArray(c)) {
                                    c.forEach(d => {
                                        if (typeof d !== 'string') final.push(d);
                                        else final.push({insert: d});
                                    });
                                } else {
                                    if (typeof c !== 'string') final.push(c);
                                    else final.push({insert: c});
                                }
                            });
                        } else {
                            if (typeof b !== 'string') final.push(b);
                            else final.push({insert: b});
                        }
                    });
                } else {
                    if (typeof a !== 'string') final.push(a);
                    else final.push({insert: a});
                }
            });
        } else final.push(val);
    });
    return final;
};