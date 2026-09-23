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
import inherited from './../../../assets/images/inherited.svg'

  const IndeterminateCheckbox = React.forwardRef(
    ({ indeterminate, ...rest }, ref) => {
      const defaultRef = React.useRef()
      const resolvedRef = ref || defaultRef

      React.useEffect(() => {
        resolvedRef.current.indeterminate = indeterminate
      }, [resolvedRef, indeterminate])

      return (
        <>
          <div className={"checkbox" + (rest.hidden ? " d-none" :"")} >
            <input ref={resolvedRef} {...rest} type="checkbox" className="input-checkbox"/>
            <label htmlFor={rest.id} style={{display: rest.disabled ? "none" : ""}}></label>
          </div>
        </>
      )
    }
  )

  const ClearSelectionLink = React.forwardRef(
    ({ indeterminate, ...rest }, ref) => {
      const defaultRef = React.useRef()
      const resolvedRef = ref || defaultRef

      React.useEffect(() => {
        resolvedRef.current.indeterminate = indeterminate
      }, [resolvedRef, indeterminate])

      return (
        <>
         <div className={"hiddenCheckbox" + (rest.hidden ? " d-none" :"")} >
            <input ref={resolvedRef} {...rest} type="checkbox" className="input-checkbox"/>
            <label htmlFor={rest.id}>
              <span className="message-board-link">Clear selection</span>
            </label>
          </div>
        </>
      )
    }
  )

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

  function Table({ columns, data, setSelected, disableSelection, currentPage, currentSize, loadPage }) {

    const [selectedRows, setSelectedRows] = useState(0);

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
      isAllPageRowsSelected,
      toggleAllRowsSelected,
      getToggleAllPageRowsSelectedProps,
      state: { pageIndex, pageSize, selectedRowIds },
    } = useTable(
      {
        columns,
        data,
        defaultColumn,
        filterTypes,
        initialState: {pageIndex: currentPage || 0, pageSize: currentSize || 30},
        // manualPagination: true,
        // pageCount: pgCount,
      },
      useFilters,
      useGlobalFilter,
      useSortBy,
      useExpanded,
      usePagination,
      useRowSelect,
      (hooks) => {
        if (disableSelection) return;
        hooks.visibleColumns.push((columns) => [
          {
            id: "selection",
            Header: ({ }) => (
              <div>
                <IndeterminateCheckbox {...getToggleAllPageRowsSelectedProps()} id={"tablemanagement_check_all"} />
              </div>
            ),
            Cell: ({ row }) => (
              <IndeterminateCheckbox {...row.getToggleRowSelectedProps()} name={"chk_"+row.original.SiteCode} sitecode={row.original.SiteCode} id={"tablemanagement_check_" + row.original.SiteCode} />
            ),
            canFilter: false
          },
          ...columns
        ]);
      }
    )

    useEffect(() => {
      if(setSelected) {
        setSelected(Object.keys(selectedRowIds).map(v => data[v]).filter(Boolean));
      }
    }, [selectedRowIds, data]);

    useEffect(() => {
      if(pageIndex > 0 && pageIndex >= pageOptions.length) {
        gotoPage(0);
        loadPage(0, currentSize);
      }
    }, [pageOptions.length]);

    // Render the UI for your table
    return (
      <>
        {isAllPageRowsSelected &&
          (
            selectedRows === data.length ?
            <div className="message-board">
              <span className="message-board-text">All the <b>{data.length}</b> sites are selected</span>
              <ClearSelectionLink {...getToggleAllPageRowsSelectedProps()} id={"clear_check_all"} onChange={() => {toggleAllRowsSelected(false); setSelectedRows(0)}}/>
            </div>
            :
            <div className="message-board">
              <span className="message-board-text">The <b>{page.length}</b> sites of this page are selected</span>
              <span className="message-board-link"
                onClick={() => {toggleAllRowsSelected(true); setSelectedRows(data.length)}}>
              Select {data.length} sites</span>
            </div>
          )
        }
        <table  className="table" {...getTableProps()}>
          <thead>
            {headerGroups.map(headerGroup => (
              <tr {...headerGroup.getHeaderGroupProps()}>
                {headerGroup.headers.map(column => (
                  <th key={column.id} style={{width:column.cellWidth}}>
                    {column.render('Header')}
                  </th>
                ))}
              </tr>
            ))}
             <tr>
          </tr>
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
  
  function TableManagement(props) {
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

    let getSite = () => {
      if(changesData.length > 0) {
        const site = changesData.filter(v => v.SiteCode === props.site)[0];
        if(site) {
          props.setSite("");
          return site;
        }
      }
      return {};
    }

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
          Header: () => null, 
          accessor: 'LineageChangeType',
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
        {
          Header: () => null, 
          accessor: 'SCIOverwriten',
          Cell: ({ row }) => {
            if(row.values.SCIOverwriten)
              return (
                <CTooltip
                  content="SCI confirmed date inherited"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <div className="btn-icon btn-hover">
                      <CImage src={inherited} className="ico--md "></CImage>
                    </div>
                  </div>
                </CTooltip>
              )
            else
              return (null);
          },
        },
        {
          Header: () => null, 
          id: 'edit',
          Cell: ({ row }) => {
            return (
              <CButton color="link" onClick={()=>props.openModal(row.original)}>
                Edit
              </CButton>
            )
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
      url += '&noDesigDate=false';
      url += '&expiredDate=false';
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
    }, [props.country, props.loadingCountries, props.bioregion, props.loadingBioregions, props.filters, props.refresh]);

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
          setSelected={props.setSelected}
          disableSelection={props.bioregion === "all"}
          currentPage={currentPage}
          currentSize={currentSize}
          loadPage={loadPage}
        />
        {props.showModal && showModal(props.showModal)}
      </>
    )
  }

export default TableManagement