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
  CNav,
  CNavItem,
  CNavLink,
  CTabContent,
  CTabPane,
  CForm,
  CFormInput,
  CAlert
} from '@coreui/react'

import {DataLoader} from '../../../components/DataLoader';

export class ModalManagement extends Component {
  constructor(props) {
    super(props);
    this.dl = new(DataLoader);
    this.isDocumentsLoaded = false;
    this.isCommentsLoaded = false;
    this.errorLoadingDocuments = false;
    this.errorLoadingComments = false;
    this.state = {
      activeKey: 1,
      loading: false,
      notValidField: [],
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      message: "",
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

  setActiveKey(val) {
    this.setState({ activeKey: val })
  }

  close(refresh){
    this.props.close(refresh);
    this.setState({
      activeKey: 1,
      loading: false,
      notValidField: [],
      comments: [],
      documents: [],
      newComment: false,
      newDocument: false,
      uploadingDocument: false,
      downloadingDocuments: [],
      message: "",
      fieldChanged: false,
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

  renderModal() {
    return(
      <>
        <CModalHeader closeButton={false}>
          <CModalTitle>{this.isSingleSelected() ? (this.props.selectedCodes[0].SiteCode + " - " + this.props.selectedCodes[0].SiteName) : "SCI confirmation date"}</CModalTitle>
          <CCloseButton onClick={() => this.closeModal()} />
        </CModalHeader>
        <CModalBody >
          {this.state.message && <CAlert color="danger">{this.state.message}</CAlert>}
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
          </CNav>
          <CTabContent>
            {this.renderFields()}
            {this.renderAttachments()}
          </CTabContent>
        </CModalBody>
        {this.state.activeKey === 1 &&
          <CModalFooter>
            <div className="d-flex w-100 justify-content-between">
              <CButton color="secondary" disabled= {this.state.updatingData} onClick={()=>this.closeModal()}>Cancel</CButton>
              <CButton color="primary" disabled= {this.state.updatingData || !this.state.fieldChanged} onClick={()=>this.checkEditionFields()}>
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
    return(
      <>
        <CModal scrollable={this.isSingleSelected() || undefined} size={this.isSingleSelected() ? "xl" : undefined} alignment={!this.isSingleSelected() ? "center" : undefined} visible={this.isVisible()} backdrop="static" onClose={()=>this.closeModal()}>
          {this.isVisible() && this.renderModal()}
        </CModal>
      </>
    )
  }

  renderFields() {
    return (
      <CTabPane role="tabpanel" aria-labelledby="home-tab" visible={this.state.activeKey === 1}>
        <CForm id="siteedition_form">
          <CRow className="py-3">
            {(this.state.notValidField.length > 0) &&
              <CAlert color="danger">
                {this.state.notValidField}
              </CAlert>
            }
            <div className="release-group">
              {!this.isSingleSelected() && (
                <div>
                  {this.props.selectedCodes[0].SiteCode} - {this.props.selectedCodes[0].SiteName}
                </div>
              )}
              <CForm id="release_form">
                <CRow className="px-3">
                  {this.isSingleSelected() && (
                    <CCol key={"changes_editor_label_sitecode"}>
                      <label className="mb-3">Site Code</label>
                      <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].SiteCode} />
                    </CCol>
                  )}
                  <CCol>
                    <label className="mb-3">Code of the decision</label><span className="mandatory">*</span>
                    <CFormInput
                      className="mb-2"
                      name="decisionCode"
                      type="text"
                      maxLength={254}
                      placeholder="Code of the decision"
                      autoComplete="off"
                      onChange={(e) => this.onChangeField(e)}
                      defaultValue={this.props.selectedCodes[0].DecisionCode}
                    />
                  </CCol>
                  {this.isSingleSelected() && (
                    <CCol key={"changes_editor_label_sitecode"}>
                      <label className="mb-3">SCI proposed date</label>
                      <CFormInput type="text" disabled defaultValue={this.props.selectedCodes[0].PropDate && this.formatDate(this.props.selectedCodes[0].PropDate)} />
                    </CCol>
                  )}
                  <CCol>
                    <label className="mb-3">SCI confirmation date</label><span className="mandatory">*</span>
                    <div className="input-date">
                      <input type="date" name="ConfDate" placeholder="dd/mm/yyyy" required onChange={(e) => this.onChangeField(e)} defaultValue={this.props.selectedCodes[0].ConfDate}/>
                    </div>
                  </CCol>
                </CRow>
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
          Documents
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
      this.showMessage("Add confirmation date");
      document.querySelector("#release_form input[name='ConfDate']").classList.add('invalidField');
    }
    else {
      this.addConfirmationDate();
    }
  };

  onChangeField(e) {
    if (e.target.classList.contains('invalidField')) {
      e.target.classList.remove('invalidField');
    }
    this.checkForChanges();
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

  checkUnsavedChanges() {
    return this.state.loading === false
      && ((this.state.newComment && document.querySelector(".comment--item.new textarea")?.value.trim() !== "")
        || (this.state.newDocument && this.state.isSelected)
        || (this.state.comments !== "noData" && document.querySelectorAll(".comment--item:not(.new) textarea[disabled]").length !== this.state.comments.length)
        || (this.state.documents !== "noData" && document.querySelectorAll(".document--item:not(.new) textarea[disabled]").length !== this.state.documents.length)
      );
  }

  cleanDocumentsAndComments() {
    // this.deleteDocument();
    // this.deleteComment();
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
    this.sendRequest(ConfigData.CLOCKWORK_EDITION_DATE + "?decisionCode=" + body.decisionCode + "&ConfDate=" + body.ConfDate + "&sitecodes=" + sitecodes,"POST",body)
    .then(response => response.json())
    .then(data => {
      if(data?.Success) {
        this.closeModal(true);
        this.setState({updatingData: false});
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
