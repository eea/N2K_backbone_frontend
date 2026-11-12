import React, { useState, useEffect, useRef } from 'react'
import { useTable, usePagination, useFilters,useGlobalFilter, useAsyncDebounce, useSortBy, useExpanded, useRowSelect } from 'react-table'
import {matchSorter} from 'match-sorter'
import ConfigData from '../../../config.json';
import {
  CPagination,
  CPaginationItem,
  CTooltip,
  CButton,
  CImage,
  CAlert
} from '@coreui/react'
import {DataLoader} from '../../../components/DataLoader';
import merge from './../../../assets/images/merge.svg'
import split from './../../../assets/images/split.svg'
import creation from './../../../assets/images/creation.svg'
import deletion from './../../../assets/images/deletion.svg'

  function DefaultColumnFilter({
    column: { filterValue, preFilteredRows, setFilter },
  }) {
    const count = preFilteredRows.length
  
    return (
      <input
        value={filterValue || ''}
        onChange={e => {
          setFilter(e.target.value || undefined)
        }}
        placeholder={`Search`}
        className="input--table-filters"
      />
    )
  }

  function fuzzyTextFilterFn(rows, id, filterValue) {
    return matchSorter(rows, filterValue, { keys: [row => row.values[id]] })
  }
  
  fuzzyTextFilterFn.autoRemove = val => !val

  function Table({ columns, data, currentPage, currentSize, loadPage }) {

    const filterTypes = React.useMemo(
        () => ({
          fuzzyText: fuzzyTextFilterFn,
          text: (rows, id, filterValue) => {
            return rows.filter(row => {
              const rowValue = row.values[id]
              return rowValue !== undefined
                ? String(rowValue)
                    .toLowerCase()
                    .startsWith(String(filterValue).toLowerCase())
                : true
            })
          },
        }),
        []
      )

    const defaultColumn = React.useMemo(
        () => ({
            Filter: DefaultColumnFilter,            
        })
    )
    const {
      getTableProps,
      getTableBodyProps,
      headerGroups,
      prepareRow,
      page, 
      canPreviousPage,
      canNextPage,
      pageOptions,
      pageCount,
      gotoPage,
      nextPage,
      previousPage,
      setPageSize,
      state: { pageIndex, pageSize, filters, globalFilter },
    } = useTable(
      {
        columns,
        data,
        defaultColumn,
        filterTypes,
        initialState: {pageIndex: currentPage || 0, pageSize: currentSize || 30},
      },
      useFilters,
      useGlobalFilter,
      useSortBy,
      useExpanded,
      usePagination,
      useRowSelect
    )

    useEffect(() => {
      if(pageIndex > 0 && pageIndex >= pageOptions.length) {
        gotoPage(0);
        loadPage(0, currentSize);
      }
    }, [pageOptions.length]);

    const isMounted = React.useRef(false);
    useEffect(() => {
      if(!isMounted.current) {
        isMounted.current = true;
        return;
      }
      gotoPage(0);
      loadPage(0, currentSize);
    }, [JSON.stringify(filters), globalFilter]);

    // Render the UI for your table
    return (
      <>
        <table  className="table" {...getTableProps()}>
          <thead>
            {headerGroups.map(headerGroup => (
              <tr {...headerGroup.getHeaderGroupProps()}>
                {headerGroup.headers.map(column => (
                  <th key={column.id} style={{width:column.cellWidth}}>
                    {column.render('Header')}
                    <div>{column.canFilter ? column.render('Filter') : null}</div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody {...getTableBodyProps()}>
            {page.map((row, i) => {
              prepareRow(row)
              return (
                <tr {...row.getRowProps()}>
                  {row.cells.map(cell => {
                    return <td {...cell.getCellProps()} className={cell.column.className}>{cell.render('Cell')}</td>
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
        <pre>
            
        </pre>
        <CPagination>
          <CPaginationItem onClick={() => {gotoPage(0); loadPage(0, currentSize);}} disabled={!canPreviousPage}>
            <i className="fa-solid fa-angles-left"></i>
          </CPaginationItem>
        <CPaginationItem onClick={() => {previousPage(); loadPage(pageIndex - 1, currentSize);}} disabled={!canPreviousPage}>
            <i className="fa-solid fa-angle-left"></i>
          </CPaginationItem>
          <span>
            Page{' '}
            <strong>
              {pageIndex + 1} of {pageOptions.length}
            </strong>{' '}
            ({data.length === 1 ? data.length + " result" : data.length + " results"})
          </span>
          <CPaginationItem onClick={() => {nextPage(); loadPage(pageIndex + 1, currentSize);}} disabled={!canNextPage}>
            <i className="fa-solid fa-angle-right"></i>
          </CPaginationItem>
          <CPaginationItem onClick={() => {gotoPage(pageOptions.length - 1); loadPage(pageOptions.length - 1, currentSize);}} disabled={!canNextPage}>
            <i className="fa-solid fa-angles-right"></i>
          </CPaginationItem>
          <div className='pagination-rows'>
            <label className='form-label'>Rows per page</label>
            <select
              className='form-select'
              value={pageSize}
              onChange={e => {setPageSize(Number(e.target.value)); gotoPage(0); loadPage(0, Number(e.target.value));}}
            >
              {[10, 20, 30, 40, 50].map(pageSize => (
                <option key={pageSize} value={pageSize}>
                  {pageSize}
                </option>
              ))}
            </select>
          </div>
        </CPagination>
      </>
    )
  }
  
  function TableReport(props) {
    const [isLoading, setIsLoading] = useState(false);
    const [changesData, setChangesData] = useState([]);
    const [errorRequest, setErrorRequest] = useState(false);
    const [currentPage, setCurrentPage] = useState(0);
    const [currentSize, setCurrentSize] = useState(30);
    const prevViewKey = useRef(props.country + '|' + props.bioregion + '|' + JSON.stringify(props.filters));

    let dl = new(DataLoader);

    let loadPage = (page, size) => {
      setCurrentPage(page);
      setCurrentSize(size);
    }

    const formatDate = (date) => {
      date = new Date(date);
      var d = date.getDate();
      var m = date.getMonth() + 1;
      var y = date.getFullYear();
      date = (d <= 9 ? '0' + d : d) + '/' + (m <= 9 ? '0' + m : m) + '/' + y;
      return date;
    };

    let showModal = (data) => {
      props.openModal(data);
    }

    const columns = React.useMemo(
      () => [
        {
          Header: 'Site Code',
          accessor: 'SiteCode',
          className:"cell-sitecode",
          Cell: ({ row }) => {
            return (
              row.values.SiteCode ? (
                <CTooltip
                  content={row.original.SiteName}
                  placement="top"
                >
                  <div>
                    {row.values.SiteCode + " - " + row.original.SiteName}
                  </div>
                </CTooltip>
              ) : null
            )
          },
        },
        {
          Header: 'First publication list',
          accessor: 'PublicationList',
          Cell: ({ cell }) => (
            cell.value?.replace(/,/g, ", ") ?? null
          ),
        },
        {
          Header: 'Code of the decision',
          accessor: 'DecisionCode',
        },
        {
          Header: 'SCI proposed date',
          accessor: 'PropDate',
          Cell: ({ cell }) => (
            cell.value ? formatDate(cell.value) : null
          ),
        },
        {
          Header: 'SCI confirmed date',
          accessor: 'ConfDate',
          Cell: ({ cell }) => (
            cell.value ? formatDate(cell.value) : null
          ),
        },
        {
          Header: 'SAC designated date',
          accessor: 'DesigDate',
          Cell: ({ cell }) => (
            cell.value ? formatDate(cell.value) : null
          ),
        },
        {
          Header: () => null, 
          accessor: 'LineageChangeType',
          disableFilters: true,
          Cell: ({ row }) => {
            if(row.values.LineageChangeType === "Recode")
              return (
                <CTooltip
                  content="Site Recode"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <i className="fa-solid fa-repeat"/>
                  </div>
                </CTooltip>
              )
            else if(row.values.LineageChangeType === "Split")
              return (
                <CTooltip
                  content="Site Split"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <CImage src={split} className="ico--md "></CImage>
                  </div>
                </CTooltip>
              )
            else if(row.values.LineageChangeType === "Merge")
              return (
                <CTooltip
                  content="Site Merge"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <CImage src={merge} className="ico--md "></CImage>
                  </div>
                </CTooltip>
              )
            else if(row.values.LineageChangeType === "Creation")
              return (
                <CTooltip
                  content="Site Creation"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <CImage src={creation} className="ico--md "></CImage>
                  </div>
                </CTooltip>
              )
            else if(row.values.LineageChangeType === "Deletion")
              return (
                <CTooltip
                  content="Site Deletion"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <CImage src={deletion} className="ico--md "></CImage>
                  </div>
                </CTooltip>
              )
            else
              return (null);
          },
        },
      ],
      []
    )
    
    let loadData= ()=>{
      if (isLoading) return;
      setIsLoading(true);
      props.setLoadingSites(true);

      let url = ConfigData.CLOCKWORK_GET_SITES;
      url += 'country=' + props.country;
      url += '&bioregion=' + props.bioregion;
      url += '&noConfDate=' + props.filters.noConfDate;
      url += '&noDesigDate=' + props.filters.noDesigDate;
      url += '&expiredDate=' + props.filters.expiredDate ;
      url += '&page=1';
      url += '&pageLimit=0';

      dl.fetch(url)
      .then(response => response.json())
      .then(data => {
        if(data?.Success) {
          if(Object.keys(data.Data.Data).length===0) {
            setChangesData("nodata");
            props.setSitecodes("nodata");
          } else {
            setChangesData(data.Data.Data);
            props.setSitecodes(data.Data.Data);
          }
        }
        else {
          setChangesData("nodata");
          props.setSitecodes("nodata");
          setErrorRequest(true);
        }
        setIsLoading(false);
        props.setLoadingSites(false);
      })
    }

    useEffect(() => {
      if(props.loadingCountries) return;
      if(props.loadingBioregions) return;
      if(!props.country) {
        setChangesData("nodata");
        setIsLoading(false);
        props.setSitecodes({});
        return;
      }
      const viewKey = props.country + '|' + props.bioregion + '|' + JSON.stringify(props.filters);
      if(prevViewKey.current !== viewKey) {
        prevViewKey.current = viewKey;
        setCurrentPage(0);
      }
      loadData();
    }, [props.country, props.loadingCountries, props.bioregion, props.loadingBioregions,, props.filters, props.refresh]);

    if(isLoading || props.loadingCountries) {
      return (<div className="loading-container"><em>Loading...</em></div>)
    }
    if(changesData === "nodata") {
      if(errorRequest) {
        return (<CAlert color="danger" className="mt-3">Something went wrong</CAlert>)
      }
      return (<div className="nodata-container"><em>No Data</em></div>)
    }
    return (
      <>
        <Table
          columns={columns}
          data={changesData}
          currentPage={currentPage}
          currentSize={currentSize}
          loadPage={loadPage}
        />
        {props.showModal && showModal(props.showModal)}
      </>
    )
  }

export default TableReport