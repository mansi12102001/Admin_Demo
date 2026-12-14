import React, {useState,useEffect} from 'react';
import {Editor} from '@tinymce/tinymce-react';

import 'tinymce/tinymce';
import 'tinymce/themes/silver';
import 'tinymce/icons/default';
import 'tinymce/skins/ui/oxide/skin.css';

import 'tinymce/plugins/advlist';
import 'tinymce/plugins/anchor';
import 'tinymce/plugins/autolink';
import 'tinymce/plugins/charmap';
import 'tinymce/plugins/fullscreen';
import 'tinymce/plugins/image';
import 'tinymce/plugins/imagetools';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/nonbreaking';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/searchreplace';

const TinyMceEditor = React.memo((props) => {
    const [value, setValue] = useState(props?.value || "");

    useEffect(() => {
        if (props?.value !== value) {
            setValue(props?.value || "");
        }
    }, [props?.value]);

    return (
        <div>
            {props?.title &&<div className={"u_pb-10"}><h6>{props?.title}</h6></div> }
            <Editor
                id={props?.name}
                licenseKey='gpl'
                value={props?.value}
                onInit={(value, editor) => {
                }}
                onEditorChange={(newValue, editor) => {
                    props?.onChange(newValue)
                }}
                init={{
                    menubar: false,
                    statusbar: false,
                    auto_focus: props?.name === 'bodyContent' || props?.name === 'headerContent',
                    height: 400,
                    nonbreaking_force_tab: true,
                    resize: false,
                    paste_data_images: true,
                    indentation: '20pt',
                    indent_use_margin: true,
                    branding: false,
                    plugins: [
                        'advlist autolink link image charmap anchor',
                        'searchreplace imagetools nonbreaking',
                        'image paste lists fullscreen'
                    ],
                    toolbar: props?.readonly ? false : 'styleselect  | fontsizeselect | fontselect | bold italic underline strikethrough | undo redo | alignleft aligncenter alignright alignjustify | bullist numlist | outdent indent | link | fullscreen | forecolor backcolor',
                    quickbars_selection_toolbar: props?.readonly ? false : 'bold italic | quicklink h2 h3 blockquote',
                    contextmenu: props?.readonly ? false : 'link image imagetools table',
                    fontsize_formats: '8pt 10pt 12pt 14pt 16pt 18pt 20pt 24pt 28pt 32pt 36pt 48pt',
                    font_formats: "Andale Mono=andale mono,monospace;Arial=arial,helvetica,sans-serif;Arial Black=arial black,sans-serif;Book Antiqua=book antiqua,palatino,serif;Comic Sans MS=comic sans ms,sans- serif;Courier New=courier new,courier,monospace;Georgia=georgia,palatino,serif;Helvetica=helvetica,arial,sans-serif;Impact=impact,sans-serif;tahoma=tahoma,arial,helvetica,sans-serif;Terminal=terminal,monaco,monospace;Times New Roman=times new roman,times,serif;Trebuchet MS=trebuchet ms,geneva,sans- serif;Verdana=verdana,geneva,sans-serif;Webdings=webdings;Wingdings=wingdings,zapf dingbats;Symbol=symbol;",
                    block_formats: 'Paragraph=p; Heading 1=h1; Heading 2=h2; Heading 3=h3; Heading 4=h4; Heading 5=h5; Heading 6=h6',
                    file_picker_types: 'file image media',
                    image_description: false,
                    style_formats: [
                        {
                            title: 'Headings', items: [
                                {title: 'Heading 1', format: 'h1'},
                                {title: 'Heading 2', format: 'h2'},
                                {title: 'Heading 3', format: 'h3'},
                                {title: 'Heading 4', format: 'h4'},
                                {title: 'Heading 5', format: 'h5'},
                                {title: 'Heading 6', format: 'h6'}
                            ]
                        },
                        {
                            title: 'Inline', items: [
                                {title: 'Bold', format: 'bold'},
                                {title: 'Italic', format: 'italic'},
                                {title: 'Underline', format: 'underline'},
                                {title: 'Strikethrough', format: 'strikethrough'},
                                {title: 'Superscript', format: 'superscript'},
                                {title: 'Subscript', format: 'subscript'},
                                {title: 'Code', format: 'code'}
                            ]
                        },
                        {
                            title: 'Blocks', items: [
                                {title: 'Paragraph', format: 'p'},
                                {title: 'Blockquote', format: 'blockquote'},
                                {title: 'Div', format: 'div'},
                                {title: 'Pre', format: 'pre'}
                            ]
                        },
                        {
                            title: 'Align', items: [
                                {title: 'Left', format: 'alignleft'},
                                {title: 'Center', format: 'aligncenter'},
                                {title: 'Right', format: 'alignright'},
                                {title: 'Justify', format: 'alignjustify'}
                            ]
                        }
                    ],
                    file_picker_callback: function (cb) {
                        let input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'image/*';
                        input.onchange = function () {
                            let file = input.files[0];
                            let reader = new FileReader();
                            reader.onload = function (e) {
                                cb(e.target.result, {alt: file.name});
                            };
                            reader.readAsDataURL(file);
                        };
                        input.click();
                    },
                    images_upload_handler: function (blobInfo, success) {
                        success('data:image/jpeg;base64,' + blobInfo.base64());
                    },
                    content_style: 'body { font-family:Arial,sans-serif; font-size:16pt; }',
                }}
            />
        </div>

    );
})

export default TinyMceEditor;