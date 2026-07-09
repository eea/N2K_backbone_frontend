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
  CAlert,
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
  CPaginationItem
} from '@coreui/react'

import {DataLoader} from '../../../components/DataLoader';

export class ModalHistory extends Component {
  constructor(props) {
    super(props);
    this.dl = new(DataLoader);
    this.isDataLoaded = false;
    this.state = {
      loading: true,
      data: [],
      message: "",
      pageIndex: 0,
      pageSize: 10,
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

  close(refresh){
    this.isDataLoaded = false;
    this.props.close(refresh);
    this.setState({
      loading: true,
      data: [],
      message: "",
      pageIndex: 0,
      pageSize: 10,
    });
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

  renderModal() {
    return(
      <>
        <CModalHeader>
          <CModalTitle>{this.props.decision}</CModalTitle>
        </CModalHeader>
        <CModalBody >
          <CModalBody>
            <CNav variant="tabs" role="tablist">
              <CNavItem>
                <CNavLink
                  href="javascript:void(0);"
                  active={true}
                >
                  Edited sites
                </CNavLink>
              </CNavItem>
            </CNav>
            <CTabContent>
              {this.state.message && <CAlert color="danger">{this.state.message}</CAlert>}
              {this.state.loading ?
                <div className="loading-container"><em>Loading...</em></div>
                : <CTabPane role="tabpanel" aria-labelledby="profile-tab" visible={true}>
                  {this.renderTable()}
                </CTabPane>
              }
            </CTabContent>
          </CModalBody>
        </CModalBody>
      </>
    )
  }

  render() {
    return(
      <>
        <CModal scrollable size="xl" visible={this.isVisible()} backdrop="static" onClose={()=>this.close()}>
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

    const columns = ["SiteCode", "PublicationList", "DecisionCode", "PropDate", "ConfDate"];
    const headerNames = {
      SiteCode: "Site Code",
      PublicationList: "First publication list",
      DecisionCode: "Code of the decision",
      PropDate: "SCI proposed date",
      ConfDate: "SCI confirmed date",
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
            else if(k === "PropDate" || k === "ConfDate")
              return (<CTableDataCell key={k}>{v && this.formatDate(v)}</CTableDataCell>)
            return (<CTableDataCell key={k}>{v}</CTableDataCell>)
          })}
        </CTableRow>
      )

    return (
      <>
        <CTable className="my-3">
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
      </>
    )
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
