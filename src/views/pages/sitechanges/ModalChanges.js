import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';
import React, { Component } from 'react';
import Select from 'react-select';
import {
  CButton,
  CCol,
  CRow,
  CNav,
  CNavItem,
  CNavLink,
  CSidebarNav,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
  CTableFoot,
  CImage,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CCloseButton,
  CTabContent,
  CTabPane,
  CTooltip,
  CCollapse,
  CCard,
  CAlert,
  CForm,
  CFormInput,
  CSpinner,
} from '@coreui/react'

import TextareaAutosize from 'react-textarea-autosize';

import { ConfirmationModal } from './components/ConfirmationModal';
import justificationRequiredImg from './../../../assets/images/exclamation.svg'
import documentImg from './../../../assets/images/file-text.svg'

import MapViewer from '../../../components/MapViewer'

import { DataLoader } from '../../../components/DataLoader';
export class ModalChanges extends Component {
  constructor(props) {
    super(props);
    this.dl = new (DataLoader);

    this.isLoadingFields = false;
    this.isLoadingData = false;
    this.isLoadingComments = false;
    this.isLoadingDocuments = false;
    this.isLoadingRelease = false;

    this.errorLoadingFields = false;
    this.errorLoadingComments = false;
    this.errorLoadingDocuments = false;
    this.errorLoadingRelease = false;

    this.versionChanged = false;
    this.currentVersion = props.version;

    this.state = {
      activeKey: 1,
      loading: true,
      data: {},
      levels: [this.props.level ? this.props.level : "Critical"],
      bookmark: "",
      bookmarks: [],
      bookmarkUpdate: false,
      comments: [],
      documents: [],
      showDetail: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      justificationRequired: false,
      lastRelease: null,
      updateOnClose: false,
      selectedFile: "",
      isSelected: false,
      notValidComment: "",
      notValidDocument: "",
      errorLoading: false,
      generalError: "",
      fields: {},
      isDeleted: false,
      informedFields: [],
      notValidField: [],
      fieldChanged: false,
      regions: [],
      types: [],
      updatingData: false,
      changingStatus: null,
      notValidBioRegion: "",
      invalidBioRegionRows: [],
      modalValues: {
        visibility: false,
        close: () => {
          this.setState({
            modalValues: {
              visibility: false
            }
          });
        }
      },
      siteTypeValue: "",
      siteRegionValue: "",
      showCopyTooltip: false,
    };
  }

  componentDidUpdate() {
    if(this.isVisible() && !this.state.loading && this.state.activeKey === 4  && !this.errorLoadingComments && !this.errorLoadingDocuments) {
      this.attachmentsHeight();
      window.addEventListener("resize", () => {this.attachmentsHeight()});
    }
  }

  attachmentsHeight = () => {
    let height = document.querySelector(".modal-body").offsetHeight - document.querySelector(".modal-body .nav").offsetHeight - document.querySelector("#modal_justification_req").parentElement.offsetHeight - document.querySelector(".attachments--title").offsetHeight - (document.querySelector(".alert-primary") ? document.querySelector(".alert-primary").offsetHeight + 16 : 0 ) - 80;
    if(document.querySelector(".document--list").scrollHeight > height) {
      document.querySelector(".document--list").style.height = height + "px";
    }
    else {
      document.querySelector(".document--list").style.height = "";
    }
    if(document.querySelector(".comment--list").scrollHeight > height) {
      document.querySelector(".comment--list").style.height = height + "px";
    }
    else {
      document.querySelector(".comment--list").style.height = "";
    }
  }

  setActiveKey(val) {
    this.setState({ activeKey: val })
  }

  close() {
    this.setActiveKey(1);
    this.setState({
      levels: [this.props.level ? this.props.level : "Critical"],
      bookmark: "",
      showDetail: "",
      data: {},
      loading: true,
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      isSelected: false,
      selectedFile: "",
      notValidField: [],
      fieldChanged: false,
      fields: {},
      siteTypeValue: "",
      siteRegionValue: "",
      errorLoading: false,
      updatingData: false,
      changingStatus: null,
      notValidBioRegion: "",
      invalidBioRegionRows: [],
    });
    this.props.close();
  }

  isVisible() {
    return this.props.visible;
  }

  toggleDetail(key) {
    if (this.state.showDetail.includes(key)) {
      this.setState({ showDetail: this.state.showDetail.filter((a) => a !== key) });
    } else {
      this.setState({ showDetail: [...this.state.showDetail, key] });
    }
  }

  showErrorMessage(target, message) {
    if (target === "comment") {
      this.setState({ notValidComment: message });
      setTimeout(() => {
        this.setState({ notValidComment: "" });
      }, UtilsData.MESSAGE_TIMEOUT);
    }
    else if (target === "document") {
      this.setState({ notValidDocument: message });
      setTimeout(() => {
        this.setState({ notValidDocument: "" });
      }, UtilsData.MESSAGE_TIMEOUT);
    }
    else if (target === "fields") {
      this.setState({ notValidField: message });
      setTimeout(() => {
        this.setState({ notValidField: "" });
      }, UtilsData.MESSAGE_TIMEOUT);
    }
    else if (target === "general") {
      this.setState({ generalError: message });
      setTimeout(() => {
        this.setState({ generalError: "" });
      }, UtilsData.MESSAGE_TIMEOUT);
    }
    else if (target === "bioregion") {
      this.setState({ notValidBioRegion: message });
      setTimeout(() => {
        this.setState({ notValidBioRegion: "" });
      }, UtilsData.MESSAGE_TIMEOUT);
    }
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
      if (!input.value.trim()) {
        this.showErrorMessage("comment", "Add a comment");
      }
      else {
        this.saveComment(id, input, input.value, target);
      }
    }
  }

  addComment(target) {
    let input = target.closest(".comment--item").querySelector("textarea");
    let comment = input.value;
    let currentDate = new Date().toISOString();
    if (!comment.trim()) {
      this.showErrorMessage("comment", "Add a comment");
    }
    else {
      let body = {
        "SiteCode": this.state.data.SiteCode,
        "Version": this.state.data.Version,
        "Comments": comment,
        "Date": currentDate,
      }

      this.sendRequest(ConfigData.ADD_COMMENT, "POST", body)
        .then(response => response.json())
        .then((data) => {
          if (data?.Success) {
            let commentId = Math.max(...data.Data.map(e => e.Id));
            let cmts = this.state.comments === "noData" ? [] : this.state.comments;
            cmts.push({
              Comments: comment,
              SiteCode: this.state.data.SiteCode,
              Version: this.state.data.Version,
              Id: commentId,
              Date: currentDate,
              Owner: data.Data.find(a => a.Id === commentId).Owner,
            })
            this.setState({ comments: cmts, newComment: false })
          }
          else {
            this.showErrorMessage("comment", "Error adding comment");
          }
        });
      this.loadComments();
    }
  }

  saveComment(id, input, comment, target) {
    let body = this.state.comments.find(a => a.Id === id);
    body.Comments = comment;
    this.sendRequest(ConfigData.UPDATE_COMMENT, "PUT", body)
      .then((data) => {
        if (data?.ok) {
          this.readResponse(data.body).then((json) => {
            this.setState({ comments: json.Data })
          });

          input.disabled = true;
          input.readOnly = true;
          target.innerText = "Edit";
        }
        else {
          this.showErrorMessage("comment", "Error saving comment")
        }
      })
    this.loadComments();
  }

  deleteCommentMessage(target) {
    if (!target && this.state.newComment && document.querySelector(".comment--item.new textarea")?.value.trim() === "") {
      this.deleteComment();
    }
    else {
      this.props.updateModalValues("Delete Comment", "Are you sure you want to delete this comment?", "Continue", () => this.deleteComment(target), "Cancel", () => { })
    }
  }

  deleteComment(target) {
    if (target) {
      let input = target.closest(".comment--item").querySelector("textarea");
      let id = parseInt(input.getAttribute("id"));
      let body = id;
      this.sendRequest(ConfigData.DELETE_COMMENT, "DELETE", body)
        .then((data) => {
          if (data?.ok) {
            let cmts = this.state.comments.filter(e => e.Id !== id);
            this.setState({ comments: cmts.length > 0 ? cmts : "noData" });
            
          }
          else {
            this.showErrorMessage("comment", "Error deleting comment")
          }
        });
    }
    else {
      this.setState({ newComment: false });
    }
  }

  addNewDocument() {
    this.setState({ newDocument: true })
  }

  updateDocument(target) {
    let input = target.closest(".document--item").querySelector("textarea");
    let id = parseInt(input.id);
    if (target.innerText === "Edit") {
      if (!input.value) {
        input.parentElement.removeAttribute("hidden");
      }
      input.disabled = false;
      input.readOnly = false;
      input.focus();
      target.innerText = "Save";
    } else {
      if (!input.value.trim()) {
        this.showErrorMessage("document", "Add a comment");
      }
      else {
        this.saveDocumentComment(id, input, input.value, target);
      }
    }
  }

  saveDocumentComment(id, input, comment, target) {
    this.sendRequest(ConfigData.UPDATE_ATTACHED_FILE + "?justificationId=" + id + "&comment=" + comment, "DELETE", "")
      .then((data) => {
        if (data?.ok) {
          this.readResponse(data.body).then((json) => {
            this.setState({ documents: json.Data })
          });

          input.disabled = true;
          input.readOnly = true;
          target.innerText = "Edit";
        }
        else {
          this.showErrorMessage("document", "Error saving document comment")
        }
      })
    this.loadDocuments();
  }

  deleteDocumentMessage(target) {
    if (!target && this.state.newDocument && !this.state.isSelected) {
      this.deleteDocument();
    }
    else {
      this.props.updateModalValues("Delete Document", "Are you sure you want to delete this document?", "Continue", () => this.deleteDocument(target), "Cancel", () => { })
    }
  }

  deleteDocument(target) {
    if (target) {
      let doc = target.closest(".document--item");
      let id = parseInt(doc.getAttribute("doc_id"));
      this.sendRequest(ConfigData.DELETE_ATTACHED_FILE + "?justificationId=" + id, "DELETE", "")
        .then((data) => {
          if (data?.ok) {
            let docs = this.state.documents.filter(e => e.Id !== id);
            this.setState({ documents: docs.length > 0 ? docs : "noData" });
          }
          else {
            this.showErrorMessage("document", "Error deleting document")
          }
        });
    }
    else {
      this.setState({ newDocument: false, isSelected: false, selectedFile: "", notValidDocument: "" });
    }
  }

  changeHandler(e) {
    let formats = UtilsData.ACCEPTED_DOCUMENT_FORMATS;
    let file = e.currentTarget.closest("input").value;
    let extension = file.substring(file.lastIndexOf('.'), file.length) || file;
    if(file) {
      if (formats.includes(extension)) {
        this.setState({ selectedFile: e.target.files[0], isSelected: true });
      }
      else {
        e.currentTarget.closest("#uploadBtn").value = "";
        this.showErrorMessage("document", "File not valid, use a valid format: " + UtilsData.ACCEPTED_DOCUMENT_FORMATS);
      }
    }
    else {
      this.setState({ selectedFile: e.target.files[0], isSelected: false });
    }
  }

  async handleSubmission() {
    if (!this.state.selectedFile) {
      this.showErrorMessage("document", "Add a file");
      return;
    }

    const chunkSize = UtilsData.CHUNK_SIZE;
    const totalChunks = Math.ceil(this.state.selectedFile.size / chunkSize);
    const uploadId = 'upload-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    const siteCode = this.state.data.SiteCode;
    const version = this.state.data.Version;
    const comment = document.querySelector(".document--new .document--comment textarea")?.value ?? "";

    this.setState({ uploadingDocument: true, notValidDocument: "" });

    try {
      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, this.state.selectedFile.size);
        const chunk = this.state.selectedFile.slice(start, end);

        const form = new FormData();
        form.append('chunk', chunk, this.state.selectedFile.name);

        const res = await this.dl.fetch(
          ConfigData.ATTACHED_FILE_UPLOAD_CHUNK + "?uploadId=" + uploadId + "&chunkIndex=" + i,
          { method: 'POST', body: form, headers: {} }
        );

        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`Chunk ${i + 1} failed: HTTP ${res.status} — ${body}`);
        }
      }

      const finalRes = await this.dl.fetch(
        ConfigData.ATTACHED_FILE_FINALIZE_UPLOAD + "?uploadId=" + uploadId + "&fileName=" + encodeURIComponent(this.state.selectedFile.name) + "&sitecode=" + siteCode + "&version=" + version + "&comment=" + encodeURIComponent(comment),
        { method: 'POST', headers: {} }
      );

      if (!finalRes.ok) {
        const body = await finalRes.text().catch(() => '');
        throw new Error(`Finalize failed: HTTP ${finalRes.status} — ${body}`);
      }

      const data = await finalRes.json();

      if (data?.Success) {
        let docs = this.state.documents === "noData" ? [] : this.state.documents;
        let newDocs = data.Data.filter(({ Id: id1 }) => !docs.some(({ Id: id2 }) => id2 === id1));
        for (let doc of newDocs) {
          docs.push({
            Id: doc.Id,
            SiteCode: siteCode,
            Version: version,
            Path: doc.Path,
            Username: doc.Username,
            ImportDate: doc.ImportDate,
            OriginalName: doc.OriginalName,
            Comment: doc.Comment,
          });
        }
        this.setState({ documents: docs, newDocument: false, isSelected: false, selectedFile: "", uploadingDocument: false });
      } else {
        this.showErrorMessage("document", "File upload failed - " + (data?.Message ?? "Unknown error"));
      }

    } catch (e) {
      this.showErrorMessage("document", e.message);
    } finally {
      this.setState({ uploadingDocument: false });
    }
  }

  handleJustRequired() {
    let body = [{
      "SiteCode": this.state.data.SiteCode,
      "VersionId": this.state.data.Version,
      "Justification": !this.state.justificationRequired,
    }];
    this.sendRequest(ConfigData.MARK_AS_JUSTIFICATION_REQUIRED, "POST", body)
      .then((data) => {
        if (data?.ok) {
          this.setState({ justificationRequired: !this.state.justificationRequired})
          this.state.updateOnClose = true;
          return data;
        }
        else {
          this.showErrorMessage("Justification Missing", "Update failed");
          return data;
        }
      });
  }

  filteredValuesTable(changes) {
    let informedFields = [];
    changes.map(c => {
      for (let key in c) {
        if (key === "Fields")
          informedFields.push(key)
        else
          if (c[key] != null)
            informedFields.push(key)
      }
    })
    let filteredChanges = changes.map(c => {
      for (let key in c) {
        if (!informedFields.includes(key))
          delete c[key]
      }
      return c
    })
    return filteredChanges;
  }

  checkTableUnits(type, field) {
    if (type.toLowerCase().includes("area") || type.toLowerCase().includes("length")) {
      let unit = type.toLowerCase().includes("area") ? " (ha)" : " (km)"
      field = (field === "Reference" || field === "Submission") ? field + unit : field;
    }
    if (type.toLowerCase().includes("population")) {
      const populationFields = ["reference", "submission"]
      field = populationFields.includes(field.toLowerCase()) ? field + " (pop)" : field;
    }
    return field;
  }

  renderValuesTable(changes, type) {
    const colorizeValue = (num) => {
      if (Number(num) > 0)
        return UtilsData.COLORS.Green
      if (Number(num) < 0)
        return UtilsData.COLORS.Red
      if (Number(num) == 0)
        return UtilsData.COLORS.White
    }
    changes = this.filteredValuesTable(changes);
    let heads = Object.keys(changes[0]).filter(v => v !== "ChangeId" && v !== "Fields");
    let fields = Object.keys(changes[0]["Fields"]);
    let titles = heads.concat(fields).map(v => { return (<CTableHeaderCell scope="col" key={v}> {this.checkTableUnits(type, v)} </CTableHeaderCell>) });
    let rows = [];
    for (let i in changes) {
      let values = heads.map(v => changes[i][v]).concat(fields.map(v => changes[i]["Fields"][v]));
      let pos = [fields.indexOf("Difference"), fields.indexOf("Percentage")].filter(p => p >= 0).map(p => p + heads.length)
      rows.push(
        <CTableRow key={"row_" + i}>
          {values.map((v, index) => {
            if (fields.includes("Difference") || fields.includes("Percentage")) {
              return (<CTableDataCell key={v + "_" + index}
                style={{ backgroundColor: (pos.includes(index) ? colorizeValue(v) : "") }}>
                {(Number.isNaN(parseFloat(v)) || v.match(/[A-Z]/g)) ? v : Number(v)} </CTableDataCell>)
            }
            else if (UtilsData.LINEAGETYPES.includes(type)) {
              return (<CTableDataCell key={v + "_" + index}>{v.split(",").map((a, i) => <>{i > 0 && ", "} <a href={"/#/sdf?site=" + a + "&type=" + fields[index].toLowerCase()} target="_blank">{a}</a></>)}</CTableDataCell>)
            }
            // Remove for next year
            else if (type === "Relative surface Decrease" && heads.concat(fields).indexOf("Reference") === index && v === "significant") {
              return (<CTableDataCell key={v + "_" + index}></CTableDataCell>)
            }
            else
              return (<CTableDataCell key={v + "_" + index}>{v} </CTableDataCell>)
          })}
        </CTableRow>
      )
    }
    return (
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
    )
  }

  renderChangeList() {
    let levels = this.state.levels;
    let list = [];
    for (let l in levels) {
      let changes = this.state.data[levels[l]][this.state.bookmark];
      let level = levels[l];
      for (let i in changes) {
        if (!Array.isArray(changes[i])) break;
        for (let j in changes[i]) {
          let title = "";
          title += (title ? ' - ' : "") + (changes[i][j].ChangeType ? changes[i][j].ChangeType : "");
          title += changes[i].FieldName ? ' - ' + changes[i][j].FieldName : "";
          list.push({
            level: level.toLowerCase(),
            element: (
              <div key={"change_" + levels[l] + "_" + j + "_" + title} className="collapse-container">
                <div className="d-flex gap-2 align-items-center justify-content-between" key={i + "_" + j}>
                  <div>
                    <span className={"badge badge--" + level.toLocaleLowerCase() + " me-2"}>{level}</span>
                    <span className="me-3"> {title} {(changes[i][j].ChangeCategory === "Species" || changes[i][j].ChangeCategory === "Habitats") && " (" + changes[i][j].ChangedCodesDetail.length + ")"}</span>
                  </div>
                  <div>
                    {this.state.data.Status === "Pending"
                      && ((changes[i][j].ChangeCategory == "Lineage" || UtilsData.LINEAGETYPES.includes(changes[i][j].ChangeType))
                      && this.props.lineageChangeType !== "NoChanges" && this.props.lineageChangeType !== "NoGeometryReported"
                      && this.props.lineageChangeType !== "NewGeometryReported")
                      &&
                      <>
                        <CButton color="link" href={"/#/sitelineage/management?country=" + this.props.country + "&sitecode=" + this.props.item} className="btn-link--dark text-nowrap">
                          Review Lineage
                        </CButton>
                        <span>|</span>
                      </>
                    }
                    <CButton color="link" className="btn-link--dark text-nowrap" onClick={() => this.toggleDetail(changes[i][j].ChangeCategory + title)}>
                      {(this.state.showDetail.includes(changes[i][j].ChangeCategory + title)) ? "Hide detail" : "View detail"}
                    </CButton>
                  </div>
                </div>
                <CCollapse visible={this.state.showDetail.includes(changes[i][j].ChangeCategory + title)}>
                  <CCard>
                    {this.state.showDetail && this.renderValuesTable(changes[i][j].ChangedCodesDetail, changes[i][j].ChangeType)}
                  </CCard>
                </CCollapse>
              </div>
            )
          });
        }
      }
    }
    const order = ['critical', 'warning', 'info'];
    list.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
    return (
      <>
        {list.map(item => item.element)}
      </>
    )
  }

  setBookmark(val) {
    this.setState({ bookmark: val, bookmarkUpdate: false });
  }

  bookmarkIsEmpty(bookmark) {
    let isEmpty = true;
    for (let i in bookmark) {
      isEmpty = Array.isArray(bookmark[i]) ? isEmpty && (bookmark[i].length === 0) : isEmpty;
    }
    return isEmpty;
  }

  renderBookmarks() {
    let bookmarks = [];
    let levels = this.state.levels;
    for (let l in levels) {
      for (let i in this.state.data[levels[l]]) {
        if (!this.bookmarkIsEmpty(this.state.data[levels[l]][i])) {
          if (!bookmarks.includes(i)) {
            if (i == "SiteInfo")
              bookmarks = [i].concat(bookmarks);
            else
              bookmarks.push(i);
          }
        }
      }
      if ((!this.state.bookmark && bookmarks.length > 0) || this.state.bookmarkUpdate) {
        const priorityBookmarks = ["SiteInfo", "Habitats", "Sites"];
        const getBookmark = (bookmarkOptions) => {
          let result = bookmarkOptions.filter(op => bookmarks.includes(op));
          if (result.length >= 1)
            return result[0];
          return bookmarks[0];
        }
        this.setBookmark(getBookmark(priorityBookmarks));
      }
    }

    return (
      <CSidebarNav className="pe-4">
        {bookmarks.includes("SiteInfo") &&
          <li className="nav-item mb-1">
            <a className={"nav-link" + (this.state.bookmark === "SiteInfo" ? " active" : "")} onClick={() => this.setBookmark("SiteInfo")}>
              <i className="fa-solid fa-bookmark"></i>
              Site info
            </a>
          </li>
        }
        {bookmarks.includes("Habitats") &&
          <li className="nav-item mb-1">
            <a className={"nav-link" + (this.state.bookmark === "Habitats" ? " active" : "")} onClick={() => this.setBookmark("Habitats")}>
              <i className="fa-solid fa-bookmark"></i>
              Habitats
            </a>
          </li>
        }
        {bookmarks.includes("Species") &&
          <li className="nav-item mb-1">
            <a className={"nav-link" + (this.state.bookmark === "Species" ? " active" : "")} onClick={() => this.setBookmark("Species")}>
              <i className="fa-solid fa-bookmark"></i>
              Species
            </a>
          </li>
        }
      </CSidebarNav>
    )
  }

  setLevel(level) {
    let levels = this.state.levels;
    if (levels.includes(level)) {
      levels = levels.filter(e => e !== level);
    } else {
      levels.push(level);
    }
    let bookmarkExists = false;
    for (let l in levels) {
      const levelBookmarks = this.state.data[levels[l]] || {};
      if (
        this.state.bookmark &&
        levelBookmarks[this.state.bookmark] &&
        !this.bookmarkIsEmpty(levelBookmarks[this.state.bookmark])
      ) {
        bookmarkExists = true;
        break;
      }
    }
    this.setState({ levels, bookmark: bookmarkExists ? this.state.bookmark : "", bookmarkUpdate: !bookmarkExists});
  }

  renderChanges() {
    return (
      <CTabPane className="tab-changes" role="tabpanel" aria-labelledby="home-tab" visible={this.state.activeKey === 1}>
        <CRow className="p-3">
          <CCol xs="auto">
            <CSidebarNav className="pe-5">
              <li className="nav-item">
                <div className="checkbox">
                  <input type="checkbox" className="input-checkbox" id="modal_check_critical" onClick={(e) => this.setLevel("Critical")} checked={this.state.levels.includes("Critical")} readOnly />
                  <label htmlFor="modal_check_critical" className="input-label badge color--critical">Critical</label>
                </div>
              </li>
              <li className="nav-item">
                <div className="checkbox">
                  <input type="checkbox" className="input-checkbox" id="modal_check_warning" onClick={(e) => this.setLevel("Warning")} checked={this.state.levels.includes("Warning")} readOnly />
                  <label htmlFor="modal_check_warning" className="input-label badge color--warning">Warning</label>
                </div>
              </li>
              <li className="nav-item">
                <div className="checkbox">
                  <input type="checkbox" className="input-checkbox" id="modal_check_info" onClick={(e) => this.setLevel("Info")} checked={this.state.levels.includes("Info")} readOnly />
                  <label htmlFor="modal_check_info" className="input-label badge color--info">Info</label>
                </div>
              </li>
            </CSidebarNav>
          </CCol>
          <CCol>
            <CRow>
              <CCol xs="auto">
                {this.renderBookmarks()}
              </CCol>
              <CCol>
                {this.renderChangeList()}
              </CCol>
            </CRow>
          </CCol>
        </CRow>
      </CTabPane>
    )
  }

  sortComments() {
    this.state.comments.sort(
      (a, b) => b.Date && a.Date ?
        b.Date.localeCompare(a.Date)
        : {}
    );
  }

  renderComments(target) {
    let cmts = [];
    let filteredComments = [];
    if (this.state.comments !== "noData") {
      this.sortComments();
      if (target == "country") {
        filteredComments = this.state.comments?.filter(c => c.Release)
      } else {
        filteredComments = this.state.comments?.filter(c => !c.Release)
      }
    }
    cmts.push(
      target == "site" && this.state.newComment &&
      <div className="comment--item new" key={"cmtItem_new"}>
        <div className="comment--row">
          <div className="comment--text">
            <TextareaAutosize
              minRows={3}
              placeholder="Add a comment"
              className="comment--input"
              onChange={({ target }) => this.checkForChanges()}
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
      filteredComments.forEach(c => {
        const dateString = c.EditedDate || c.Date;
        const currentYear = dateString.substring(0, 4);
        if (currentYear !== lastYear) {
          cmts.push(
            <div key={currentYear} className="year-separator">
              <span>{currentYear}</span>
            </div>
          );
          lastYear = currentYear;
        }
        cmts.push(
          this.createCommentElement(c.Id, c.Comments, c.Date, c.Owner, c.Edited, c.EditedDate, c.EditedBy, target)
        )
      })
    }
    return (
      <div className="attachments--group" id={"changes_comments_" + target}>
        {cmts}
        {filteredComments.length == 0 && !this.state.newComment &&
          <em>No comments</em>
        }
      </div>
    )
  }

  createCommentElement(id, comment, date, owner, edited, editeddate, editedby, level) {
    return (
      <div className="comment--item" key={"cmtItem_" + id} id={"cmtItem_" + id}>
        <div className="comment--row">
          <div className="comment--text">
            <TextareaAutosize
              id={id}
              disabled
              defaultValue={comment}
              className="comment--input"
            ></TextareaAutosize>
          </div>
          {level == "site" &&
            <div className="comment--icons">
              <CButton color="link" className="btn-link btn-update" onClick={(e) => this.updateComment(e.currentTarget)} key={"cmtUpdate_" + id}>
                Edit
              </CButton>
              <CButton color="link" className="btn-icon" onClick={(e) => this.deleteCommentMessage(e.currentTarget)} key={"cmtDelete_" + id}>
                <i className="fa-regular fa-trash-can"></i>
              </CButton>
            </div>
          }
        </div>
        <label className="comment--date" htmlFor={id}>
          {date && owner &&
            "Commented on " + date.slice(0, 10).split('-').reverse().join('/') + " by " + owner + "."
          }
          {((edited >= 1) && (editeddate && editeddate !== undefined) && (editedby && editedby !== undefined)) &&
            " Last edited on " + editeddate.slice(0, 10).split('-').reverse().join('/') + " by " + editedby + "."
          }
        </label>
      </div>
    )
  }

  sortDocuments() {
    this.state.documents.sort(
      (a, b) => b.ImportDate && a.ImportDate ?
        b.ImportDate.localeCompare(a.ImportDate)
        : {}
    );
  }

  renderDocuments(target) {
    let docs = [];
    let filteredDocuments = [];
    if (this.state.documents !== "noData") {
      this.sortDocuments();
      if (target == "country")
        filteredDocuments = this.state.documents?.filter(d => d.Release)
      else
        filteredDocuments = this.state.documents?.filter(d => !d.Release)
    }
    docs.push(
      target == "site" && this.state.newDocument &&
      <div className="document--new" key={"docItem_new"}>
        <div className="document--item">
          <div className="document--row">
            <div className="input-file">
              <label htmlFor="uploadBtn">
                Select file
              </label>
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
            <TextareaAutosize
              minRows={3}
              placeholder="Add a comment (optional)"
              className="comment--input"
              disabled={this.state.uploadingDocument}
            ></TextareaAutosize>
          </div>
        </div>
      </div>
    )
    if (this.state.documents !== "noData") {
      let lastYear = null;
      filteredDocuments.forEach(d => {
        const dateString = d.EditedDate || d.ImportDate;
        const currentYear = dateString.substring(0, 4);
        if (currentYear !== lastYear) {
          docs.push(
            <div key={currentYear} className="year-separator">
              <span>{currentYear}</span>
            </div>
          );
          lastYear = currentYear;
        }
        const name = d.OriginalName ?? d.Path;
        docs.push(
          this.createDocumentElement(d.Id, name, d.ImportDate, d.Username, d.Comment, d.Edited, d.EditedDate, d.EditedBy, target)
        )
      })
    }
    return (
      <div className="attachments--group" id={"changes_documents_" + target}>
        {docs}
        {filteredDocuments.length == 0 && !this.state.newDocument &&
          <em>No documents</em>
        }
      </div>
    )
  }

  createDocumentElement(id, name, date, user, comment, edited, editeddate, editedby, level) {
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
            <CButton color="link" className="btn-link" disabled={this.state.downloadingDocuments.includes(id)} onClick={() => this.downloadAttachments(id, name, level)}>
              {this.state.downloadingDocuments.includes(id) ? <CSpinner size="sm" className="mx-2" /> : <>Download</>}
            </CButton>
            {level == "site" &&
              <>
                <CButton color="link" className="btn-link btn-update" disabled={this.state.downloadingDocuments.includes(id)} onClick={(e) => this.updateDocument(e.currentTarget)}>
                  Edit
                </CButton>
                <CButton color="link" className="btn-icon" disabled={this.state.downloadingDocuments.includes(id)} onClick={(e) => this.deleteDocumentMessage(e.currentTarget)}>
                  <i className="fa-regular fa-trash-can"></i>
                </CButton>
              </>
            }
          </div>
        </div>
        <div className="document--comment" hidden={!comment}>
          <TextareaAutosize
            id={id}
            disabled
            defaultValue={comment}
            className="comment--input"
          ></TextareaAutosize>
        </div>
        <label className="comment--date" htmlFor={id}>
          {date && user &&
            "Uploaded on " + date.slice(0, 10).split('-').reverse().join('/') + " by " + user + "."
          }
          {((edited >= 1) && (editeddate && editeddate !== undefined) && (editedby && editedby !== undefined)) &&
            " Last edited on " + editeddate.slice(0, 10).split('-').reverse().join('/') + " by " + editedby + "."
          }
        </label>
      </div>
    )
  }

  renderAttachments() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 4}>
        <CRow className="py-3">
          <CCol className="mb-3" xs={12} lg={6}>
            <div className="attachments--title">
              <b>Attached documents</b>
            </div>
            {this.errorLoadingDocuments ?
              <CAlert color="danger">Error loading documents</CAlert>
              :
              <CCard className="document--list">
                <div className="d-flex justify-content-between align-items-center pb-2">
                  <b>Country Level</b>
                  <CButton color="link" className="btn-link--dark" href={"#/releases/documentation?country=" + this.props.country}>Manage documentation</CButton>
                </div>
                {this.renderDocuments("country")}
                {this.state.notValidDocument &&
                  <CAlert color="danger">
                    {this.state.notValidDocument}
                  </CAlert>
                }
                <div className="d-flex justify-content-between align-items-center pb-2">
                  <b>Site Level</b>
                  <CButton color="link" className="btn-link--dark" onClick={() => this.addNewDocument()}>Add document</CButton>
                </div>
                {this.renderDocuments("site")}
              </CCard>
            }
          </CCol>
          <CCol className="mb-3" xs={12} lg={6}>
            <div className="attachments--title">
              <b>Comments</b>
            </div>
            {this.errorLoadingComments ?
              <CAlert color="danger">Error loading comments</CAlert>
              :
              <CCard className="comment--list">
                <div className="d-flex justify-content-between align-items-center pb-2">
                  <b>Country Level</b>
                  <CButton color="link" className="btn-link--dark" href={"#/releases/documentation?country=" + this.props.country}>Manage documentation</CButton>
                </div>
                {this.renderComments("country")}
                {this.state.notValidComment &&
                  <CAlert color="danger">
                    {this.state.notValidComment}
                  </CAlert>
                }
                <div className="d-flex justify-content-between align-items-center pb-2">
                  <b>Site Level</b>
                  <CButton color="link" className="btn-link--dark" onClick={() => this.addNewComment()}>Add comment</CButton>
                </div>
                {this.renderComments("site")}
              </CCard>
            }
          </CCol>
          <CCol className="d-flex">
            <div className="checkbox">
              <input type="checkbox" className="input-checkbox" id="modal_justification_req"
                onClick={() => this.props.updateModalValues("Changes", `This will ${this.state.justificationRequired ? "unmark" : "mark"} change as justification missing`, "Continue", () => this.handleJustRequired(), "Cancel", () => { })}
                checked={this.state.justificationRequired}
                readOnly
              />
              <label htmlFor="modal_justification_req" className="input-label">Justification missing</label>
            </div>
          </CCol>
        </CRow>
      </CTabPane>
    )
  }

  downloadAttachments = (id, name, level) => {
    this.setState({ downloadingDocuments: [...this.state.downloadingDocuments, id] });
    let type = level === "site" ? 0 : 1;
    this.dl.fetch(ConfigData.ATTACHMENTS_DOWNLOAD + "id=" + id + "&docuType=" + type)
    .then(data => {
      if(data?.ok) {
        data.blob()
        .then(blobresp => {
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
      }
      else {
        this.showErrorMessage("document", "Error downloading file");
        this.setState({ downloadingDocuments: this.state.downloadingDocuments.filter(a => a !== id) });
      }
    })
  }

  renderGeometry() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 2}>
        {this.errorLoadingRelease ?
          <CAlert color="danger">Error loading data</CAlert>
          :
          this.state.lastRelease ?
            <MapViewer
              siteCode={this.props.item}
              version={this.props.version}
              noGeometry={this.state.data?.Critical?.SiteInfo?.ChangesByCategory?.some(a => a.ChangeType==="No geometry reported")}
              lineageChangeType={this.props.lineageChangeType}
              mapReference={ConfigData.MAP_REFERENCE}
              mapSubmission={ConfigData.MAP_SUBMISSION}
              mapChanges={ConfigData.MAP_GEOMETRY_CHANGES}
              showGeometryChanges={["Critical","Info","Warning"].some(l => this.state.data?.[l]?.SiteInfo?.ChangesByCategory?.some(a => a.ChangeType.includes("Deletion of Spatial Area") || a.ChangeType.includes("Addition of Spatial Area")))}
              {...(this.state.lastRelease > 0 ? {
                release: this.state.lastRelease,
                mapLastRelease: ConfigData.MAP_RELEASES
              } : {})}
            />
          : <div className="loading-container mt-3"><em>Loading...</em></div>
        }
      </CTabPane>
    )
  }

  renderFields() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={this.state.activeKey === 3}>
        {this.state.data.Status !== "Accepted" ?
          <CRow className="p-3">
            <CCol>
              {this.state.data.Status === "Pending" &&
                <p className="text-center mt-5">Accept site changes before editing the site</p>
              }
              {this.state.data.Status === "Rejected" &&
                <p className="text-center mt-5">Rejected sites cannot be edited</p>
              }
            </CCol>
          </CRow>
          :
          <CForm id="siteedition_form">
            <CRow className="p-3">
              {(this.state.notValidField.length > 0) &&
                <CAlert color="danger">
                  {this.state.notValidField}
                </CAlert>
              }
              {this.errorLoadingFields ?
                <>
                  <CAlert color="danger">Error loading fields data</CAlert>
                </>
                :
                (this.state.fields === "noData" ?
                  <p className="text-center mt-5">This site has been deleted</p>
                  : this.createFieldElement()
                )
              }
            </CRow>
          </CForm>
        }
      </CTabPane>
    )
  }

  createFieldElement() {
    let fields = [];
    let orderedKeys = ["SiteCode", "SiteName", "SiteType", "Area", "BioRegion"];
    let source = this.state.fields;
    let data = {};
    orderedKeys.forEach(key => {
      if (key in source) data[key] = source[key];
    });
    for (let i in Object.keys(data)) {
      let field = Object.keys(data)[i]
      let id = "field_" + field;
      let value = data[field];
      let options;
      let label;
      let placeholder;
      let name = field;
      let original = this.state.fields["Original" + field];
      switch (field) {
        case "SiteCode":
          label = "Site Code";
          placeholder = "Site code";
          break;
        case "SiteName":
          label = "Site Name";
          placeholder = "Site name";
          break;
        case "SiteType":
          label = "Site Type";
          placeholder = "Select site type";
          options = this.state.types.map(x => x = { label: x.Classification, value: x.Code });
          value = options.find(y => y.value === value);
          this.siteTypeDefault = value;
          if (this.state.siteTypeValue === "") {
            this.setState({ siteTypeValue: value });
          }
          original = original && this.state.types.find(y => y.Code === original).Classification;
          break;
        case "Area":
          label = "Area";
          placeholder = "Site area";
          break;
        case "BioRegion":
          label = "Biogeographical Region";
          placeholder = "Select a region";
          options = this.state.regions.map(x => ({ label: x.RefBioGeoName, value: x.Code }));
          value = (value && value.length) ? value : [{ BGRID: null, Percentage: null, Marine_Relationship_BioGeo: null }];
          this.siteRegionDefault = value;
          if (this.state.siteRegionValue === "") {
            this.setState({ siteRegionValue: value })
          }
          original = original && original
            .map(x => {
              const name = this.state.regions.find(y => y.Code === x.BGRID)?.RefBioGeoName;
              if (!name) return null;
              let line = name;
              if (x.Percentage !== null && x.Percentage !== undefined && x.Percentage !== "") {
                line += ` (${x.Percentage}%)`;
              }
              if (x.Marine_Relationship_BioGeo) {
                const terrestrialName = this.state.regions.find(y => y.Code === x.Marine_Relationship_BioGeo)?.RefBioGeoName;
                if (terrestrialName) {
                  line += ` - ${terrestrialName}`;
                }
              }
              return line;
            })
            .filter(Boolean)
            .join(", ");
          break;
      }

      let originalField = original?.toString() &&
        <div className="original-field">
          <i className="fa-solid fa-pen-to-square"></i><span>{original}</span>
        </div>;

      fields.push(
        <>
          {field === "SiteCode" &&
            <CCol xs={12} md={12} lg={6} key={"fd_" + field} className="mb-4">
              <label>{label}</label><span className="mandatory">*</span>
              <CFormInput
                id={id}
                name={name}
                type="text"
                defaultValue={value}
                placeholder={placeholder}
                autoComplete="off"
                disabled={true}
                onChange={(e) => this.onChangeField(e)}
              />
              {originalField}
            </CCol>
          }
          {field === "SiteName" &&
            <CCol xs={12} md={12} lg={6} key={"fd_" + field} className="mb-4">
              <label>{label}</label><span className="mandatory">*</span>
              <CFormInput
                id={id}
                name={name}
                type="text"
                defaultValue={value}
                placeholder={placeholder}
                autoComplete="off"
                onChange={(e) => this.onChangeField(e)}
              />
              {originalField}
            </CCol>
          }
          {field === "SiteType" &&
            <CCol xs={12} md={12} lg={6} key={"fd_" + field} className="mb-4">
              <label>{label}</label><span className="mandatory">*</span>
              <Select
                id={id}
                name={name}
                className="multi-select"
                classNamePrefix="multi-select"
                placeholder={placeholder}
                value={this.state.siteTypeValue}
                options={options}
                onChange={(e) => this.onChangeField(e, name)}
              />
              {originalField}
            </CCol>
          }
          {field === "Area" &&
            <CCol xs={12} md={12} lg={6} key={"fd_" + field} className="mb-4">
              <label>{label} (ha)</label><span className="mandatory">*</span>
              <CFormInput
                id={id}
                name={name}
                type="number"
                defaultValue={value}
                placeholder={placeholder}
                autoComplete="off"
                onChange={(e) => this.onChangeField(e)}
              />
              {originalField}
            </CCol>
          }
          {field === "BioRegion" &&
            <CCol xs={12} md={12} lg={12} key={"fd_" + field} className="mb-4">
              <label>{label}</label><span className="mandatory">*</span>
              {this.state.notValidBioRegion &&
                <CAlert color="danger">
                  {this.state.notValidBioRegion}
                </CAlert>
              }
              <CTable className="bioregions-table">
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>Region</CTableHeaderCell>
                    <CTableHeaderCell>Percentage</CTableHeaderCell>
                    <CTableHeaderCell>Terrestrial region</CTableHeaderCell>
                    <CTableHeaderCell></CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {this.state.siteRegionValue !== "" && this.state.siteRegionValue.map((a, index) => this.renderBioregionRow(a, index))}
                </CTableBody>
                <CTableFoot>
                  <CTableRow>
                    <CTableDataCell>
                      <CButton color="link" className="btn-link" onClick={() => this.addBioRegionRow()}>Add region</CButton>
                    </CTableDataCell>
                    <CTableDataCell>
                      <b>Total: </b>
                      {this.state.siteRegionValue !== "" && this.state.siteRegionValue.reduce((s, r) => s + (Number(r.Percentage) || 0), 0)}%
                    </CTableDataCell>
                    <CTableDataCell></CTableDataCell>
                  </CTableRow>
                </CTableFoot>
              </CTable>
             {originalField}
            </CCol>
          }
        </>
      )
    }
    return fields;
  }

  fieldValidator() {
    let body = Object.fromEntries(new FormData(document.querySelector("form")));
    let data = JSON.parse(JSON.stringify(body, ["SiteCode", "SiteName", "SiteType", "Area"]));
    this.state.notValidField = [];
    for (let i in Object.keys(data)) {
      let field = Object.keys(data)[i]
      let value = data[field];
      if (!value && field !== "Length")
        this.state.notValidField.push(field);
    }
    this.state.notValidField.forEach((e) => {
      let field = document.getElementById("field_" + e)
      field.querySelector(".multi-select__control") ?
        field.querySelector(".multi-select__control").classList.add('invalidField')
        : field.classList.add('invalidField')
    });
    let invalidBioRegionRows = this.getInvalidBioRegionRowIndexes();
    let bioRegionValid = invalidBioRegionRows.length === 0;
    this.setState({ invalidBioRegionRows });
    if (!bioRegionValid) {
      this.showErrorMessage("bioregion", "Select a region");
    }
    this.state.notValidField.length > 0 && this.showErrorMessage("fields", "Empty fields are not allowed");
    return this.state.notValidField.length == 0 && bioRegionValid;
  }

  getInvalidBioRegionRowIndexes() {
    let rows = this.state.siteRegionValue;
    let hasCompleteRow = rows.some(r => this.isBioRegionRowComplete(r));
    return rows
      .map((r, i) => i)
      .filter(i => {
        let r = rows[i];
        if (this.isBioRegionRowEmpty(r)) return !hasCompleteRow;
        return !this.isBioRegionRowComplete(r);
      });
  }

  isBioRegionRowEmpty(r) {
    return !r.BGRID && !r.Marine_Relationship_BioGeo;
  }

  onChangeField(e, field, index, subField) {
    if (field === "SiteType") {
      this.setState({ siteTypeValue: e }, () => this.checkForChanges(e));
      return;
    }
    if (field === "BioRegion") {
      let siteRegionValue = [...this.state.siteRegionValue];
      let newValue = (e && e.value !== undefined) ? e.value : e;
      siteRegionValue[index] = {
        ...siteRegionValue[index],
        [subField]: newValue
      };
      if (subField === "BGRID") {
        let regionData = this.state.regions.find(r => r.Code === newValue);
        if (regionData?.isMarine) {
          if (!siteRegionValue[index].Marine_Relationship_BioGeo) {
            let defaultTerrestrial = this.getDefaultTerrestrial(newValue);
            if (defaultTerrestrial) {
              siteRegionValue[index].Marine_Relationship_BioGeo = defaultTerrestrial;
            }
          }
        } else {
          siteRegionValue[index].Marine_Relationship_BioGeo = null;
        }
      }
      this.setState({
        siteRegionValue,
        invalidBioRegionRows: this.state.invalidBioRegionRows.filter(i => i !== index)
      }, () => this.checkForChanges());
      return;
    }
    if (e.target)
      e.target.classList.contains('invalidField') ?
        e.target.classList.remove('invalidField')
        : {}
    this.checkForChanges(e);
  }

  checkUnsavedChanges() {
    const check = this.state.loading === false
      && (
        (this.state.newComment && document.querySelector(".comment--item.new textarea")?.value.trim() !== "")
        || (this.state.newDocument && this.state.isSelected)
        || (this.state.comments !== "noData" && document.querySelectorAll(".comment--item:not(.new) textarea[disabled]").length !== this.state.comments.length))
        || (this.state.documents !== "noData" && document.querySelectorAll(".document--item:not(.new) textarea[disabled]").length !== this.state.documents.length);
    this.props.setHasChanges(check);
    return check;
  }

  warningUnsavedChanges(activeKey) {
    if (this.state.activeKey === 3 && this.state.fieldChanged) {
      this.messageBeforeClose(() => this.cleanEditFields(activeKey));
    }
    else if (this.state.activeKey === 4 && this.checkUnsavedChanges()) {
      this.messageBeforeClose(() => this.cleanUnsavedChanges(activeKey));
    }
    else {
      if (this.state.activeKey === 4) this.cleanDocumentsAndComments();
      this.setActiveKey(activeKey);
    }
  }

  messageBeforeClose(action, keepOpen) {
    this.props.updateModalValues("Unsaved Changes", "There are unsaved changes. Do you want to continue?", "Continue", action, "Cancel", () => { }, keepOpen);
  }

  cleanEditFields(activeKey) {
    let fields = this.getBody();
    delete fields.Version;
    delete fields.BioRegion;
    for (let i in fields) {
      document.getElementsByName(i)[0].value = this.state.fields[i];
    }
    if (activeKey) {
      this.setActiveKey(activeKey);
    }
    this.setState({ siteTypeValue: this.siteTypeDefault, siteRegionValue: this.siteRegionDefault, fieldChanged: false });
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

  normalizeBioRegions(arr) {
    return arr
      .map(r => JSON.stringify([r.BGRID, r.Percentage, r.Marine_Relationship_BioGeo]))
      .sort();
  }

  checkForChanges(e) {
    let body = this.getBody();
    let currentBioRegions = this.normalizeBioRegions(this.state.siteRegionValue.filter(r => !this.isBioRegionRowEmpty(r)));
    let defaultBioRegions = this.normalizeBioRegions(this.siteRegionDefault.filter(r => !this.isBioRegionRowEmpty(r)));
    let bioRegionChanged = JSON.stringify(currentBioRegions) !== JSON.stringify(defaultBioRegions);

    let changed = this.state.fields.SiteName !== body.SiteName
      || this.state.fields.Area !== body.Area
      || bioRegionChanged
      || (e && e.value !== undefined ? this.state.fields.SiteType !== e.value : false);

    this.setState({ fieldChanged: changed });
    return changed;
  }

  getBody() {
    let body = Object.fromEntries(new FormData(document.querySelector("form")));
    body.BioRegion = this.state.siteRegionValue
      .filter(r => !this.isBioRegionRowEmpty(r))
      .map(r => ({
        BGRID: r.BGRID,
        Percentage: r.Percentage,
        Marine_Relationship_BioGeo: r.Marine_Relationship_BioGeo,
      }));
    body.Area = body.Area ? +body.Area : body.Area;
    body.Version = this.props.version;
    body.SiteCode = this.props.item;

    return body;
  }

  saveChangesModal() {
    let body = this.getBody();
    if (this.fieldValidator()) {
      this.props.updateModalValues("Save changes", "This will save the site changes", "Continue", () => this.saveChanges(body), "Cancel", () => { });
    }
  }

  saveChanges(body) {
    if (Object.keys(body).some(val => body[val] === null || body[val] === "")) {
      this.showErrorMessage("fields", "Empty fields are not allowed");
    } else {
      body.JustificationRequired = this.state.justificationRequired;
      this.sendRequest(ConfigData.SITEDETAIL_SAVE, "POST", body)
        .then((data) => {
          if (data?.ok) {
            this.getCurrentVersion().then(version => {
              this.versionChanged = true;
              this.currentVersion = version;
              this.resetLoading();
              this.setState({ data: {}, fields: {}, loading: true, fieldChanged: false, updatingData: false, siteRegionValue: "", siteTypeValue: "" });
            })
          }
          else {
            this.showErrorMessage("fields", "Something went wrong");
          }
        });
      this.setState({ updatingData: true });
    }
  }

  renderBioregionRow(val, index) {
    let selectedRegionCodes = this.state.siteRegionValue
      .filter((r, i) => i !== index && r.BGRID)
      .map(r => r.BGRID);

    let bioregions = this.state.regions
      .filter(x => !selectedRegionCodes.includes(x.Code))
      .map(x => ({ label: x.RefBioGeoName, value: x.Code }));

    let terrestrialRegions = this.state.regions.filter(a => !a.isMarine).map(x => ({ label: x.RefBioGeoName, value: x.Code }));
    let selectedRegion = bioregions.find(o => o.value === val.BGRID) || null;
    let selectedTerrestrial = terrestrialRegions.find(o => o.value === val.Marine_Relationship_BioGeo) || null;

    let selectedRegionData = this.state.regions.find(a => a.Code === val.BGRID);
    let isMarine = selectedRegionData?.isMarine;
    let terrestrialDisabled = !!val.BGRID && !isMarine;

    let rowInvalid = this.state.invalidBioRegionRows.includes(index);
    let regionInvalid = rowInvalid && !val.BGRID;
    let terrestrialInvalid = rowInvalid && isMarine && !val.Marine_Relationship_BioGeo;

    return (
      <CTableRow key={"bioregion_row_" + index}>
        <CTableDataCell>
          <Select
            className={"multi-select" + (regionInvalid ? " invalidField" : "")}
            classNamePrefix="multi-select"
            placeholder="Select a region"
            value={selectedRegion}
            options={bioregions}
            isMulti={false}
            closeMenuOnSelect={true}
            onChange={(opt) => this.onChangeField(opt, "BioRegion", index, "BGRID")}
          />
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="number"
            min="0"
            value={val.Percentage ?? ""}
            placeholder="Add region percentage"
            autoComplete="off"
            onChange={(e) => {
              let newVal = e.target.value === "" ? null : +e.target.value;
              if (newVal !== null && newVal < 0) return;
              this.onChangeField(newVal, "BioRegion", index, "Percentage");
            }}
          />
        </CTableDataCell>
        <CTableDataCell>
          <Select
            className={"multi-select" + (terrestrialDisabled ? " disabled" : "") + (terrestrialInvalid ? " invalidField" : "")}
            classNamePrefix="multi-select"
            placeholder="Select a terrestrial region"
            value={selectedTerrestrial}
            options={terrestrialRegions}
            isMulti={false}
            isDisabled={terrestrialDisabled}
            closeMenuOnSelect={true}
            onChange={(opt) => this.onChangeField(opt, "BioRegion", index, "Marine_Relationship_BioGeo")}
          />
        </CTableDataCell>
        <CTableDataCell>
          <CButton color="link" className="btn-icon" onClick={() => this.deleteBioRegionRow(index)}>
            <i className="fa-regular fa-trash-can"></i>
          </CButton>
        </CTableDataCell>
      </CTableRow>
    )
  }

  getDefaultTerrestrial(marineRegionCode) {
    let marineRegion = this.state.regions.find(r => r.Code === marineRegionCode);
    if (!marineRegion?.isMarine) return null;

    let terrestrialRefCode = marineRegion.RefBioRegionCode.replace(/^marine/, '');
    terrestrialRefCode = terrestrialRefCode.charAt(0).toLowerCase() + terrestrialRefCode.slice(1);

    let match = this.state.regions.find(r => !r.isMarine && r.RefBioRegionCode === terrestrialRefCode);
    if (!match && marineRegion.RefBioRegionCode === "marineBaltic") {
      match = this.state.regions.find(r => !r.isMarine && r.RefBioRegionCode === "boreal");
    }
    return match ? match.Code : null;
  }

  addBioRegionRow() {
    if (this.state.siteRegionValue.some(r => !this.isBioRegionRowComplete(r))) {
      this.showErrorMessage("bioregion", "Select a region before adding a new one");
      return;
    }
    this.setState({
      siteRegionValue: [...this.state.siteRegionValue, { BGRID: null, Percentage: null, Marine_Relationship_BioGeo: null }]
    }, () => this.checkForChanges());
  }

  isBioRegionRowComplete(r) {
    if (!r.BGRID) return false;
    let regionData = this.state.regions.find(a => a.Code === r.BGRID);
    if (regionData?.isMarine && !r.Marine_Relationship_BioGeo) return false;
    return true;
  }

  deleteBioRegionRow(index) {
    if (this.state.siteRegionValue.length > 1) {
      let siteRegionValue = this.state.siteRegionValue.filter((_, i) => i !== index);
      this.setState({ siteRegionValue }, () => this.checkForChanges());
    } else {
      let siteRegionValue = [...this.state.siteRegionValue];
      siteRegionValue[index] = { BGRID: null, Percentage: null, Marine_Relationship_BioGeo: null };
      this.setState({ siteRegionValue }, () => this.checkForChanges());
    }
  }

  renderModal() {
    let data = this.state.data;
    
    let sdfSiteCode = data.ReferenceSiteCode;
    if(data.LineageChangeType == "Creation" && data.Status != "Accepted"
      || data.LineageChangeType == "Deletion" && data.Status == "Accepted") {
      sdfSiteCode = null
    }
    if(data.LineageChangeType == "Recode" && data.Status == "Accepted"
      || data.LineageChangeType == "Creation" && data.Status == "Accepted") {
      sdfSiteCode = data.SiteCode
    }
          
    return (
      this.state.errorLoading ?
        <>
          <CModalHeader closeButton={false}>
            <CCloseButton onClick={() => this.closeModal()} />
          </CModalHeader>
          <CModalBody>
            <div className="loading-container">
              <CAlert color="danger">Error loading site data</CAlert>
            </div>
          </CModalBody>
        </>
        :
        <>
          <CModalHeader closeButton={false}>
            <CModalTitle>
              {data.SiteCode} - {data.Name}
              <span className="ms-2 fw-normal">({data.Type})</span>
              {data.Status !== "Pending" &&
                <>
                  <span className="mx-2"></span>
                  <span className={"badge status--" + data.Status.toLowerCase()}>{data.Status}</span>
                </>
              }
            </CModalTitle>
            <CCloseButton onClick={() => this.closeModal()} />
          </CModalHeader>
          <CModalBody>
            <CAlert color="primary" className="d-flex align-items-center" visible={this.state.justificationRequired}>
              {this.state.justificationRequired &&
                <>
                  <CImage src={justificationRequiredImg} className="ico--md me-3"></CImage>
                  Justification missing
                </>
              }
            </CAlert>
            {this.state.generalError !== "" &&
              <CAlert color="danger">{this.state.generalError}</CAlert>
            }
            <CNav variant="tabs" role="tablist">
              <CNavItem>
                <CNavLink
                  href="javascript:void(0);"
                  active={this.state.activeKey === 1}
                  onClick={() => this.warningUnsavedChanges(1)}
                >
                  Change Information
                </CNavLink>
              </CNavItem>
              <CNavItem>
                <CNavLink
                  href="javascript:void(0);"
                  active={this.state.activeKey === 2}
                  onClick={() => this.warningUnsavedChanges(2)}
                >
                  Geometry
                </CNavLink>
              </CNavItem>
              <CNavItem>
                <CNavLink
                  href="javascript:void(0);"
                  active={this.state.activeKey === 3}
                  onClick={() => this.warningUnsavedChanges(3)}
                >
                  Edit Fields
                </CNavLink>
              </CNavItem>
              <CNavItem>
                <CNavLink
                  href="javascript:void(0);"
                  active={this.state.activeKey === 4}
                  onClick={() => this.warningUnsavedChanges(4)}
                >
                  Documents & Comments
                </CNavLink>
              </CNavItem>
              <div className="ms-auto">
                <CButton color="link" href={"/#/sdf?site=" + sdfSiteCode} target="_blank"
                  className={sdfSiteCode == null ? "disabled" : ""}>
                  <i className="fas fa-arrow-up-right-from-square me-2"></i>
                  SDF
                </CButton>
                <CButton color="link" onClick={() => this.copyLink()}>
                  {this.state.showCopyTooltip ?
                    <CTooltip
                      content="Link copied"
                      trigger="focus"
                      visible={true}
                    >
                      <span><i className="far fa-copy me-2"></i>Share site</span>
                    </CTooltip>
                    :
                    <><i className="far fa-copy me-2"></i>Share site</>
                  }
                </CButton>
              </div>
            </CNav>
            <CTabContent>
              {this.renderChanges()}
              {this.renderAttachments()}
              {this.renderGeometry()}
              {this.renderFields()}
            </CTabContent>
          </CModalBody>
          <CModalFooter>
            <div className="d-flex w-100 justify-content-between">
              {data.Status === 'Pending' && 
                <CButton disabled={this.state.changingStatus !== null} className="red" color="secondary" 
                  onClick={() => this.checkUnsavedChanges() ? this.messageBeforeClose(() => this.rejectChangesModal(true), true) : this.rejectChangesModal()}>
                  {this.state.changingStatus === "reject" ? (<><CSpinner size="sm" className="me-2" />Rejecting changes</>) : "Reject Changes"}
                </CButton>
              }
              {data.Status === 'Pending' && this.state.activeKey === 2 && <span className="button-text">When accepting, the submitted area will replace the current one</span>}
              {data.Status === 'Pending' && 
                <CButton disabled={this.state.changingStatus !== null} className="green" color="primary" 
                  onClick={() => this.checkUnsavedChanges() ? this.messageBeforeClose(() => this.acceptChangesModal(true), true) : this.acceptChangesModal()}>
                  {this.state.changingStatus === "accept" ? (<><CSpinner size="sm" className="me-2" />Accepting changes</>) : "Accept Changes"}
                </CButton>
              }
              {data.Status !== 'Pending' && this.state.activeKey !== 3 && <span className="button-text">You can revert the changes</span>}
              {data.Status !== 'Pending' && this.state.activeKey !== 3 && 
                <CButton disabled={this.state.changingStatus !== null} color="primary" 
                  onClick={() => this.checkUnsavedChanges() ? this.messageBeforeClose(() => this.backToPendingModal(true), true) : this.backToPendingModal()}>
                  {this.state.changingStatus === "pending" ? (<><CSpinner size="sm" className="me-2" />Sending Back to pending</>) : "Back to Pending"}
                </CButton>
              }
              {data.Status !== 'Pending' && this.state.activeKey === 3 &&
                <>
                  <CButton className="red" color="secondary" disabled={this.state.updatingData} onClick={() => this.closeModal()}>Cancel</CButton>
                  <CButton color="primary" disabled={this.state.updatingData || !this.state.fieldChanged} onClick={() => this.checkUnsavedChanges() ? this.messageBeforeClose(() => this.saveChangesModal(true), true) : this.saveChangesModal()}>
                    {this.state.updatingData && <CSpinner size="sm" />}
                    {this.state.updatingData ? " Saving" : "Save"}
                  </CButton>
                </>
              }
            </div>
          </CModalFooter>
        </>
    )
  }

  copyLink() {
    let link = window.location.origin + "/#/sharesite?sitecode=" + this.props.item + "&version=" +(this.versionChanged ? this.currentVersion : this.props.version);
    navigator.clipboard.writeText(link);
    this.setState({ showCopyTooltip: true });
    setTimeout(() => {
      this.setState({ showCopyTooltip: false });
    }, UtilsData.MESSAGE_TIMEOUT);
  }

  renderData() {
    if (!this.isLoadingData) {
      this.loadData();
    }
    if (!this.isLoadingComments) {
      this.loadComments();
    }
    if (!this.isLoadingDocuments) {
      this.loadDocuments();
    }
    if (!this.isLoadingFields) {
      this.loadFields();
    }
    if (!this.isLoadingRelease) {
      this.loadRelease();
    }

    let contents = this.state.loading ?
      <div className="loading-container"><em>Loading...</em></div>
      : this.renderModal();

    return (
      <>
        {contents}
      </>
    )
  }

  closeModal() {
    if (this.state.activeKey === 3 && this.state.fieldChanged) {
      this.messageBeforeClose(() => this.close());
    }
    else if (this.state.activeKey === 4 && this.checkUnsavedChanges()) {
      this.messageBeforeClose(() => this.close());
    }
    else {
      this.close();
    }
  }

  render() {
    return (
      <>
        <CModal scrollable size="xl" visible={this.isVisible()} backdrop="static" onClose={() => this.closeModal()}>
          {this.renderData()}
        </CModal>
        <ConfirmationModal modalValues={this.state.modalValues} />
      </>
    )
  }

  loadData() {
    const getCriticalChangeTitles = ({ Critical }) => {
      const changes = Object.values(Critical).flatMap(o => typeof o == "object" ? Object.values(o) : []).flatMap(a => a)
      let result = []
      changes.forEach(c => result.push(c.ChangeCategory + c.ChangeType))
      return result
    }

    if (this.isVisible() && (this.state.data.SiteCode !== this.props.item)) {
      this.isLoadingData = true;
      this.dl.fetch(ConfigData.SITECHANGES_DETAIL + `siteCode=${this.props.item}&version=${this.versionChanged ? this.currentVersion : this.props.version}`)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else
            return this.setState({ errorLoading: true, loading: false });
      })
      .then(data => {
        if (!data.Success)
          this.setState({ errorLoading: true, loading: false });
        else
          if(data.Data.LineageChangeType === "Deletion")
            this.setState({ fields: "noData", isDeleted: true })
        this.setState({ data: data.Data, loading: false
        , justificationRequired: data.Data?.JustificationRequired
        , activeKey: this.props.activeKey ? this.props.activeKey : this.state.activeKey
        , showDetail: getCriticalChangeTitles(data.Data) })
      });
    }
  }

  loadComments() {
    if (this.isVisible() && (this.state.data.SiteCode !== this.props.item)) {
      this.isLoadingComments = true;
      this.dl.fetch(ConfigData.GET_SITE_COMMENTS + `siteCode=${this.props.item}&version=${this.versionChanged ? this.currentVersion : this.props.version}`)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else {
            this.errorLoadingComments = true;
          }
        })
        .then(data => {
          if (!data.Success)
            this.errorLoadingComments = true;
          else if (data.Data.length > 0) {
            if (data.Data[0]?.SiteCode === this.props.item && (this.state.comments.length === 0 || this.state.comments === "noData"))
              this.setState({ comments: data.Data });
          }
          else {
            this.setState({ comments: "noData" });
          }
        });
    }
  }

  loadDocuments() {
    if (this.isVisible() && (this.state.data.SiteCode !== this.props.item)) {
      this.isLoadingDocuments = true;
      this.dl.fetch(ConfigData.GET_ATTACHED_FILES + `siteCode=${this.props.item}&version=${this.versionChanged ? this.currentVersion : this.props.version}`)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else
            return this.errorLoadingDocuments = true;
        })
        .then(data => {
          if (!data.Success)
            this.errorLoadingDocuments = true;
          else if (data.Data.length > 0) {
            if (data.Data[0]?.SiteCode === this.props.item && (this.state.documents.length === 0 || this.state.documents === "noData"))
              this.setState({ documents: data.Data });
          }
          else {
            this.setState({ documents: "noData" });
          }
        });
    }
  }

  loadFields() {
    if (this.isVisible() && (this.state.fields?.SiteCode !== this.props.item)) {
      this.isLoadingFields = true;
      this.dl.fetch(ConfigData.SITEDETAIL_GET + "?siteCode=" + this.props.item)
        .then(response => {
          if (response.status === 200) {
            return response.json();
          } else {
            this.errorLoadingFields = true;
          }
        })
        .then(data => {
          if (!data.Success) {
            this.errorLoadingFields = true;
          } else if (data.Data == null) {
            this.setState({ fields: "noData", informedFields: [] })
          } else if (data.Data.SiteCode === this.props.item && Object.keys(this.state.data).length === 0) {
            let informed = [];
            let a = JSON.parse(JSON.stringify(data.Data, ["SiteName", "BioRegion", "Area"]));
            Object.keys(a).forEach(key => {
              if (a[key]?.toString() != '' && a[key]?.toString() != undefined)
                informed.push(key);
            })
            this.setState({ fields: data.Data, informedFields: informed });
          }
        });
    }
    if (this.isVisible() && this.state.regions.length === 0) {
      this.isLoadingFields = true;
      this.dl.fetch(ConfigData.BIOREGIONS_GET)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else {
            this.errorLoadingFields = true;
          }
        })
        .then(data => {
          if (!data.Success)
            this.errorLoadingFields = true;
          else
            this.setState({ regions: data.Data });
        });
    }

    if (this.isVisible() && this.state.types.length === 0) {
      this.isLoadingFields = true;
      this.dl.fetch(ConfigData.SITETYPES_GET)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else {
            this.errorLoadingFields = true;
          }
        })
        .then(data => {
          if (!data.Success)
            this.errorLoadingFields = true;
          else
            this.setState({ types: data.Data });
        });
    }
  }

  loadRelease() {
    if (this.isVisible() && (this.state.data.SiteCode !== this.props.item)) {
      this.isLoadingRelease = true;
      this.dl.fetch(ConfigData.GET_LAST_RELEASE_ID + "?siteCode=" + this.props.item)
        .then(response => {
          if (response.status === 200)
            return response.json();
          else
            return this.errorLoadingRelease = true;
        })
        .then(data => {
          if (!data.Success)
            this.errorLoadingRelease = true;
          else {
            this.setState({ lastRelease: data.Data });
          }
        });
    }
  }

  resetLoading() {
    this.isLoadingComments = false;
    this.isLoadingDocuments = false;
    this.isLoadingData = false;
    this.isLoadingFields = false;
    this.isLoadingRelease = false;
  }

  acceptChangesModal(clean) {
    if (clean) {
      this.cleanUnsavedChanges();
    }
    this.props.updateModalValues("Accept Changes",
      "This will accept all the site changes" + (this.state.data.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be accepted: " + this.state.data.AffectedSites.split(",").join(", ") : ""),
      "Continue", () => this.acceptChanges({"SiteCode": this.props.item, "Version": this.versionChanged ? this.currentVersion : this.props.version})?.catch(e => {this.setState({ changingStatus: null }); this.showErrorMessage("general", "Error accepting changes"); console.log(e)}),
      "Cancel", () => { this.setState({ changingStatus: null }); });
  }

  acceptChanges(changes) {
    this.setState({ changingStatus: "accept" });
    return this.props.accept(changes)
      .then((data) => {
        if (data?.Success) {
          this.resetLoading();
          this.setState({ data: {}, fields: {}, loading: true, siteTypeValue: "", siteRegionValue: "", changingStatus: null });
        } else {
          throw("The service returned Success: false")
        }
      });
  }

  rejectChangesModal(clean) {
    if (clean) {
      this.cleanUnsavedChanges();
    }
    this.props.updateModalValues("Reject Changes",
      "This will reject all the site changes" + (this.state.data.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be rejected: " + this.state.data.AffectedSites.split(",").join(", ") : ""),
      "Continue", () => this.rejectChanges({"SiteCode": this.props.item, "Version": this.versionChanged ? this.currentVersion : this.props.version})?.catch(e => {this.setState({ changingStatus: null }); this.showErrorMessage("general", "Error rejecting changes"); console.log(e)}),
      "Cancel", () => { this.setState({ changingStatus: null }) })
  }

  rejectChanges(changes) {
    this.setState({ changingStatus: "reject" });
    return this.props.reject(changes)
      .then(data => {
        if (data?.Success) {
          this.resetLoading();
          this.setState({ data: {}, fields: {}, loading: true, siteTypeValue: "", siteRegionValue: "", changingStatus: null });
        } else {
          throw("The service returned Success: false")
        }
      });
  }

  backToPendingModal(clean) {
    if (clean) {
      this.cleanUnsavedChanges();
    }
    this.props.updateModalValues("Back to Pending",
      "This will set the changes back to Pending" + (this.state.data.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be set back to pending: " + this.state.data.AffectedSites.split(",").join(", ") : ""),
      "Continue", () => this.setBackToPending()?.catch(e => {this.setState({ changingStatus: null }); this.showErrorMessage("general", "Error setting changes back to pending"); console.log(e)}),
      "Cancel", () => { this.setState({ changingStatus: null }) })
  }

  async getCurrentVersion() {
    return this.dl.fetch(ConfigData.SITEDETAIL_GET + "?siteCode=" + this.props.item)
      .then(response => response.json())
      .then(data => {
        if (data?.Success)
          return data.Data.Version;
      })
  }

  isSiteDeleted() {
    return this.state.data.Critical?.SiteInfo.ChangesByCategory
      .map(c => c.ChangeType === "Site Deleted")
      .reduce((result, next) => result || next, false);
  }

  setBackToPending() {
    this.setState({ changingStatus: "pending" });
    let controlResult = (data) => {
      if (data?.Success) {
        this.versionChanged = true;
        this.currentVersion = data.Data[0].VersionId;
        this.resetLoading();
        this.setState({ data: {}, fields: {}, loading: true, siteTypeValue: "", siteRegionValue: "", changingStatus: null });
      } else {
          throw("The service returned Success: false")
      }
    }

    if(this.state.data.Status === "Accepted" && !this.isSiteDeleted()) {
      return this.getCurrentVersion().then(version => {
        return this.props.backToPending(version)
          .then((data) => {
            controlResult(data);
          })
        })
    } else {
      return this.props.backToPending(this.versionChanged ? this.currentVersion : this.props.version)
        .then((data) => {
          controlResult(data);
        })
    }
  }

  sendRequest(url, method, body, path) {
    const options = {
      method: method,
      headers: {
        'Content-Type': path ? 'multipart/form-data' : 'application/json',
      },
      body: path ? body : JSON.stringify(body),
    };
    return this.dl.fetch(url, options)
  }

  async readResponse (stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let txt = "";

    const readData = ({ done, value }) => {
      if (done) {
        return JSON.parse(txt);
      } else {
        txt += decoder.decode(value);
        return reader.read().then(readData);
      }
    };

    return reader.read().then(readData);
  }
}
