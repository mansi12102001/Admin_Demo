import React, {Component} from 'react';
import Quill from 'quill'
import QuillToolbar from "./quill-toolbar";
import 'quill-mention';
import {fromDelta} from './fromDelta'
import AutoLink, {normalize} from "./auto-link";
import Delta from 'quill-delta';
import PropTypes from "prop-types";
import {fromMarkdown} from "./from-markdown";
import {MarkdownToQuill} from "md-to-quill-delta";
import UButton from "ubs-framework/v2/UButton";

Quill.register('modules/autoLinks', AutoLink);
const converter = new MarkdownToQuill({debug: false});


class UEditor extends Component {
    constructor(props) {
        super(props);
        this.quillRef = null;
        this.state = {
            content: '',
            mentionList: [],
            lastSavedContent: '',
            isContentSaved: false
        }
    }

    componentDidMount() {
        const mentionList = [{ value: 'all', id: 'all' }]
        this.props.mentionList.forEach(data => {
            mentionList.push({value: data.name || data.label, id: data._id})
        })
        this.setState({mentionList});

        this.quillRef = new Quill(`#editor-${this.props.id}`, {
            placeholder: this.props.placeholder || 'Please enter ...',
            modules: {
                toolbar: this?.props?.hideToolbar ? false : {container: `#toolbar-container-${this.props.id}`},
                autoLinks: {paste: false, type: true},
                mention: {
                    blotName: 'mention',
                    allowedChars: /^[a-zA-Z]*$/,
                    positioningStrategy: 'fixed',
                    mentionDenotationChars: ['@'],
                    renderItem: (item, searchTerm) => item.value,
                    source: (searchTerm, renderList, mentionChar) => {
                        let values;
                        if (mentionChar === '@') values = this.state.mentionList;
                        else values = this.state.mentionList;
                        if (searchTerm.length === 0) {
                            let mainValue = values.filter((data, i) => i < 8);
                            renderList(mainValue, searchTerm);
                        } else {
                            const matches = [];
                            for (let i = 0; i < values.length; i++)
                                if (!values[i].value.toLowerCase().indexOf(searchTerm.toLowerCase())) matches.push(values[i]);
                            renderList(matches, searchTerm);
                        }
                    }
                },
                keyboard: {
                    bindings: {
                        enterPress: {
                            key: 'Enter',
                            handler: e => {
                                if (this.props.enterChecked !== false) {
                                    this.saveData()
                                    return false;
                                } else {
                                    return true;
                                }

                            },
                        },
                        backspace: {
                            key: 'Backspace',
                            handler: (a, b) => {
                                const mention = a && a.format && a.format.mention;
                                if (this.quillRef && this.quillRef.getText().length <= 1 && !b.format.list) {
                                    this.quillRef.focus();
                                    this.quillRef.setContents([{insert: '\n'}]);
                                }
                                if (a.index === 0 && (a.length + 1 === this.quillRef.getLength()) && b.format.list) {
                                    const element = document.getElementsByClassName('ql-editor');
                                    element[0].innerHTML = '';
                                }
                                if (a.length === 0 && a.index !== 0 && mention) this.quillRef.deleteText(a.index, 1, Quill.sources.USER);
                                else if (!mention) {
                                    return true;
                                } else this.quillRef.deleteText(a, Quill.sources.USER);
                                return true;
                            },
                        },
                        escape: {
                            key: 'Escape',
                            handler: (e) => {
                                if (this.props.onKeyPress) this.props.onKeyPress(e, 'Escape');
                                return true;
                            },
                        },
                        undo:{
                            key: 'Z',
                            ctrlKey: true,
                            handler: (e) => {
                                if (this.state.isContentSaved) {
                                    const currentContent = this.quillRef.getText().trim();
                                    if (currentContent === this.state.lastSavedContent) {
                                        return false;
                                    } else {
                                        this.setState({ isContentSaved: false });
                                    }
                                }
                                return true;
                            },
                        }
                    },
                },
                history: {
                    delay: 1000,
                    maxStack: 100,
                    userOnly: true
                }
            },
            formats: ['bold', 'italic', 'strike', 'link', 'code-block', 'blockquote', 'list', 'mention', ...(this.props.formats || [])],
            scrollingContainer: "#editorcontainer",
            theme: 'snow',

        });
        let pathName = (/release-note|bug/).test(window.location.pathname)
        if (pathName) {
            this.quillRef.setContents([
                {insert: pathName ? ' ' : ''},
            ]);
            this.quillRef.formatLine(1, 'list', 'ordered');
        } else this.setContent();
        this.quillRef.clipboard.addMatcher(Node.TEXT_NODE, function (node, delta) {
            const urlRegex = /(((https?:\/\/)|(www\.)|(pms\.))[^\s]+)/g;
            const matches = node.data.match(urlRegex)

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
                return delta;
            }

            return new Delta().insert(node.data);
        });
        this.quillRef.enable(this.props.enabled);
        this.quillRef.on('text-change', (delta, oldDelta, source) => {
            if (source === 'user') {
                if (this.state.isContentSaved) {
                    this.setState({ isContentSaved: false });
                }
                const data = this.getData(this.quillRef.getContents(), this.quillRef.getText());
                
                // Call the onChange prop with the formatted data
                if (this.props.onChange) {
                    // For backward compatibility, pass data with both formats
                    // New format: {description, rawDescription, taggedUsers}
                    // Old format: {markdown, rawText, mentions}
                    const callbackData = {
                        // New format (for notes)
                        description: data.markdown,
                        rawDescription: data.rawText || '',
                        taggedUsers: data.mentions || [],
                        // Old format (for backward compatibility)
                        markdown: data.markdown,
                        rawText: data.rawText || '',
                        mentions: data.mentions || []
                    };
                    this.props.onChange(callbackData);
                }
            }
        })
        this.quillRef.on('selection-change', (range, oldRange, source) => {
            if (range === null && oldRange !== null) {
                const contents = this.quillRef.getContents();
                const text = this.quillRef.getText().trim();
                const data = this.getData(contents, text);

                this.props.onBlur?.(data);

                setTimeout(() => {
                    const currentContents = this.quillRef.getContents();
                    this.quillRef.setContents([{ insert: '\n' }]);
                    this.quillRef.history.clear();
                    this.quillRef.setContents(currentContents);
                    this.quillRef.history.clear();
                    this.setState({
                        isContentSaved: true,
                        lastSavedContent: text
                    });
                }, 10);
            }
        });
    }

    getSnapshotBeforeUpdate(prevProps) {
        return {content: prevProps.content !== this.props.content && this.props.content !== this.state.content};
    }

    componentDidUpdate(prevProps, prevState, snapshot) {
        if (snapshot.content) this.setContent()
        if (prevProps?.enabled !== this.props?.enabled) {
            this.quillRef.enable(this.props.enabled);
        }
        if (prevProps?.mentionList !== this.props?.mentionList) {
            const mentionList = []
            this.props.mentionList.forEach(data => {
                mentionList.push({value: data.name, id: data._id})
            })
            this.setState({mentionList});
        }
    }

    setContent = () => {
        this.setState({content: this.props.content,isContentSaved: false, lastSavedContent: ''})
        const ops = converter.convert(this.props.content);
        let processedOps = fromMarkdown(ops);
        if (this.props.processOps) {
            processedOps = this.props.processOps(processedOps);
        }
        this.quillRef.setContents(processedOps);
        setTimeout(() => {
            if (this.quillRef && this.quillRef.history) {
                this.quillRef.history.clear();
            }
        }, 0);
    }
    
    saveData = () => {
        if (this.quillRef) {
            const hasText = this.quillRef.getText()?.replace(/^\s+/g, '');
            const hasFiles = this.props?.files?.length;

            if (this.props.onSubmit && (hasText || hasFiles)) {
                const data = this.getData(this.quillRef.getContents(), this.quillRef.getText());
                this.props.onSubmit(data);
                if (!hasFiles) {
                    this.clearEditor();
                }
            } else {
                this.clearEditor();
                this.setState({content: '', isContentSaved: false, lastSavedContent: ''})
                this.quillRef.focus();
            }
        }
    }
    
    clearEditor = () => {
        if (this.quillRef) {
            this.quillRef.setContents([{insert: '\n'}]);
            this.setState({isContentSaved: false, lastSavedContent: ''});
            setTimeout(() => {
                if (this.quillRef && this.quillRef.history) {
                    this.quillRef.history.clear();
                }
            }, 0);
        }
    }
    
    getData = (message, text) => {
        text = text.trim();
        if (text.length <= 24000) {
            let mentions = [];
            let rawText = '';
            message.ops.forEach(data => {
                if (typeof data.insert === 'object' && data.insert.hasOwnProperty('mention')) {
                    if (data.insert.mention.denotationChar === '@' && !mentions.includes(data.insert.mention.id)) mentions.push(data.insert.mention.id);
                    rawText = rawText + data.insert.mention.value;
                } else if (typeof data.insert === 'object' && data.insert.hasOwnProperty('emoji')) {
                    rawText = rawText + data.insert.emoji;
                } else if (typeof data.insert === 'object' && data.insert.hasOwnProperty('customTag')) {
                    rawText = rawText + `{{${data.insert.customTag.value}}}`;
                } else if (typeof data.insert === 'string') {
                    rawText = rawText + data.insert;
                }
            });
            let markdown = fromDelta(message.ops)
            markdown = markdown.replace(/\n```\n```\n/g, '\n');
            this.setState({content: markdown})
            return {markdown, rawText, mentions}
        } else alert('Text limit is exceed!');
    }
    
    retrieveImageFromClipboardAsBlob = (e) => {
        if (this.props.onPaste) {
            if (e.clipboardData === false) return false;
            const items = e.clipboardData.items;
            if (items === undefined) return false;

            for (var i = 0; i < items.length; i++) {
                // Skip content if not image
                if (items[i].type.indexOf('image') === -1) continue;
                e.preventDefault();
                // Retrieve image on clipboard as blob
                const files = items[i].getAsFile();
                this.props.onPaste([files]);
            }
            return false;
        }
    };
    handleCancel = e => {
        e.preventDefault()
        this.quillRef.setContents([{insert: '\n'}])
        if (this.props.onCancel) this.props.onCancel()
        this.setState({
            content: '',
            isContentSaved: false,
            lastSavedContent: ''
        })
        this.quillRef.blur();
        setTimeout(() => {
            if (this.quillRef && this.quillRef.history) {
                this.quillRef.history.clear();
            }
        }, 0);
    }
    handleSubmit = e => {
        e?.preventDefault()
        this.saveData()
    }

    handleToolbarFileSelect = (files) => {
        if (this.props.onPaste && files.length > 0) {
            this.props.onPaste(files);
            // Focus the editor after file selection
            setTimeout(() => {
                this.quillRef.focus();
            }, 100);
        }
    }

    render() {
        return <div className={`u_editor u_relative u_editor-focus ${this?.props?.hasError ? 'u_border-red' : ''}`}>

            {this?.props?.hideToolbar ? null : <QuillToolbar id={this?.props.id} showAttachment={this?.props?.showAttachment} onFileSelect={this.handleToolbarFileSelect} disabled={!this.props.enabled} showTagInsert={this?.props?.showTagInsert} onTagClick={this?.props.onTagClick} />}

            <div id={`editor-${this.props.id}`} onPaste={this.retrieveImageFromClipboardAsBlob}/>

            {this.quillRef && this.props.showCharCount && <span className={`u_remain-character u_remain-character-bottom`}>{this.quillRef?.getText()?.trim()?.length} / 24000</span>}

            {(this.props.submitButtonText && this?.props?.enabled) && <div className="u_editor-btn">
                <UButton variant="white" type="cancel" onClick={this.handleCancel}/>
                <UButton btnType="submit" variant="blue" type={this.props.submitButtonText} onClick={this.handleSubmit}/>
            </div>}
        </div>
    }
}

UEditor.propTypes = {
    ref: PropTypes.any,
    content: PropTypes.string,
    enabled: PropTypes.bool,
    id: PropTypes.string,
    mentionList: PropTypes.array,
    placeholder: PropTypes.string,
    enterChecked: PropTypes.bool,
    hideToolbar: PropTypes.bool,
    submitButtonText: PropTypes.string,
    onPaste: PropTypes.func,
    onCancel: PropTypes.func,
    onChange: PropTypes.func,
    onBlur: PropTypes.func,
    onSubmit: PropTypes.func,
    onKeyPress: PropTypes.func,
    showCharCount: PropTypes.bool,
};

UEditor.defaultProps = {
    ref: null,
    content: '',
    enabled: true,
    id: 'editor',
    mentionList: [],
    placeholder: 'Please enter',
    enterChecked: false,
    hideToolbar: false,
    submitButtonText: '',
    showCharCount: true,
};

export default UEditor;
