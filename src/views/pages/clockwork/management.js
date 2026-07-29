import React, { useState, useRef, useEffect } from 'react'
import { AppFooter, AppHeader, AppSidebar } from '../../../components/index'
import '@fortawesome/fontawesome-free/css/all.min.css';
import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';
import { DataLoader } from '../../../components/DataLoader';
import { ModalManagement } from './ModalManagement';
import { ConfirmationModal } from './components/ConfirmationModal';
import TableManagement from './TableManagement';
import Turnstone from 'turnstone';
import justificationRequiredImg from './../../../assets/images/exclamation.svg'

import {
  CAlert,
  CCol,
  CContainer,
  CRow,
  CButton,
  CFormLabel,
  CFormSelect,
  CNav,
  CNavItem,
  CNavLink,
  CTabContent,
  CTabPane,
  CImage,
  CSpinner
} from '@coreui/react'

const defaultCountry = () => {
  const searchParams = new URLSearchParams(window.location.href.split('?')[1]);
  const parmCountry = searchParams.get('country');
  return parmCountry ? parmCountry : ConfigData.DEFAULT_COUNTRY ? ConfigData.DEFAULT_COUNTRY : "";
} 

const openSite = () => {
  const searchParams = new URLSearchParams(window.location.href.split('?')[1]);
  const siteCode = searchParams.get('sitecode');
  return siteCode ?? "";
}

const changeCountryParam = (country) => {
  const base = window.location.href.split('?')[0];
  const parms = new URLSearchParams(window.location.href.split('?')[1]);
  if(country) {
    parms.set("country", country);
    location.href = base + '?' + parms.toString();
  }
  else {
    parms.delete("country");
    location.href = base;
  }
}

const Management = () => {
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState(defaultCountry);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [bioregions, setBioregions] = useState([]);
  const [bioregion, setBioregion] = useState("");
  const [loadingBioregions, setLoadingBioregions] = useState(true);
  const [site, setSite] = useState(openSite);
  const [isLoading, setIsLoading] = useState(false);
  const [disabledSearchBtn, setDisabledSearchBtn] = useState(true);
  const [selectOption, setSelectOption] = useState({});
  const [searchList, setSearchList] = useState({});
  const [filters, setFilters] = useState({ noConfDate: false });
  const [siteCodes, setSitecodes] = useState({});
  const [selectedRows, setSelectedRows] = useState([]);
  const [pendingChanges, setPendingChanges] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalItem, setModalItem] = useState({});
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalValues, setModalValues] = useState({
    visibility: false,
    close: () => {
      setModalValues((prevState) => ({
        ...prevState,
        visibility: false
      }));
    }
  });
  const [refresh, setRefresh] = useState(0);
  const turnstoneRef = useRef();
  let dl = new(DataLoader);

  let loadCountries = () => {
    dl.fetch(ConfigData.CLOCKWORK_GET_OVERVIEW)
    .then(response => response.json())
    .then(data => {
      if(data?.Success) {
        let countriesList = [];
        if(data.Data.length > 0) {
          setLoadingCountries(false);
          for(let i in data.Data){
            countriesList.push({name:data.Data[i].CountryName, code:data.Data[i].CountryCode});
          }
          countriesList.sort((a, b) => a.name.localeCompare(b.name));
          countriesList.unshift({name:"All", code:"all"});
          //setPendingChanges(data.Data.some(a => a.HasPendingChanges));
        }
        setCountries(countriesList);
        if(country === "" || !countriesList.some(a => a.code === country)) {
          changeCountry(countriesList[1]?.code);
        }
        if(countriesList[1]) {
          setIsLoading(false);
        }
      }
      setLoadingCountries(false);
    });
  }

  let loadBioregions = () => {
    dl.fetch(ConfigData.BIOREGIONS_GET)
    .then(response => response.json())
    .then(data => {
      if(data?.Success) {
        let bioregionsList = [];
        if(data.Data.length > 0) {
          setLoadingBioregions(false);
          let bioregionData = data.Data.filter(a => !a.isMarine);
          for(let i in bioregionData){
            bioregionsList.push({name:bioregionData[i].RefBioGeoName, code:bioregionData[i].RefBioRegionCode});
          }
          bioregionsList.unshift({name:"All", code:"all"});
        }
        setBioregions(bioregionsList);
        if(bioregion === "" || !bioregionsList.some(a => a.code === bioregion)) {
          setBioregion(bioregionsList[1]?.code);
        }
        if(bioregionsList[1]) {
          setIsLoading(false);
        }
      }
      setLoadingBioregions(false);
    });
  }

  let setCodes = (data) => {
    if(data) {
      setSitecodes(data);
      if(data !== "nodata") {
        setSearchList(getSitesList(data));
      } else {
        setSearchList({});
      }
      setIsLoading(false);
    }
    else if (country){
      setIsLoading(false);
    }
  }

  let getSitesList = (data) => {
    return {
      name: "sites",
      data: data.map ? data.map(x => ({ "search": x.SiteCode + " - " + x.SiteName, ...x })) : [],
      searchType: "contains",
    }
  }

  let changeCountry = (country) => {
    setCountry(country);
    setSitecodes({});
    setSearchList({});
    turnstoneRef.current?.clear();
    turnstoneRef.current?.blur();
    if(country !== "") {
      forceRefreshData();
      changeCountryParam(country);
    }
  }

  let changeBioregion = (biroegion) => {
    setBioregion(biroegion);
    setSitecodes({});
    setSearchList({});
    turnstoneRef.current?.clear();
    turnstoneRef.current?.blur();
    if(country !== "") {
      forceRefreshData();
    }
  }

  let changeFilter = (type, value) => {
    setFilters(prev => ({
      ...prev,
      [type]: value
    }));
    clearSearch();
    forceRefreshData();
  }

  let downloadData = () => {
    setIsDownloading(true);
    let url = ConfigData.CLOCKWORK_DOWNLOAD;
    url += '?country=' + countries.find(a=>a.code === country)?.name;
    url += '&bioregion=' + bioregion;
    url += '&noConfDate=' + filters.noConfDate;
    url += '&noDesigDate=false';
    url += '&expiredDate=false';
    dl.fetch(url)
      .then(data => {
        if(data?.ok) {
          const regExp = /filename="?(?<filename>[^;"]+)"?/;
          const filename = regExp.exec(data.headers.get('Content-Disposition'))?.groups?.filename ?? null;
          data.blob()
            .then(blobresp => {
              downloadFile(filename, blobresp);
            })
        } else {
          setDownloadError(true);
          messageTimeOut();
        }
        setIsDownloading(false);
      });
  }
  
  const downloadFile = (filename, blobresp) => {
    var blob = new Blob([blobresp], { type: "octet/stream" });
    var url = window.URL.createObjectURL(blob);
    let link = document.createElement("a");
    link.download = filename || "Clockwork.zip";
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const messageTimeOut = () => {
    setTimeout(() => {
      setDownloadError(false);
    }, UtilsData.MESSAGE_TIMEOUT);
  }

  function updateModalValues(title, text, primaryButtonText, primaryButtonFunction, secondaryButtonText, secondaryButtonFunction, keepOpen) {
    setModalValues({
      visibility: true,
      title: title,
      text: text,
      primaryButton: (
        primaryButtonText && primaryButtonFunction ? {
          text: primaryButtonText,
          function: () => primaryButtonFunction(),
        }
        : ''
      ),
      secondaryButton: (
        secondaryButtonText && secondaryButtonFunction ? {
          text: secondaryButtonText,
          function: () => secondaryButtonFunction(),
        }
        : ''
      ),
      keepOpen: keepOpen ? true : false,
    });
  }

  let clearSearch = (focus) => {
    turnstoneRef.current?.clear();
    if(!focus) {
      turnstoneRef.current?.blur();
    }
    setDisabledSearchBtn(true);
    setSelectOption({});
  }

  let selectSearchOption = (e) => {
    if (e) {
      setDisabledSearchBtn(false);
      setSelectOption(e);
    }
    else {
      setDisabledSearchBtn(true);
    }
  }

  const item = (props) => {
    return (
      <div className="search--option">
        <div>{props.item.SiteName}</div>
        <div className="search--suboption">{props.item.SiteCode}</div>
      </div>
    )
  }

  const group = (props) => {
    return (
      <div>
        <span className={"badge status--"+props.children.toLowerCase()}>{props.children}</span>
      </div>
    )
  }

  let openModal = (data) => {
    setModalVisible(true);
    if (data) {
      setModalItem({selectedCodes: Array.isArray(data) ? data : [data]});
    } else {
      setModalItem({selectedCodes: selectedRows});
    }
  }

  let closeModal = () => {
    setModalVisible(false);
    setModalItem({});
    setShowModal(false);
    clearSearch();
    forceRefreshData();
    setRefresh(refresh+1);
  }

  let forceRefreshData = () => {
    setIsLoading(true);
    setSearchList({});
    setSitecodes({});
    setIsLoading(false);
  }

  useEffect(() => {
    if(countries.length === 0 ){
      loadCountries();
    }
    if(bioregions.length === 0 ){
      loadBioregions();
    }
  }, []);

  const page = UtilsData.SIDEBAR["clockwork"].find(a => a.option === "management");

  return (
    <>
      <div className="container--main min-vh-100">
        <AppHeader page="clockwork"/>
        <div className="content--wrapper">
          <AppSidebar
            title="Clockwork"
            options={UtilsData.SIDEBAR["clockwork"]}
            active={page.option}
          />
          <div className="main-content">
            <CContainer fluid>
              <div className="d-flex justify-content-between py-3">
                <div className="page-title">
                  <h1 className="h1">{page.name}</h1>
                </div>
                <ul className="btn--list">
                  {bioregion !== "all" &&
                    <li>
                      <CButton color="secondary" onClick={()=>{openModal()}} disabled={selectedRows.length === 0 || pendingChanges}>Edit</CButton>
                    </li>
                  }
                  <li>
                    <CButton
                      color="primary"
                      disabled={isLoading || pendingChanges || isDownloading}
                      onClick={()=>downloadData()}>
                        {isDownloading && <CSpinner size="sm"/>}
                        {isDownloading ? " Downloading" : "Download"}
                      </CButton>
                  </li>
                </ul>
              </div>
              {pendingChanges &&
                <CAlert color="primary" className="d-flex align-items-center">
                  <CImage src={justificationRequiredImg} className="ico--md me-3"></CImage>
                  One or more countries have pending changes. Please manage these changes before editing the SCI dates.
                </CAlert>
              }
              {downloadError &&
                <CAlert color="danger">An error occurred while downloading</CAlert>
              }
              <div className={"d-flex flex-start align-items-center p-3 card-lineage-type" + ((isLoading || Object.keys(siteCodes).length === 0 || pendingChanges) ? ' disabled' : '')}>
                <div className="me-5">
                  <h2 className="card-lineage-type-title">Filter by</h2>
                </div>
                <div>
                  <ul className="btn--list">
                    <li>
                      <div className="checkbox">
                        <input type="checkbox" className="input-checkbox" id="edition_check_noconf" checked={filters.noConfDate} onClick={(e)=>changeFilter("noConfDate", e.currentTarget.checked)} />
                        <label htmlFor="edition_check_noconf" className="input-label badge color--default">No SCI confirmed date</label>
                      </div>
                    </li>
                    </ul>
                </div>
              </div>
              <CRow>
                <CCol sm={12} md={4} lg={4} className="d-flex mb-4">
                  <div className="search--input">
                    <Turnstone
                      id="lineage_search"
                      className="form-control"
                      listbox = {searchList}
                      listboxIsImmutable = {false}
                      placeholder="Search sites by site name or site code"
                      noItemsMessage="Site not found"
                      styles={{input:"form-control", listbox:"search--results", groupHeading:"search--group", noItemsMessage:"search--option"}}
                      onSelect={(e)=>selectSearchOption(e)}
                      ref={turnstoneRef}
                      Item={item}
                      GroupName={group}
                      typeahead={false}
                      disabled={isLoading || Object.keys(siteCodes).length === 0 || siteCodes === "nodata" || pendingChanges}
                    />
                    {Object.keys(selectOption).length !== 0 &&
                      <span className="btn-icon" onClick={()=>clearSearch(true)}>
                        <i className="fa-solid fa-xmark"></i>
                      </span>
                    }
                  </div>
                  <CButton disabled={disabledSearchBtn} onClick={()=>openModal(selectOption)}>
                    <i className="fa-solid fa-magnifying-glass"></i>
                  </CButton>
                  <></>
                </CCol>
                <CCol sm={12} md={4} lg={4} className="mb-4">
                  <div className="select--right">
                    <CFormLabel className='form-label form-label-reporting col-md-4 col-form-label' disabled={isLoading || Object.keys(siteCodes).length === 0 || pendingChanges}>Bioregion</CFormLabel>
                      <CFormSelect aria-label="Bioregion select" className='form-select-reporting'
                        disabled={isLoading || Object.keys(siteCodes).length === 0 || pendingChanges} value={bioregion} onChange={(e)=>changeBioregion(e.target.value)}>
                      {
                        bioregions.length > 0 && bioregions?.map((e)=><option value={e.code} key={e.code}>{e.name}</option>)
                      }
                    </CFormSelect>
                  </div>
                </CCol>
                <CCol sm={12} md={4} lg={4} className="mb-4">
                  <div className="select--right">
                    <CFormLabel className='form-label form-label-reporting col-md-4 col-form-label' disabled={isLoading || Object.keys(siteCodes).length === 0 || pendingChanges}>Country</CFormLabel>
                      <CFormSelect aria-label="Country select" className='form-select-reporting'
                        disabled={isLoading || Object.keys(siteCodes).length === 0 || pendingChanges} value={country} onChange={(e)=>changeCountry(e.target.value)}>
                      {
                        countries.length > 0 && countries?.map((e)=><option value={e.code} key={e.code}>{e.name}</option>)
                      }
                    </CFormSelect>
                  </div>
                </CCol>
              </CRow>
              <CRow className={pendingChanges ? 'disabled' : ''}>
                <CCol md={12} lg={12} >
                  <TableManagement
                    status="Proposed"
                    country = {countries.find(a=>a.code === country)?.name}
                    bioregion = {bioregion}
                    filters = {filters}
                    refresh = {refresh}
                    setRefresh = {(v)=>{setRefresh(v)}}
                    updateModalValues={updateModalValues}
                    setSitecodes={setCodes}
                    setSelected={setSelectedRows}
                    showModal={showModal}
                    openModal={openModal}
                    site={site}
                    setSite={setSite}
                    closeModal={closeModal}
                    loadingCountries={loadingCountries}
                    loadingBioregions={loadingBioregions}
                    setLoadingSites={setIsLoading}
                  />
                </CCol>
              </CRow>
            </CContainer>
          </div>
        </div>
      </div>
      <ModalManagement
        visible={modalVisible}
        close={closeModal}
        updateModalValues={updateModalValues}
        selectedCodes={modalItem.selectedCodes}
      />
      <ConfirmationModal modalValues={modalValues}/>
    </>
  )
}

export default Management
