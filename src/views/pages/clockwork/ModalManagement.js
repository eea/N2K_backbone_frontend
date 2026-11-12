import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';
import React, { Component, useState } from 'react';
import LineageDiagram from './LineageDiagram';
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
  CNav,
  CNavItem,
  CNavLink,
  CTabContent,
  CTabPane,
  CForm,
  CFormInput,
  CAlert,
  CCard,
  CImage
} from '@coreui/react'

import TextareaAutosize from 'react-textarea-autosize';
import documentImg from './../../../assets/images/file-text.svg';
import {DataLoader} from '../../../components/DataLoader';

export class ModalManagement extends Component {
  constructor(props) {
    super(props);
    this.dl = new(DataLoader);
  
    this.isDocumentsLoaded = false;
    this.isCommentsLoaded = false;
    this.isLineageLoaded = false;
  
    this.errorLoadingDocuments = false;
    this.errorLoadingComments = false;
    this.errorLoadingLineage = false

    this.state = {
      activeKey: 1,
      loading: false,
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      selectedFile: "",
      isSelected: false,
      lineage: {},
      message: "",
      fieldChanged: false,
      updatingData: false,
      editionId: null,
      savedConfirmation: false,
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
    if (this.isVisible() && this.isSingleSelected() && this.state.activeKey === 2 && !this.errorLoadingComments && !this.errorLoadingDocuments) {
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
    this.isCommentsLoaded = false;
    this.isDocumentsLoaded = false;
    this.isLineageLoaded = false;
    this.props.close(refresh);
    this.setState({
      activeKey: 1,
      loading: false,
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      selectedFile: "",
      isSelected: false,
      lineage: {},
      message: "",
      fieldChanged: false,
      editionId: null,
      savedConfirmation: false,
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

  formatDate(date) {
    date = new Date(date);
    var d = date.getDate();
    var m = date.getMonth() + 1;
    var y = date.getFullYear();
    date = (d <= 9 ? '0' + d : d) + '/' + (m <= 9 ? '0' + m : m) + '/' + y;
    return date;
  };

  isVisible(){
    return this.props.visible;
  }

  isSingleSelected() {
    return this.props.selectedCodes && this.props.selectedCodes.length === 1;
  }

  getEditionId() {
    return this.state.editionId ?? this.props.selectedCodes[0]?.Id ?? null;
  }

  canManageAttachments() {
    return this.isSingleSelected() && this.getEditionId() !== null;
  }

  isDocumentsLoading() {
    return Array.isArray(this.state.documents) && this.state.documents.length === 0;
  }

  isCommentsLoading() {
    return Array.isArray(this.state.comments) && this.state.comments.length === 0;
  }

  isLineage() {
    let site = this.props.selectedCodes[0];
    return this.isSingleSelected() && site.LineageChangeType !== "NoChanges";
  }

  renderModal() {
    return(
      <>
        <CModalHeader closeButton={false}>
          <CModalTitle>{this.isSingleSelected() ? (this.props.selectedCodes[0].SiteCode + " - " + this.props.selectedCodes[0].SiteName) : "SCI confirmed date"}</CModalTitle>
          <CCloseButton onClick={() => this.closeModal()} />
        </CModalHeader>
        <CModalBody >
          <CNav variant="tabs" role="tablist">
            <CNavItem>
              <CNavLink
                active={this.state.activeKey === 1}
                onClick={() => this.warningUnsavedChanges(1)}
              >
                Edit Fields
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
            {this.isSingleSelected() && this.isLineage() && (
              <CNavItem>
                <CNavLink
                  active={this.state.activeKey === 3}
                  onClick={() => this.setActiveKey(3)}
                >
                  Site Lineage
                </CNavLink>
              </CNavItem>
            )}
          </CNav>
          <CTabContent>
            {this.renderFields()}
            {this.renderAttachments()}
            {this.isLineage() && this.renderLineage()}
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
    if (this.isVisible() && this.isSingleSelected()) {
      if (!this.isCommentsLoaded && this.canManageAttachments())
        this.loadComments();
      if (!this.isDocumentsLoaded && this.canManageAttachments())
        this.loadDocuments();
      if (this.isLineage() && !this.isLineageLoaded)
        this.loadLineage();
    }
    return(
      <>
        <CModal scrollable="true" size="xl" visible={this.isVisible()} backdrop="static" onClose={()=>this.closeModal()}>
          {this.isVisible() && this.renderModal()}
        </CModal>
      </>
    )
  }

  loadComments() {
    if (this.isVisible() && this.isSingleSelected()) {
      this.isCommentsLoaded = true;
      this.dl.fetch(ConfigData.CLOCKWORK_GET_COMMENTS + "?id=" + this.getEditionId())
        .then(response => response.json())
        .then(data => {
          if (data?.Success) {
            this.setState({ comments: data.Data.length > 0 ? data.Data.filter(c => !c.Release) : "noData" });
          } else { this.errorLoadingComments = true }
        });
    }
  }

  loadDocuments() {
    if (this.isVisible() && this.isSingleSelected()) {
      this.isDocumentsLoaded = true;
      this.dl.fetch(ConfigData.CLOCKWORK_GET_DOCUMENTS + "?id=" + this.getEditionId())
        .then(response => response.json())
        .then(data => {
          if (data?.Success) {
            this.setState({ documents: data.Data.length > 0 ? data.Data.filter(d => !d.Release) : "noData" });
          } else { this.errorLoadingDocuments = true }
        });
    }
  }

  loadLineage() {
    if (this.isVisible() && this.isSingleSelected()) {
      this.isLineageLoaded = true;
      this.dl.fetch(ConfigData.CLOCKWORK_GET_LINEAGE + "siteCode=" + this.props.selectedCodes[0].SiteCode)
        .then(response => response.json())
        .then(data => {
          if (data?.Success) {
            this.setState({ lineage: data.Data });
          } else { this.errorLoadingLineage = true }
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

  renderFields() {
    let alreadyConfirmedCount = this.props.selectedCodes.filter(s => s.DecisionCode && s.ConfDate).length;
    return (
      <CTabPane role="tabpanel" aria-labelledby="home-tab" visible={this.state.activeKey === 1}>
        <CForm id="siteedition_form">
          <CRow className="py-3">
            <div className="release-group">
              {!this.isSingleSelected() && (
                <>
                  <CRow className="px-3 mb-4">
                    {alreadyConfirmedCount > 0 &&
                      <CAlert color="primary" className="mb-2">
                        {alreadyConfirmedCount} of {this.props.selectedCodes.length} selected sites already have a decision code and confirmed date. These will be overwritten.
                      </CAlert>
                    }
                    <div className="mb-2">
                      <b>{this.props.selectedCodes.length}</b> sites selected
                    </div>
                    <div>
                      {this.props.selectedCodes.map(a => <div>{a.SiteCode} - {a.SiteName}</div>)}
                    </div>
                  </CRow>
                </>
              )}
              <CForm id="release_form">
                {this.state.message && <CAlert color="danger">{this.state.message}</CAlert>}
                {this.isSingleSelected() && (
                  <>
                    <CRow className="px-3 mb-4">
                      <CCol sm={12} md={4} lg={4}>
                        <label className="mb-3">Site Code</label>
                        <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].SiteCode} />
                      </CCol>
                      <CCol sm={12} md={4} lg={4}>
                        <label className="mb-3">First publication list</label>
                        <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].PublicationList?.replace(/,/g, ", ")} />
                      </CCol>
                      <CCol sm={12} md={4} lg={4}>
                        <label className="mb-3">SCI proposed date</label>
                        <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].PropDate && this.formatDate(this.props.selectedCodes[0].PropDate)} />
                      </CCol>
                    </CRow>
                  </>
                )}
                <CRow className="px-3 mb-4">
                  <CCol sm={12} md={this.isSingleSelected() ? 4 : 6} lg={this.isSingleSelected() ? 4 : 6}>
                    <label className="mb-3">Code of the decision</label><span className="mandatory">*</span>
                    <CFormInput
                      className="mb-2"
                      name="decisionCode"
                      type="text"
                      maxLength={254}
                      placeholder="Code of the decision"
                      autoComplete="off"
                      onChange={(e) => this.onChangeField(e)}
                      defaultValue={this.isSingleSelected() ? this.props.selectedCodes[0].DecisionCode : null}
                    />
                  </CCol>
                  <CCol sm={12} md={this.isSingleSelected() ? 4 : 6} lg={this.isSingleSelected() ? 4 : 6}>
                    <label className="mb-3">SCI confirmed date</label><span className="mandatory">*</span>
                    <div className="input-date">
                      <input
                        type="date"
                        name="ConfDate"
                        placeholder="dd/mm/yyyy"
                        required
                        onChange={(e) => this.onChangeField(e)}
                        defaultValue={this.isSingleSelected() ? this.props.selectedCodes[0].ConfDate : null}
                      />
                    </div>
                  </CCol>
                  {this.isSingleSelected() && (
                    <CCol sm={12} md={4} lg={4}>
                      <label className="mb-3">SAC designated date</label>
                      <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].DesigDate && this.formatDate(this.props.selectedCodes[0].DesigDate)} />
                    </CCol>
                  )}
                </CRow>
                {this.isSingleSelected() && this.props.selectedCodes[0].SCIOverwriten ? (
                  <CRow className="px-3 mb-4">
                    <p>SCI confirmed date inherited</p>
                  </CRow>
                ) : ((this.isSingleSelected() && this.props.selectedCodes[0].ConfDate) || this.state.savedConfirmation) ? (
                  <CRow className="px-3 mb-4">
                    <p>Even when published in the same list, the confirmed date for some sites may differ by a few days.</p>
                  </CRow>
                ) : null}
              </CForm>
            </div>
          </CRow>
        </CForm>
      </CTabPane>
    )
  }

  renderAttachments() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 2}>
        <CRow className="py-3">
          {!this.canManageAttachments() ? (
            <CCol>
              <p className="text-center mt-5">Assign a decision code before uploading documents and comments</p>
            </CCol>
          ) : (
            <>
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
            </>
          )}
        </CRow>
      </CTabPane>
    )
  }

  renderLineage() {
    let lineage = this.props.selectedCodes[0].LineageChangeType;
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 3}>
        <CRow className="py-3">
          {Object.keys(this.state.lineage).length === 0 ?
            <div className="loading-container"><em>Loading...</em></div>
            : 
            <div>
              <LineageDiagram type={lineage} lineage={this.state.lineage} />
            </div>
          }
        </CRow>
      </CTabPane>
    )
  }

  checkEditionFields() {
    let body = Object.fromEntries(new FormData(document.getElementById("release_form")));
    if(!body.decisionCode) {
      this.showMessage("Add code of the decicion");
      document.querySelector("#release_form input[name='decisionCode']").classList.add('invalidField');
    }
    else if(body.decisionCode.includes(".") || body.decisionCode.includes("!") || body.decisionCode.includes("?")) {
      this.showMessage("Some special characters are not allowed for decision code: . ! ?");
      document.querySelector("#release_form input").classList.add('invalidField');
    }
    else if(!body.ConfDate) {
      this.showMessage("Add confirmed date");
      document.querySelector("#release_form input[name='ConfDate']").classList.add('invalidField');
    }
    else if(this.isConfDateAfterDesigDate(body.ConfDate)) {
      let earliestDesigDate = this.getEarliestDesigDate();
      this.showMessage("SCI confirmed date can't be later than SAC designated date" + (earliestDesigDate ? " (" + this.formatDate(earliestDesigDate) + ")" : ""));
      document.querySelector("#release_form input[name='ConfDate']").classList.add('invalidField');
    }
    else {
      this.addConfirmationDate();
    }
  };

  getEarliestDesigDate() {
    let desigDates = this.props.selectedCodes.map(site => site.DesigDate).filter(Boolean);
    if (desigDates.length === 0) return null;
    return desigDates.reduce((earliest, date) => new Date(date) < new Date(earliest) ? date : earliest);
  }

  isConfDateAfterDesigDate(confDate) {
    return this.props.selectedCodes.some(site => site.DesigDate && new Date(confDate) > new Date(site.DesigDate));
  }

  onChangeField(e) {
    if (e.target.classList.contains('invalidField')) {
      e.target.classList.remove('invalidField');
    }
    this.setState({ savedConfirmation: false });
    this.checkForChanges();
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
      IdHeader: this.getEditionId(),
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
            IdHeader: this.getEditionId(),
            Id: commentId,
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
    const id = this.getEditionId()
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
            IdHeader: this.getEditionId(),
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

  getBody() {
    return Object.fromEntries(new FormData(document.getElementById("release_form")));
  }

  checkForChanges() {
    let body = this.getBody();
    let original = this.props.selectedCodes[0];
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

  cleanEditFields(activeKey) {
    let original = this.props.selectedCodes[0];
    let form = document.getElementById("release_form");
    
    form.decisionCode.value = original.DecisionCode ?? "";
    form.ConfDate.value = original.ConfDate ?? "";

    if (activeKey) {
      this.setActiveKey(activeKey);
    }
    this.setState({ fieldChanged: false });
  }

  showMessage(text) {
    this.setState({message: text});
    setTimeout(() => {
      this.setState({message: null});
    }, UtilsData.MESSAGE_TIMEOUT);
  };

  addConfirmationDate(){
    let body = Object.fromEntries(new FormData(document.getElementById("release_form")));
    let sitecodes = this.props.selectedCodes.map(a=>a.SiteCode).join(",");
    this.setState({updatingData: true});
    body.sitecode = sitecodes;
    let url = ConfigData.CLOCKWORK_EDITION_DATE;
    url += '?decisionCode=' + body.decisionCode;
    url += '&ConfDate=' + body.ConfDate;
    url += '&sitecodes=' + sitecodes;
    url += '&Id=-1';
    this.dl.fetch(url)
    .then(response => response.json())
    .then(data => {
      if(data?.Success) {
        this.setState({ fieldChanged: false, updatingData: false, editionId: data.Data, savedConfirmation: true });
      } else { this.showMessage("Error: " + data.Message) }
    })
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
