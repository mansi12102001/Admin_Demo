import React, {useEffect, useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {useParams} from "react-router-dom";
import * as Icon from "ubs-icons";
import UCustomScrollBar from "ubs-framework/v2/UCustomScrollBar";
import UPopup from "ubs-framework/v2/UPopup";
import useUAlert from "ubs-framework/v2/UAlert";
import UFilePreview from "ubs-framework/v2/UFileView/file-preview";
import {notificationToast, downloadFile} from "ubs-framework/v2/common/function";
import moment from "moment";
import {COLOR, FILE, FORMAT} from "../../../../../common/constant";
import {partnerDocumentList, partnerDocumentDelete} from "../../../../../store/action/affiliate";
import NoDataFound from "../../../../../common/components/no-data-found";
import TSkeleton from "ubs-framework/v2/skeleton/table-skeleton";
import Pagination from 'ubs-framework/v2/common/UPagination';
import AddDocument from "./add-document";
import SubHeader from "../../../../../common/components/sub-header";

const DocumentList = () => {
    const dispatch = useDispatch();
    const alert = useUAlert();
    const {id: partnerId} = useParams();
    const _PD = useSelector(e => e.auth.partnerDocumentsData);

    const [loader, setLoader] = useState(true);
    const [openModal, setOpenModal] = useState({open: false, edit: null});
    const [previewParams, setPreviewParams] = useState(null);

    const fetchData = (page = _PD?.currentPage, limit = _PD?.limit) => {
        setLoader(true);
        dispatch(partnerDocumentList({partner: partnerId, currentPage: page, limit}, () => setLoader(false)));
    };

    useEffect(() => { fetchData(); }, []);

    const handleDelete = (doc) => {
        alert.show({
            title: 'Delete Document',
            description: '<h6>Are you sure you want to delete this document?</h6>',
            icon: <span className="u_icon u_red-bgicon u_m-auto"><Icon.Delete fill="#FF6961" size={30}/></span>,
            onSubmit: () => {
                dispatch(partnerDocumentDelete({_id: doc._id}, (res) => {
                    if (res?.statusCode === 200) {
                        notificationToast('success', 'Deleted', 'Document deleted successfully');
                        fetchData();
                    }
                }));
            }
        });
    };

    const onPageChange = () => {
        document.querySelector('.u_employee-list-section')?.scrollIntoView({behavior: 'smooth'});
    };

    const onChangePagination = (data) => {
        fetchData(data?.currentPage, data?.limit);
    };

    return (
        <React.Fragment>
            <div className="u_header-filters u_version-btn">
                <SubHeader text={`${_PD?.totalRecords || 0} Documents`}/>
                <div className="u_header-filters-list">
                    <div className="u_flex u_align-center u_content-end">
                        <UPopup params={{className: 'u_tooltip'}} desc={<span>Add Document</span>}>
                            <span className="u_add-btn u_flex u_cp" onClick={() => setOpenModal({open: true, edit: null})}>
                                <Icon.Plus size={16} className="u_m-auto" fill={COLOR.u_white}/>
                            </span>
                        </UPopup>
                    </div>
                </div>
            </div>

            <div className="u_layout-scrollview">
                <UCustomScrollBar>
                    <div className="u_employee-list-section">
                        <div className="u_table-resource u_table-resource-nowrap u_table-resource-hover u_first-column-sticky">
                            <table>
                                <thead className="u_table-resource-header">
                                <tr>
                                    <th style={{minWidth: '180px'}}>Name</th>
                                    <th style={{minWidth: '260px'}}>Description</th>
                                    <th>Attachments</th>
                                    <th>Expiry Date</th>
                                    <th>Uploaded At</th>
                                    <th>Action</th>
                                </tr>
                                </thead>
                                <tbody>
                                {loader ? <TSkeleton col={6}/> :
                                    _PD?.list?.length !== 0 && _PD?.list?.map((doc, i) => (
                                        <tr key={doc?._id || i}>
                                            <td className="u_ws-initial">
                                                <p className="u_one-line u_text-bold">{doc?.name || '-'}</p>
                                            </td>
                                            <td className="u_ws-initial">
                                                <p className="u_two-line">{doc?.description || '-'}</p>
                                            </td>
                                            <td>
                                                <div className="u_flex u_align-center">
                                                    {doc?.files?.length ? doc.files.map((file, idx) => {
                                                        const previewFiles = doc.files.map(f => ({...f, url: `${_PD?.s3 || ''}${f?.url || ''}`}));
                                                        const isImage = FILE.IMAGES.test(file?.fileName || file?.url || '');
                                                        return (
                                                            <div className="u_release-img-inner u_mr-5 u_cp" key={file?._id || idx} onClick={() => setPreviewParams({files: previewFiles, initialIndex: idx})}>
                                                                <div className="u_img u_ib u_flex u_align-center u_content-center" style={{height: 40, width: 50}}>
                                                                    {isImage ? (
                                                                        <img
                                                                            src={`${_PD?.s3 || ''}${file?.url || ''}`}
                                                                            alt={file?.fileName || ''}
                                                                            style={{height: 40, width: 50}}
                                                                            className="u_img-inner"
                                                                        />
                                                                    ) : (
                                                                        <Icon.Files size={28} fill={COLOR.u_icon_bg} style={{flexShrink: 0}}/>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    }) : <span className="u_color-font">-</span>}
                                                </div>
                                            </td>
                                            <td>{doc?.expiryDate ? moment(doc.expiryDate).format('DD/MM/YYYY') : '-'}</td>
                                            <td>{doc?.createdAt ? moment(doc.createdAt).format(FORMAT?.DATE_TIME) : '-'}</td>
                                            <td>
                                                <div className="u_flex u_align-center">
                                                    <UPopup params={{className: 'u_tooltip'}} desc={<span>Edit</span>}>
                                                        <span className="u_icon-rollover u_cp u_mr-10" onClick={() => setOpenModal({open: true, edit: doc})}>
                                                            <Icon.Edit size={16} fill={COLOR.u_blue}/>
                                                        </span>
                                                    </UPopup>
                                                    <UPopup params={{className: 'u_tooltip'}} desc={<span>Delete</span>}>
                                                        <span className="u_icon-rollover u_cp" onClick={() => handleDelete(doc)}>
                                                            <Icon.Delete size={16} fill={COLOR.u_red}/>
                                                        </span>
                                                    </UPopup>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!loader && _PD?.list?.length === 0 && <NoDataFound/>}
                        </div>
                    </div>
                </UCustomScrollBar>
            </div>

            <Pagination
                onChange={onChangePagination}
                onPageChange={onPageChange}
                pageCount={_PD?.totalRecords}
                page={_PD?.currentPage}
                limit={_PD?.limit}
            />

            {openModal?.open && (
                <AddDocument
                    partnerId={partnerId}
                    edit={openModal?.edit}
                    onClose={(refetch) => {
                        setOpenModal({open: false, edit: null});
                        if (refetch) fetchData();
                    }}
                />
            )}

            {previewParams && <UFilePreview
                files={previewParams.files}
                initialIndex={previewParams.initialIndex}
                onClose={() => setPreviewParams(null)}
            />}
        </React.Fragment>
    );
};

export default DocumentList;
