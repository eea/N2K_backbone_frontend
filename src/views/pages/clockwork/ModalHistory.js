import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';
import React, { Component, useState } from 'react';
import '@coreui/icons/css/flag.min.css';
import {
  CButton,
  CSpinner,
  CCol,
  CRow,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CCloseButton,
  CAlert,
  CForm,
  CFormInput,
  CNav,
  CNavItem,
  CNavLink,
  CTabContent,
  CTabPane,
  CTable,
  CTableHead,
  CTableBody,
  CTableHeaderCell,
  CTableRow,
  CTableDataCell,
  CPagination,
  CPaginationItem,
  CCard,
  CImage
} from '@coreui/react'

import TextareaAutosize from 'react-textarea-autosize';
import documentImg from './../../../assets/images/file-text.svg';
import {DataLoader} from '../../../components/DataLoader';

export class ModalHistory extends Component {
  constructor(props) {
    super(props);
    this.dl = new(DataLoader);
  
    this.isDataLoaded = false;
    this.isDocumentsLoaded = false;
    this.isCommentsLoaded = false;

    this.errorLoadingDocuments = false;
    this.errorLoadingComments = false

    this.state = {
      activeKey: 1,
      loading: true,
      data: [],
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      selectedFile: "",
      isSelected: false,
      message: "",
      pageIndex: 0,
      pageSize: 10,
      fieldChanged: false,
      updatingData: false,
      modalValues : {
        visibility: false,
        close: () => {
          this.setState({
            modalValues: {
              visibility: false
            }
          });
        }
      },
    };
  }

  componentDidMount() {
    window.addEventListener('beforeunload', (e) => this.handleLeavePage(e));
  }

  componentWillUnmount() {
    window.removeEventListener('beforeunload', (e) => this.handleLeavePage(e));
  }

  handleLeavePage(e) {
    if (this.isVisible() && this.checkUnsavedChanges()) {
      e.preventDefault();
      e.returnValue = '';
    }
  }

  componentDidUpdate() {
    if (this.isVisible() && this.state.activeKey === 2 && !this.errorLoadingComments && !this.errorLoadingDocuments) {
      this.attachmentsHeight();
      window.addEventListener("resize", () => { this.attachmentsHeight() });
    }
  }

  attachmentsHeight = () => {
    let modalBody = document.querySelector(".modal-body");
    let nav = document.querySelector(".modal-body .nav");
    let title = document.querySelector(".attachments--title");
    if (!modalBody || !nav || !title) return;
    let height = modalBody.offsetHeight - nav.offsetHeight - title.offsetHeight - 80;
    let docList = document.querySelector(".document--list");
    let cmtList = document.querySelector(".comment--list");
    if (docList) docList.style.height = docList.scrollHeight > height ? height + "px" : "";
    if (cmtList) cmtList.style.height = cmtList.scrollHeight > height ? height + "px" : "";
  }

  setActiveKey(val) {
    this.setState({ activeKey: val })
  }

  close(refresh){
    this.isDataLoaded = false;
    this.isCommentsLoaded = false;
    this.isDocumentsLoaded = false;
    this.props.close(refresh);
    this.setState({
      activeKey: 1,
      loading: true,
      data: [],
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      selectedFile: "",
      isSelected: false,
      message: "",
      pageIndex: 0,
      pageSize: 10,
      fieldChanged: false,
      updatingData: false,
    });
  }

  closeModal() {
    if (this.state.activeKey === 1 && this.state.fieldChanged) {
      this.messageBeforeClose(() => this.close());
    }
    else if (this.state.activeKey === 2 && this.checkUnsavedChanges()) {
      this.messageBeforeClose(() => this.close());
    }
    else {
      this.close();
    }
  }

  gotoPage(page) {
    this.setState({ pageIndex: page });
  }

  previousPage() {
    this.setState(prev => ({ pageIndex: Math.max(0, prev.pageIndex - 1) }));
  }

  nextPage() {
    this.setState(prev => ({ pageIndex: prev.pageIndex + 1 }));
  }

  setPageSize(size) {
    this.setState({ pageSize: size, pageIndex: 0 });
  }

  isVisible(){
    return this.props.visible;
  }

  isDocumentsLoading() {
    return Array.isArray(this.state.documents) && this.state.documents.length === 0;
  }

  isCommentsLoading() {
    return Array.isArray(this.state.comments) && this.state.comments.length === 0;
  }

  renderModal() {
    return(
      <>
        <CModalHeader closeButton={false}>
          <CModalTitle>{(Array.isArray(this.state.data) && this.state.data[0]?.DecisionCode) || this.props.decision}</CModalTitle>
          <CCloseButton onClick={() => this.closeModal()} />
        </CModalHeader>
        <CModalBody>
          {this.state.message && <CAlert color="danger">{this.state.message}</CAlert>}
          <CNav variant="tabs" role="tablist">
            <CNavItem>
              <CNavLink
                active={this.state.activeKey === 1}
                onClick={() => this.warningUnsavedChanges(1)}
              >
                Edited sites
              </CNavLink>
            </CNavItem>
            <CNavItem>
              <CNavLink
                active={this.state.activeKey === 2}
                onClick={() => this.warningUnsavedChanges(2)}
              >
                Documents & Comments
              </CNavLink>
            </CNavItem>
          </CNav>
          <CTabContent>
            {this.renderTable()}
            {this.renderAttachments()}
            {/* 
            {this.state.message && <CAlert color="danger">{this.state.message}</CAlert>}
            {this.state.loading ?
              <div className="loading-container"><em>Loading...</em></div>
              : <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={true}>
                {this.renderTable()}
              </CTabPane>
            } */}
          </CTabContent>
        </CModalBody>
        {this.state.activeKey === 1 &&
          <CModalFooter>
            <div className="d-flex w-100 justify-content-between">
              <CButton className="red" color="secondary" disabled={this.state.updatingData} onClick={()=>this.closeModal()}>Cancel</CButton>
              <CButton color="primary" disabled={this.state.updatingData || !this.state.fieldChanged} onClick={()=>this.checkEditionFields()}>
                {this.state.updatingData && <CSpinner size="sm"/>}
                {this.state.updatingData ? " Saving":"Save"}
              </CButton>
            </div>
          </CModalFooter>
        }
      </>
    )
  }

  render() {
    if (this.isVisible()) {
      if (!this.isCommentsLoaded)
        this.loadComments();
      if (!this.isDocumentsLoaded)
        this.loadDocuments();
    }
    return(
      <>
        <CModal scrollable size="xl" visible={this.isVisible()} backdrop="static" onClose={()=>this.closeModal()}>
          {this.renderData()}
        </CModal>
      </>
    )
  }

  renderData() {
    if (!this.isDataLoaded)
      this.loadData();

    let contents = this.state.loading
      ? <div className="loading-container"><em>Loading...</em></div>
      : this.renderModal();

    return (
      <>
        {contents}
      </>
    )
  }

  loadComments() {
    if (this.isVisible()) {
      this.isCommentsLoaded = true;
      this.dl.fetch(ConfigData.CLOCKWORK_GET_COMMENTS + "?id=" + this.props.editionId)
        .then(response => response.json())
        .then(data => {
          if (data?.Success) {
            this.setState({ comments: data.Data.length > 0 ? data.Data.filter(c => !c.Release) : "noData" });
          } else { this.errorLoadingComments = true }
        });
    }
  }

  loadDocuments() {
    if (this.isVisible()) {
      this.isDocumentsLoaded = true;
      this.dl.fetch(ConfigData.CLOCKWORK_GET_DOCUMENTS + "?id=" + this.props.editionId)
        .then(response => response.json())
        .then(data => {
          if (data?.Success) {
            this.setState({ documents: data.Data.length > 0 ? data.Data.filter(d => !d.Release) : "noData" });
          } else { this.errorLoadingDocuments = true }
        });
    }
  }

  async readResponse (stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let txt = "";
    const readData = ({ done, value }) => {
      if (done) return JSON.parse(txt);
      txt += decoder.decode(value);
      return reader.read().then(readData);
    };
    return reader.read().then(readData);
  } 

  renderAttachments() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 2}>
        <CRow className="py-3">
          <CCol className="mb-3" xs={12} lg={6}>
            <div className="attachments--title d-flex justify-content-between align-items-center">
              <b>Attached documents</b>
              <CButton color="link" className="btn-link--dark" onClick={() => this.addNewDocument()}>Add document</CButton>
            </div>
            {this.errorLoadingDocuments ?
              <CAlert color="danger">Error loading documents</CAlert>
              : this.isDocumentsLoading() ?
              <div className="loading-container"><em>Loading...</em></div>
              :
              <CCard className="document--list">
                {this.renderDocuments()}
              </CCard>
            }
          </CCol>
              <CCol className="mb-3" xs={12} lg={6}>
                <div className="attachments--title d-flex justify-content-between align-items-center">
                  <b>Comments</b>
                  <CButton color="link" className="btn-link--dark" onClick={() => this.addNewComment()}>Add comment</CButton>
                </div>
                {this.errorLoadingComments ?
                  <CAlert color="danger">Error loading comments</CAlert>
                  : this.isCommentsLoading() ?
                  <div className="loading-container"><em>Loading...</em></div>
                  :
                  <CCard className="comment--list">
                    {this.renderComments()}
                  </CCard>
                }
              </CCol>
        </CRow>
      </CTabPane>
    )
  }

  showMessage(text) {
    this.setState({message: text});
    setTimeout(() => {
      this.setState({message: null});
    }, UtilsData.MESSAGE_TIMEOUT);
  };

  loadData() {
    if (!this.isVisible()) return;
    this.isDataLoaded = true;
    let url = ConfigData.CLOCKWORK_GET_EDITION_DETAIL;
    url += 'editionId=' + this.props.editionId;
    url += '&page=1';
    url += '&pageLimit=0';
    this.dl.fetch(url)
      .then(response => response.json())
      .then(data => {
        if (data?.Success)
          if (data.Data.Data.length == 0) {
            this.setState({data: "nodata"});
          }
          else {
            this.setState({data: data.Data.Data});
          }
        else {
          this.setState({message: "Error loading data"});
        }
        this.setState({loading: false});
      })
  }

  formatDate(date) {
    date = new Date(date);
    var d = date.getDate();
    var m = date.getMonth() + 1;
    var y = date.getFullYear();
    date = (d <= 9 ? '0' + d : d) + '/' + (m <= 9 ? '0' + m : m) + '/' + y;
    return date;
  };

  renderTable() {
    let changes = this.state.data;
    if(changes === "noData")
      return (
        <div className="nodata-container"><em>No Data</em></div>
      );
    if(!Array.isArray(changes))
      changes = [changes]
    if(changes.length === 0)
      return;

    const columns = ["SiteCode", "PublicationList", "DecisionCode", "PropDate", "ConfDate", "DesigDate"];
    const headerNames = {
      SiteCode: "Site Code",
      PublicationList: "First publication list",
      DecisionCode: "Code of the decision",
      PropDate: "SCI proposed date",
      ConfDate: "SCI confirmed date",
      DesigDate: "SAC designated date",
    };

    const { pageIndex, pageSize } = this.state;
    const pageCount = Math.ceil(changes.length / pageSize);
    const canPreviousPage = pageIndex > 0;
    const canNextPage = pageIndex < pageCount - 1;
    const pageData = changes.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

    let titles = columns.map(k => (
      <CTableHeaderCell scope="col" key={k}> {headerNames[k]} </CTableHeaderCell>
    ));

    let rows = [];
    for(let i in pageData)
      rows.push(
        <CTableRow key={"row_"+i}>
          {columns.map(k => {
            const v = pageData[i][k];
            if(k === "SiteCode")
              return (<CTableDataCell key={k}>{v + " - " + pageData[i].SiteName}</CTableDataCell>)
            else if(k === "PropDate" || k === "ConfDate" || k === "DesigDate")
              return (<CTableDataCell key={k}>{v && this.formatDate(v)}</CTableDataCell>)
            else if(k === "PublicationList")
              return (<CTableDataCell key={k}>{v?.replace(/,/g, ", ")}</CTableDataCell>)
            return (<CTableDataCell key={k}>{v}</CTableDataCell>)
          })}
        </CTableRow>
      )

    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 1}>
        <CRow className="py-3">
          <CForm id="edition_form">
            <CRow className="px-3 mb-4">
              <CCol sm={12} md={6} lg={6}>
                <label className="mb-3">Code of the decision</label><span className="mandatory">*</span>
                <CFormInput
                  className="mb-2"
                  name="decisionCode"
                  type="text"
                  maxLength={254}
                  placeholder="Code of the decision"
                  autoComplete="off"
                  onChange={(e) => this.onChangeField(e)}
                  defaultValue={changes[0]?.DecisionCode}
                />
              </CCol>
              <CCol sm={12} md={6} lg={6}>
                <label className="mb-3">SCI confirmed date</label><span className="mandatory">*</span>
                <div className="input-date">
                  <input
                    type="date"
                    name="ConfDate"
                    placeholder="dd/mm/yyyy"
                    required
                    onChange={(e) => this.onChangeField(e)}
                    defaultValue={changes[0]?.ConfDate}
                  />
                </div>
              </CCol>
            </CRow>
            <CRow className="px-3 mb-4">
              <p>Even when published in the same list, the confirmed date for some sites may differ by a few days.</p>
            </CRow>
          </CForm>
          <CTable>
            <CTableHead>
              <CTableRow>
                {titles}
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {rows}
            </CTableBody>
          </CTable>
          <CPagination>
            <CPaginationItem onClick={() => this.gotoPage(0)} disabled={!canPreviousPage}>
              <i className="fa-solid fa-angles-left"></i>
            </CPaginationItem>
            <CPaginationItem onClick={() => this.previousPage()} disabled={!canPreviousPage}>
              <i className="fa-solid fa-angle-left"></i>
            </CPaginationItem>
            <span>
              Page{' '}
              <strong>
                {pageIndex + 1} of {pageCount}
              </strong>{' '}
              ({changes.length === 1 ? changes.length + " result" : changes.length + " results"})
            </span>
            <CPaginationItem onClick={() => this.nextPage()} disabled={!canNextPage}>
              <i className="fa-solid fa-angle-right"></i>
            </CPaginationItem>
            <CPaginationItem onClick={() => this.gotoPage(pageCount - 1)} disabled={!canNextPage}>
              <i className="fa-solid fa-angles-right"></i>
            </CPaginationItem>
            <div className='pagination-rows'>
              <label className='form-label'>Rows per page</label>
              <select
                className='form-select'
                value={pageSize}
                onChange={e => this.setPageSize(Number(e.target.value))}
              >
                {[10, 20, 30, 40, 50].map(size => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </CPagination>
        </CRow>
      </CTabPane>
    )
  }

  sortComments() {
    this.state.comments.sort(
      (a, b) => b.Date && a.Date ? b.Date.localeCompare(a.Date) : {}
    );
  }

  renderComments() {
    let cmts = [];
    if (this.state.comments !== "noData") this.sortComments();
    cmts.push(
      this.state.newComment &&
      <div className="comment--item new" key={"cmtItem_new"}>
        <div className="comment--row">
          <div className="comment--text">
            <TextareaAutosize
              minRows={3}
              placeholder="Add a comment"
              className="comment--input"
              onChange={() => this.checkForChanges()}
            ></TextareaAutosize>
          </div>
          <div className="comment--icons">
            <CButton color="link" className="btn-link" onClick={(e) => this.addComment(e.currentTarget)}>
              Save
            </CButton>
            <CButton color="link" className="btn-icon" onClick={() => this.deleteCommentMessage()}>
              <i className="fa-regular fa-trash-can"></i>
            </CButton>
          </div>
        </div>
      </div>
    )
    if (this.state.comments !== "noData") {
      let lastYear = null;
      this.state.comments.forEach(c => {
        const dateString = c.EditedDate || c.Date;
        const currentYear = dateString.substring(0, 4);
        if (currentYear !== lastYear) {
          cmts.push(<div key={currentYear} className="year-separator"><span>{currentYear}</span></div>);
          lastYear = currentYear;
        }
        cmts.push(this.createCommentElement(c.Id, c.Comments, c.Date, c.Owner, c.Edited, c.EditedDate, c.EditedBy))
      })
    }
    return (
      <div className="attachments--group" id="changes_comments_site">
        {cmts}
        {(this.state.comments === "noData" || this.state.comments.length === 0) && !this.state.newComment &&
          <em>No comments</em>
        }
      </div>
    )
  }

  createCommentElement(id, comment, date, owner, edited, editeddate, editedby) {
    return (
      <div className="comment--item" key={"cmtItem_" + id} id={"cmtItem_" + id}>
        <div className="comment--row">
          <div className="comment--text">
            <TextareaAutosize id={id} disabled defaultValue={comment} className="comment--input"></TextareaAutosize>
          </div>
          <div className="comment--icons">
            <CButton color="link" className="btn-link btn-update" onClick={(e) => this.updateComment(e.currentTarget)}>
              Edit
            </CButton>
            <CButton color="link" className="btn-icon" onClick={(e) => this.deleteCommentMessage(e.currentTarget)}>
              <i className="fa-regular fa-trash-can"></i>
            </CButton>
          </div>
        </div>
        <label className="comment--date" htmlFor={id}>
          {date && owner && "Commented on " + date.slice(0, 10).split('-').reverse().join('/') + " by " + owner + "."}
          {((edited >= 1) && editeddate && editedby) &&
            " Last edited on " + editeddate.slice(0, 10).split('-').reverse().join('/') + " by " + editedby + "."
          }
        </label>
      </div>
    )
  }

  addNewComment() {
    this.setState({ newComment: true })
  }

  updateComment(target) {
    let input = target.closest(".comment--item").querySelector("textarea");
    let id = parseInt(input.id);
    if (target.innerText === "Edit") {
      input.disabled = false;
      input.readOnly = false;
      input.focus();
      target.innerText = "Save";
    } else {
      if (!input.value.trim()) this.showMessage("Add a comment");
      else this.saveComment(id, input, input.value, target);
    }
  }

  addComment(target) {
    let input = target.closest(".comment--item").querySelector("textarea");
    let comment = input.value;
    let currentDate = new Date().toISOString();
    if (!comment.trim()) {
      this.showMessage("Add a comment");
      return;
    }
    let body = {
      IdHeader: this.props.editionId,
      Comments: comment,
      Date: currentDate,
    }
    this.sendRequest(ConfigData.CLOCKWORK_ADD_COMMENTS, "POST", body)
      .then(response => response.json())
      .then((data) => {
        if (data?.Success) {
          let commentId = data.Data[data.Data.length - 1].Id;
          let cmts = this.state.comments === "noData" ? [] : this.state.comments;
          cmts.push({
            Comments: comment,
            Id: commentId,
            IdHeader: this.props.editionId,
            Date: currentDate,
            Owner: data.Data.find(a => a.Id === commentId).Owner,
          })
          this.setState({ comments: cmts, newComment: false })
        } else { this.showMessage("Error adding comment") }
      });
  }

  saveComment(id, input, comment, target) {
    let body = this.state.comments.find(a => a.Id === id);
    body.Comments = comment;
    this.sendRequest(ConfigData.CLOCKWORK_UPDATE_COMMENTS, "PUT", body)
      .then((data) => {
        if (data?.ok) {
          this.readResponse(data.body).then((json) => this.setState({ comments: json.Data }));
          input.disabled = true;
          input.readOnly = true;
          target.innerText = "Edit";
        } else { this.showMessage("Error saving comment") }
      })
  }

  deleteCommentMessage(target) {
    if (!target && this.state.newComment && document.querySelector(".comment--item.new textarea")?.value.trim() === "") {
      this.deleteComment();
    } else {
      this.props.updateModalValues("Delete Comment", "Are you sure you want to delete this comment?", "Continue", () => this.deleteComment(target), "Cancel", () => { })
    }
  }

  deleteComment(target) {
    if (target) {
      let input = target.closest(".comment--item").querySelector("textarea");
      let id = parseInt(input.getAttribute("id"));
      this.sendRequest(ConfigData.CLOCKWORK_DELETE_COMMENTS + "?commentId=" + id, "DELETE", "")
        .then((data) => {
          if (data?.ok) {
            let cmts = this.state.comments.filter(e => e.Id !== id);
            this.setState({ comments: cmts.length > 0 ? cmts : "noData" });
          } else { this.showMessage("Error deleting comment") }
        });
    } else {
      this.setState({ newComment: false });
    }
  }

  sortDocuments() {
    this.state.documents.sort(
      (a, b) => b.ImportDate && a.ImportDate ? b.ImportDate.localeCompare(a.ImportDate) : {}
    );
  }

  renderDocuments() {
    let docs = [];
    if (this.state.documents !== "noData") this.sortDocuments();
    docs.push(
      this.state.newDocument &&
      <div className="document--new" key={"docItem_new"}>
        <div className="document--item">
          <div className="document--row">
            <div className="input-file">
              <label htmlFor="uploadBtn">Select file</label>
              <input id="uploadBtn" type="file" name="Files" disabled={this.state.uploadingDocument} onChange={(e) => this.changeHandler(e)} accept={UtilsData.ACCEPTED_DOCUMENT_FORMATS} />
              {this.state.isSelected ? (
                <input id="uploadFile" placeholder={this.state.selectedFile.name} disabled="disabled" />
              ) : (<input id="uploadFile" placeholder="No file selected" disabled="disabled" />)}
            </div>
            <div className="document--icons">
              <CButton color="link" className="btn-link" disabled={this.state.uploadingDocument} onClick={() => this.handleSubmission()}>
                {this.state.uploadingDocument ? <CSpinner size="sm" className="mx-2" /> : <>Save</>}
              </CButton>
              <CButton color="link" className="btn-icon" disabled={this.state.uploadingDocument} onClick={() => this.deleteDocumentMessage()}>
                <i className="fa-regular fa-trash-can"></i>
              </CButton>
            </div>
          </div>
          <div className="document--comment">
            <TextareaAutosize minRows={3} placeholder="Add a comment (optional)" className="comment--input" disabled={this.state.uploadingDocument}></TextareaAutosize>
          </div>
        </div>
      </div>
    )
    if (this.state.documents !== "noData") {
      let lastYear = null;
      this.state.documents.forEach(d => {
        const dateString = d.EditedDate || d.ImportDate;
        const currentYear = dateString.substring(0, 4);
        if (currentYear !== lastYear) {
          docs.push(<div key={currentYear} className="year-separator"><span>{currentYear}</span></div>);
          lastYear = currentYear;
        }
        const name = d.OriginalName ?? d.Path;
        docs.push(this.createDocumentElement(d.ID, name, d.ImportDate, d.Username, d.Comment, d.Edited, d.EditedDate, d.EditedBy))
      })
    }
    return (
      <div className="attachments--group" id="changes_documents_site">
        {docs}
        {(this.state.documents === "noData" || this.state.documents.length === 0) && !this.state.newDocument &&
          <em>No documents</em>
        }
      </div>
    )
  }

  createDocumentElement(id, name, date, user, comment, edited, editeddate, editedby) {
    return (
      <div className="document--item" key={"docItem_" + id} id={"docItem_" + id} doc_id={id}>
        <div className="document--row">
          <div className="my-auto document--text">
            <div className="document--file">
              <CImage src={documentImg} className="ico--md me-2"></CImage>
              <span>{name?.replace(/^.*[\\\/]/, '')}</span>
            </div>
          </div>
          <div className="document--icons">
            <CButton color="link" className="btn-link" disabled={this.state.downloadingDocuments.includes(id)} onClick={() => this.downloadAttachments(id, name)}>
              {this.state.downloadingDocuments.includes(id) ? <CSpinner size="sm" className="mx-2" /> : <>Download</>}
            </CButton>
            <CButton color="link" className="btn-link btn-update" disabled={this.state.downloadingDocuments.includes(id)} onClick={(e) => this.updateDocument(e.currentTarget)}>
              Edit
            </CButton>
            <CButton color="link" className="btn-icon" disabled={this.state.downloadingDocuments.includes(id)} onClick={(e) => this.deleteDocumentMessage(e.currentTarget)}>
              <i className="fa-regular fa-trash-can"></i>
            </CButton>
          </div>
        </div>
        <div className="document--comment" hidden={!comment}>
          <TextareaAutosize id={id} disabled defaultValue={comment} className="comment--input"></TextareaAutosize>
        </div>
        <label className="comment--date" htmlFor={id}>
          {date && user && "Uploaded on " + date.slice(0, 10).split('-').reverse().join('/') + " by " + user + "."}
          {((edited >= 1) && editeddate && editedby) &&
            " Last edited on " + editeddate.slice(0, 10).split('-').reverse().join('/') + " by " + editedby + "."
          }
        </label>
      </div>
    )
  }

  downloadAttachments = (id, name) => {
    this.setState({ downloadingDocuments: [...this.state.downloadingDocuments, id] });
    this.dl.fetch(ConfigData.ATTACHMENTS_DOWNLOAD + "id=" + id + "&docuType=0")
    .then(data => {
      if (data?.ok) {
        data.blob().then(blobresp => {
          var blob = new Blob([blobresp], {type: "octet/stream"});
          var url = window.URL.createObjectURL(blob);
          let link = document.createElement("a");
          link.download = name;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          this.setState({ downloadingDocuments: this.state.downloadingDocuments.filter(a => a !== id) });
        })
      } else {
        this.showMessage("Error downloading file");
        this.setState({ downloadingDocuments: this.state.downloadingDocuments.filter(a => a !== id) });
      }
    })
  }

  addNewDocument() {
    this.setState({ newDocument: true })
  }

  updateDocument(target) {
    let input = target.closest(".document--item").querySelector("textarea");
    let id = parseInt(input.id);
    if (target.innerText === "Edit") {
      if (!input.value) input.parentElement.removeAttribute("hidden");
      input.disabled = false;
      input.readOnly = false;
      input.focus();
      target.innerText = "Save";
    } else {
      if (!input.value.trim()) this.showMessage("Add a comment");
      else this.saveDocumentComment(id, input, input.value, target);
    }
  }

  saveDocumentComment(id, input, comment, target) {
    this.sendRequest(ConfigData.CLOCKWORK_UPDATE_DOCUMENTS + "?documentId=" + id + "&comment=" + comment, "DELETE", "")
      .then((data) => {
        if (data?.ok) {
          this.readResponse(data.body).then((json) => this.setState({ documents: json.Data }));
          input.disabled = true;
          input.readOnly = true;
          target.innerText = "Edit";
        } else { this.showMessage("Error saving document comment") }
      })
  }

  deleteDocumentMessage(target) {
    if (!target && this.state.newDocument && !this.state.isSelected) {
      this.deleteDocument();
    } else {
      this.props.updateModalValues("Delete Document", "Are you sure you want to delete this document?", "Continue", () => this.deleteDocument(target), "Cancel", () => { })
    }
  }

  deleteDocument(target) {
    if (target) {
      let doc = target.closest(".document--item");
      let id = parseInt(doc.getAttribute("doc_id"));
      this.sendRequest(ConfigData.CLOCKWORK_DELETE_DOCUMENTS + "?documentId=" + id, "DELETE", "")
        .then((data) => {
          if (data?.ok) {
            let docs = this.state.documents.filter(e => e.ID !== id);
            this.setState({ documents: docs.length > 0 ? docs : "noData" });
          } else { this.showMessage("Error deleting document") }
        });
    } else {
      this.setState({ newDocument: false, isSelected: false, selectedFile: "" });
    }
  }

  changeHandler(e) {
    let formats = UtilsData.ACCEPTED_DOCUMENT_FORMATS;
    let file = e.currentTarget.closest("input").value;
    let extension = file.substring(file.lastIndexOf('.'), file.length) || file;
    if (file) {
      if (formats.includes(extension)) {
        this.setState({ selectedFile: e.target.files[0], isSelected: true });
      } else {
        e.currentTarget.closest("#uploadBtn").value = "";
        this.showMessage("File not valid, use a valid format: " + UtilsData.ACCEPTED_DOCUMENT_FORMATS);
      }
    } else {
      this.setState({ selectedFile: e.target.files[0], isSelected: false });
    }
  }

  async handleSubmission() {
    if (!this.state.selectedFile) {
      this.showMessage("Add a file");
      return;
    }
    const chunkSize = UtilsData.CHUNK_SIZE;
    const totalChunks = Math.ceil(this.state.selectedFile.size / chunkSize);
    const uploadId = 'upload-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const id = this.props.editionId
    const comment = document.querySelector(".document--new .document--comment textarea")?.value ?? "";

    this.setState({ uploadingDocument: true });

    try {
      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, this.state.selectedFile.size);
        const chunk = this.state.selectedFile.slice(start, end);
        const form = new FormData();
        form.append('chunk', chunk, this.state.selectedFile.name);
        const res = await this.dl.fetch(
          ConfigData.CLOCKWORK_DOCUMENTS_UPLOAD_CHUNK + "?uploadId=" + uploadId + "&chunkIndex=" + i,
          { method: 'POST', body: form, headers: {} }
        );
        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`Chunk ${i + 1} failed: HTTP ${res.status} — ${body}`);
        }
      }
      const finalRes = await this.dl.fetch(
        ConfigData.CLOCKWORK_DOCUMENTS_UPLOAD_FINALIZE + "?uploadId=" + uploadId + "&fileName=" + encodeURIComponent(this.state.selectedFile.name) + "&IdHeader=" + id + "&comment=" + encodeURIComponent(comment),
        { method: 'POST', headers: {} }
      );
      if (!finalRes.ok) {
        const body = await finalRes.text().catch(() => '');
        throw new Error(`Finalize failed: HTTP ${finalRes.status} — ${body}`);
      }
      const data = await finalRes.json();
      if (data?.Success) {
        let docs = this.state.documents === "noData" ? [] : this.state.documents;
        let newDocs = data.Data.filter(({ ID: id1 }) => !docs.some(({ ID: id2 }) => id2 === id1));
        for (let doc of newDocs) {
          docs.push({
            ID: doc.ID,
            IdHeader: this.props.editionId,
            Path: doc.Path,
            Username: doc.Username,
            ImportDate: doc.ImportDate,
            OriginalName: doc.OriginalName,
            Comment: doc.Comment,
          });
        }
        this.setState({ documents: docs, newDocument: false, isSelected: false, selectedFile: "", uploadingDocument: false });
      } else {
        this.showMessage("File upload failed - " + (data?.Message ?? "Unknown error"));
      }
    } catch (e) {
      this.showMessage(e.message);
    } finally {
      this.setState({ uploadingDocument: false });
    }
  }

  checkForChanges() {
    this.setState({ fieldChanged: false });
    return false;
  }

  checkUnsavedChanges() {
    return this.state.loading === false
      && ((this.state.newComment && document.querySelector(".comment--item.new textarea")?.value.trim() !== "")
        || (this.state.newDocument && this.state.isSelected)
        || (this.state.comments !== "noData" && document.querySelectorAll(".comment--item:not(.new) textarea[disabled]").length !== this.state.comments.length)
        || (this.state.documents !== "noData" && document.querySelectorAll(".document--item:not(.new) textarea[disabled]").length !== this.state.documents.length)
      );
  }

  warningUnsavedChanges(activeKey) {
    if (this.state.activeKey === 1 && this.state.fieldChanged) {
      this.messageBeforeClose(() => this.cleanEditFields(activeKey));
    }
    else if (this.state.activeKey === 2 && this.checkUnsavedChanges()) {
      this.messageBeforeClose(() => this.cleanUnsavedChanges(activeKey));
    }
    else {
      if (this.state.activeKey === 2) this.cleanDocumentsAndComments();
      this.setActiveKey(activeKey);
    }
  }

  messageBeforeClose(action, keepOpen) {
    this.props.updateModalValues("Unsaved Changes", "There are unsaved changes. Do you want to continue?", "Continue", action, "Cancel", () => { }, keepOpen);
  }

  getBody() {
    return Object.fromEntries(new FormData(document.getElementById("edition_form")));
  }

  onChangeField(e) {
    if (e.target.classList.contains('invalidField')) {
      e.target.classList.remove('invalidField');
    }
    this.checkForFieldChanges();
  }

  checkForFieldChanges() {
    let body = this.getBody();
    let original = Array.isArray(this.state.data) ? this.state.data[0] : null;
    if (!original) return false;
    if (
      body.decisionCode !== (original.DecisionCode ?? "")
      || body.ConfDate !== (original.ConfDate ?? "")
    ) {
      this.setState({ fieldChanged: true });
      return true;
    } else {
      this.setState({ fieldChanged: false });
      return false;
    }
  }

  isConfDateAfterDesigDate(confDate) {
    let sites = Array.isArray(this.state.data) ? this.state.data : [];
    return sites.some(site => site.DesigDate && new Date(confDate) > new Date(site.DesigDate));
  }

  checkEditionFields() {
    let body = this.getBody();
    if (!body.decisionCode) {
      this.showMessage("Add code of the decision");
      document.querySelector("#edition_form input[name='decisionCode']").classList.add('invalidField');
    }
    else if (body.decisionCode.includes(".") || body.decisionCode.includes("!") || body.decisionCode.includes("?")) {
      this.showMessage("Some special characters are not allowed for decision code: . ! ?");
      document.querySelector("#edition_form input[name='decisionCode']").classList.add('invalidField');
    }
    else if (!body.ConfDate) {
      this.showMessage("Add confirmed date");
      document.querySelector("#edition_form input[name='ConfDate']").classList.add('invalidField');
    }
    else if (this.isConfDateAfterDesigDate(body.ConfDate)) {
      this.showMessage("SCI confirmed date can't be later than SAC designated date");
      document.querySelector("#edition_form input[name='ConfDate']").classList.add('invalidField');
    }
    else {
      this.saveEditionFields(body);
    }
  }

  saveEditionFields(body) {
    let sites = Array.isArray(this.state.data) ? this.state.data : [];
    let sitecodes = sites.map(a => a.SiteCode).join(",");
    this.setState({ updatingData: true });
    let url = ConfigData.CLOCKWORK_EDITION_DATE;
    url += '?decisionCode=' + body.decisionCode;
    url += '&ConfDate=' + body.ConfDate;
    url += '&sitecodes=' + sitecodes;
    url += '&id=' + this.props.editionId;
    this.dl.fetch(url)
      .then(response => response.json())
      .then(data => {
        if (data?.Success) {
          let updatedData = sites.map(s => ({ ...s, DecisionCode: body.decisionCode, ConfDate: body.ConfDate }));
          this.setState({ data: updatedData, fieldChanged: false, updatingData: false });
        } else {
          this.setState({ updatingData: false });
          this.showMessage("Error: " + data.Message);
        }
      })
  }

  cleanEditFields(activeKey) {
    let original = Array.isArray(this.state.data) ? this.state.data[0] : null;
    let form = document.getElementById("edition_form");
    if (form && original) {
      form.decisionCode.value = original.DecisionCode ?? "";
      form.ConfDate.value = original.ConfDate ?? "";
    }
    if (activeKey) {
      this.setActiveKey(activeKey);
    }
    this.setState({ fieldChanged: false });
  }

  cleanUnsavedChanges(activeKey) {
    this.cleanDocumentsAndComments();
    if (activeKey) {
      this.setActiveKey(activeKey);
      document.querySelectorAll(".comment--input:not([disabled])").forEach((i) => {
        const container = i.closest(".document--item, .comment--item");
        const updateBtn = container?.querySelector(".btn-update");
        if (!updateBtn) return;
        if (!i.defaultValue) {
          i.parentElement.setAttribute("hidden", "");
        }
        i.value = i.defaultValue;
        i.disabled = true;
        updateBtn.innerText = "Edit";
      });
    }
  }

  cleanDocumentsAndComments() {
    this.deleteDocument();
    this.deleteComment();
  }

  sendRequest(url,method,body,path){
    const options = {
      method: method,
      headers: {
      'Content-Type': path? 'multipart/form-data' :'application/json',
      },
      body: JSON.stringify(body),
    };
    return this.dl.fetch(url, options)
  }
}
