import React, { useState, useRef, useEffect } from 'react'
import { AppFooter, AppHeader, AppSidebar } from '../../../components/index'
import '@fortawesome/fontawesome-free/css/all.min.css';
import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';
import { DataLoader } from '../../../components/DataLoader';
import TableReport from './TableReport';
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

const Report = () => {
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState(defaultCountry);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [bioregions, setBioregions] = useState([]);
  const [bioregion, setBioregion] = useState("");
  const [loadingBioregions, setLoadingBioregions] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({ noConfDate: false, noDesigDate: false, expiredDate: false });
  const [pendingChanges, setPendingChanges] = useState(false);
  const [error, setError] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [modalItem, setModalItem] = useState({});
  const [modalError, setModalError] = useState("");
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
      }
      setLoadingBioregions(false);
    });
  }

  let changeCountry = (country) => {
    setCountry(country);
    turnstoneRef.current?.clear();
    turnstoneRef.current?.blur();
    if(country !== "") {
      forceRefreshData();
      changeCountryParam(country);
    }
  }

  let changeBioregion = (biroegion) => {
    setBioregion(biroegion);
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
    forceRefreshData();
  }

  let downloadData = () => {
    setIsDownloading(true);
    let url = ConfigData.CLOCKWORK_DOWNLOAD;
    url += '?country=' + countries.find(a=>a.code === country)?.name;
    url += '&bioregion=' + bioregion;
    url += '&noConfDate=' + filters.noConfDate;
    url += '&noDesigDate=' + filters.noDesigDate;
    url += '&expiredDate=' + filters.expiredDate;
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

  let openModal = (data) => {
    setModalVisible(true);
    if (data) {
      setModalItem(data);
    }
  }

  let closeModal = () => {
    setModalVisible(false);
    setModalItem({});
    setShowModal(false);
    forceRefreshData();
    setRefresh(refresh+1);
  }

  let forceRefreshData = () => {
    setIsLoading(true);
  }

  useEffect(() => {
    if(countries.length === 0 ){
      loadCountries();
    }
    if(bioregions.length === 0 ){
      loadBioregions();
    }
  }, []);

  const page = UtilsData.SIDEBAR["clockwork"].find(a => a.option === "report");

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
              <div>
                <CAlert color="danger" visible={error.length > 0}>{error}</CAlert>
              </div>
              <div className={"d-flex flex-start align-items-center p-3 card-lineage-type" + (isLoading || pendingChanges ? ' disabled' : '')}>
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
                    <li>
                      <div className="checkbox">
                        <input type="checkbox" className="input-checkbox" id="edition_check_noDesigDate" checked={filters.noDesigDate} onClick={(e)=>changeFilter("noDesigDate", e.currentTarget.checked)} />
                        <label htmlFor="edition_check_noDesigDate" className="input-label badge color--default">No SAC designated date</label>
                      </div>
                    </li>
                    <li>
                      <div className="checkbox">
                        <input type="checkbox" className="input-checkbox" id="edition_check_expiredDate" checked={filters.expiredDate} onClick={(e)=>changeFilter("expiredDate", e.currentTarget.checked)} />
                        <label htmlFor="edition_check_expiredDate" className="input-label badge color--default">SAC date delayed</label>
                      </div>
                    </li>
                    </ul>
                </div>
              </div>
              <CRow>
                <CCol sm={12} md={4} lg={4} className="d-flex mb-4"></CCol>
                <CCol sm={12} md={4} lg={4} className="mb-4">
                  <div className="select--right">
                    <CFormLabel className='form-label form-label-reporting col-md-4 col-form-label' disabled={isLoading || pendingChanges}>Bioregion</CFormLabel>
                      <CFormSelect aria-label="Bioregion select" className='form-select-reporting'
                        disabled={isLoading || pendingChanges} value={bioregion} onChange={(e)=>changeBioregion(e.target.value)}>
                      {
                        bioregions.length > 0 && bioregions?.map((e)=><option value={e.code} key={e.code}>{e.name}</option>)
                      }
                    </CFormSelect>
                  </div>
                </CCol>
                <CCol sm={12} md={4} lg={4} className="mb-4">
                  <div className="select--right">
                    <CFormLabel className='form-label form-label-reporting col-md-4 col-form-label' disabled={isLoading || pendingChanges}>Country</CFormLabel>
                      <CFormSelect aria-label="Country select" className='form-select-reporting'
                        disabled={isLoading || pendingChanges} value={country} onChange={(e)=>changeCountry(e.target.value)}>
                      {
                        countries.length > 0 && countries?.map((e)=><option value={e.code} key={e.code}>{e.name}</option>)
                      }
                    </CFormSelect>
                  </div>
                </CCol>
              </CRow>
              <CRow className={pendingChanges ? 'disabled' : ''}>
                <CCol md={12} lg={12} >
                  <TableReport
                    status="Proposed" 
                    country = {countries.find(a=>a.code === country)?.name}
                    bioregion = {bioregion}
                    filters = {filters}
                    refresh = {refresh}
                    setRefresh = {(v)=>{setRefresh(v)}}
                    updateModalValues={updateModalValues}
                    setSitecodes={() => {}}
                    showModal={showModal}
                    openModal={openModal}
                    errorMessage = {modalError}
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
    </>
  )
}

export default Report
