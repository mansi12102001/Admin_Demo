import React, {useState, useRef, useEffect} from 'react'
import UEditor from '../../../../../common/components/editor/UEditor';
import {addNote, editNote} from '../../../../../store/action/notes';
import {useDispatch} from 'react-redux';
import { notificationToast } from 'ubs-framework/v2/common/function';
import {FILE, COLOR,constant} from "../../../../../common/constant";
import * as Icon from 'ubs-icons';
import FilePreview from "react-preview-file";

const InlineNoteEditor = ({orgId, onNoteAdded, editProps, onCancelEdit}) => {
    const [files, setFiles] = useState([]);
    const [loader, setLoader] = useState(false);
    const [removeFile, setRemoveFile] = useState([]);
    const [hasContentChanged, setHasContentChanged] = useState(false);
    const [hasFilesChanged, setHasFilesChanged] = useState(false);
    const [initialContent, setInitialContent] = useState('');
    const [initialFilesCount, setInitialFilesCount] = useState(0);
    const dispatch = useDispatch();
    const editorRef = useRef(null);

    // Check if we're in edit mode
    const isEditMode = !!editProps;

    // Load edit data when editProps changes
    useEffect(() => {
        if (editProps) {
            // Set existing files with proper structure
            if (editProps.files && editProps.files.length > 0) {
                // Files from backend have: {_id, url, fileName}
                setFiles(editProps.files);
                setInitialFilesCount(editProps.files.length);
            } else {
                setFiles([]);
                setInitialFilesCount(0);
            }
            setRemoveFile([]);
            setInitialContent(editProps.note || '');
            setHasContentChanged(true);
            setHasFilesChanged(true);
        } else {
            // Clear when not editing
            setFiles([]);
            setRemoveFile([]);
            setInitialContent('');
            setInitialFilesCount(0);
            setHasContentChanged(false);
            setHasFilesChanged(false);
        }
    }, [editProps]);

    // Handle content changes from editor
    const handleContentChange = (data) => {
        const currentContent = data?.markdown || '';
        const hasChanged = currentContent.trim() !== initialContent.trim();
        setHasContentChanged(hasChanged);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            if (editorRef.current?.quillRef) {
                editorRef.current.quillRef.focus();
            }
        }, 300);

        return () => clearTimeout(timer);
    }, []);

    const handleSubmit = (data) => {
        // Check if there's text or files
        if (!data?.rawText?.trim() && files.length === 0) {
            return;
        }

        setLoader(true);

        if (isEditMode) {
            // Update existing note
            handleUpdate(data);
        } else {
            // Create new note
            handleCreate(data);
        }
    };

    const handleCreate = (data) => {
        const file = {};
        const fileFormData = [];
        
        // Prepare files for upload
        for (let i = 0; i < files.length; i++) {
            const f = files[i];
            const rId = Math.random().toString(36).substr(2, 9).toString();
            file[rId] = { size: f?.size, fileName: f?.name, mimeType: f?.type, lastModified: f?.lastModified };
            fileFormData.push({ key: rId, file: f });
        }

        const formData = new FormData();
        fileFormData.forEach(e => {
            formData.append(e.key, e.file);
        });
        formData.append('note', data.markdown || '');
        formData.append('orgId', orgId);

        dispatch(addNote(formData, res => {
            if (res?.statusCode === 200) {
                setLoader(false);
                notificationToast("success", 'Added', `Note created successfully!`);
                clearForm();
                onNoteAdded?.();
            } else {
                setLoader(false);
            }
        }));
    };

    const handleUpdate = (data) => {
        const file = {};
        const fileFormData = [];
        
        // Prepare new files for upload
        for (let i = 0; i < files.length; i++) {
            const currentFile = files[i];
            // Check if it's a new file (File object, not backend data)
            const isNewFile = currentFile instanceof File;
            
            if (isNewFile) {
                const rId = Math.random().toString(36).substr(2, 9).toString();
                file[rId] = { 
                    size: currentFile.size, 
                    fileName: currentFile.name, 
                    mimeType: currentFile.type, 
                    lastModified: currentFile.lastModified 
                };
                fileFormData.push({ key: rId, file: currentFile });
            }
        }

        const formData = new FormData();
        fileFormData.forEach(e => {
            formData.append(e.key, e.file);
        });
        formData.append('note', data.markdown || '');
        formData.append('orgId', orgId);
        formData.append('noteId', editProps.note_id || editProps._id);
        
        // Send removed attachment IDs
        if (removeFile.length > 0) {
            formData.append('removeFile', JSON.stringify(removeFile));
        }

        dispatch(editNote(formData, res => {
            if (res?.statusCode === 200) {
                setLoader(false);
                notificationToast("success", 'Updated', `Note updated successfully!`);
                clearForm();
                onNoteAdded?.();
                onCancelEdit?.(); // Exit edit mode
            } else {
                setLoader(false);
            }
        }));
    };

    const handleCancel = () => {
        clearForm();
        if (isEditMode) {
            onCancelEdit?.(); // Exit edit mode
        }
    };

    const clearForm = () => {
        setFiles([]);
        setRemoveFile([]);
        setHasContentChanged(false);
        setHasFilesChanged(false);
        setInitialContent('');
        setInitialFilesCount(0);
        
        // Clear editor
        if (editorRef.current?.clearEditor) {
            editorRef.current.clearEditor();
        }
    };

    const handlePaste = (pastedFiles) => {
        prepareFiles(pastedFiles).then();
    };

    const prepareFiles = async (data) => {
        if (data.length <= 10) {
            let sizeError = false;
            const fileArray = Object.assign([], data);
            for (let i = 0; i < fileArray.length; i++) {
                if (!sizeError) sizeError = fileArray[i].size / 1024 / 1024 > 3;
            }

            if (!sizeError) {
                const number = data.length;
                for (let i = 0; i < number; i++) {
                    const name = fileArray[i]?.name?.split('.');
                    const ext = name[name.length - 1];
                    if (FILE.IMAGES.exec(fileArray[i]?.name) || fileArray[i]?.name?.toLowerCase().endsWith('.pdf')) {
                        if (!FILE.EXCLUDES.includes(ext)) {
                            await isThisAFile(fileArray[i]).then(validFile => {
                                setFiles(_ => {
                                    const newFiles = [..._, validFile];
                                    // Check if files have changed
                                    const filesChanged = newFiles.length !== initialFilesCount || removeFile.length > 0;
                                    setHasFilesChanged(filesChanged);
                                    return newFiles;
                                });
                            }).catch(error => {
                            });
                        }
                    } else {
                        notificationToast('error', 'Error', 'Unsupported File.');
                    }
                }
            } else {
                setFiles([]);
                notificationToast('error', 'Error', `Files must be smaller than 3MB!`);
            }
        } else {
            notificationToast('error', 'Error', 'You can upload only 10 files at a time.');
            setFiles([]);
        }
    };

    const isThisAFile = (maybeFile) => {
        return new Promise(function (resolve, reject) {
            if (maybeFile.type !== '') {
                return resolve(maybeFile);
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                if (reader.error && reader.error.name === 'NotFoundError') {
                    return reject(reader.error.name);
                }
                resolve(maybeFile);
            };
            reader.readAsBinaryString(maybeFile);
        });
    };

    const handleRemoveFile = (index) => {
        const fileToRemove = files[index];
        
        // If it's an existing file (has _id), add to removeFile list
        if (fileToRemove?._id && isEditMode) {
            setRemoveFile(prev => {
                const newRemoveList = [...prev, fileToRemove._id];
                // Check if files have changed
                const filesChanged = (files.length - 1) !== initialFilesCount || newRemoveList.length > 0;
                setHasFilesChanged(filesChanged);
                return newRemoveList;
            });
        }
        
        // Remove from files array
        setFiles(currentFiles => {
            const newFiles = currentFiles.filter((d, i) => i !== index);
            // Check if files have changed (for new files without _id)
            if (!fileToRemove?._id) {
                const filesChanged = newFiles.length !== initialFilesCount || removeFile.length > 0;
                setHasFilesChanged(filesChanged);
            }
            return newFiles;
        });
    };

    const getFileIcon = (extension) => {
        const ext = extension?.toLowerCase();

        if (ext === 'xlsx' || ext === 'xls') {
            return <Icon.ExcelFile className="u_m-auto" fill={COLOR.u_icon_bg} size={20}/>;
        } else if (ext === 'pdf') {
            return <Icon.PDF className="u_m-auto" fill={COLOR.u_red} size={20}/>;
        } else if (ext === 'docx' || ext === 'doc') {
            return <Icon.DOC className="u_m-auto" size={20} />;
        } else {
            return <Icon.FilePreview className="u_m-auto" fill={COLOR.u_icon_bg} size={20} />;
        }
    };

    const handleContainerClick = (e) => {
        if (e.target.classList.contains('u_inline-editor-container') ||
            e.target.closest('.u_inline-editor-container') && 
            !e.target.closest('button') && 
            !e.target.closest('.u_delete-attachment-icon')) {
            if (editorRef.current?.quillRef) {
                editorRef.current.quillRef.focus();
            }
        }
    };

    return (
        <div className="u_inline-editor-container u_p-15 u_bt-light" onClick={handleContainerClick}>
            {/* File Attachments Preview */}
            {files.length > 0 && (
                <div className="u_attachment-preview">
                    {files.map((file, i) => {
                        // Check if it's a File object (new upload) or backend data
                        const isNewFile = file instanceof File;
                        const fileName = isNewFile ? file.name : (file.url);
                        const fileUrl = isNewFile ? URL.createObjectURL(file) : file.url;

                        return (
                            <div key={i} className="u_attachment-row u_image-preview-inner u_relative">
                                <div className="u_relative u_delete-attachment">
                                    {fileName && FILE.IMAGES.test(fileName) ? (
                                        <img src={fileUrl} alt="attachment"/>
                                    ) : (
                                        <div className="u_flex u_h-full" >
                                            {getFileIcon(fileName ? fileName.split(".").pop() : 'file')}
                                        </div>
                                    )}
                                    <span className="u_delete-attachment-icon" onClick={() => handleRemoveFile(i)}>
                                        <Icon.Delete fill={COLOR.u_white} size={16} />
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Editor */}
            <UEditor
                ref={editorRef}
                id="inline-note-editor"
                content={editProps?.note || ""}
                enabled={!loader}
                mentionList={[]}
                placeholder="Write a note..."
                enterChecked={true}
                hideToolbar={false}
                submitButtonText={(hasContentChanged || hasFilesChanged) ? (loader ? (isEditMode ? "Updating..." : "Creating...") : (isEditMode ? "Update Note" : "Add Note")) : ""}
                showAttachment={true}
                onPaste={handlePaste}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
                onChange={handleContentChange}
                showCharCount={false}
                files={files}
            />
        </div>
    );
};

export default InlineNoteEditor;
