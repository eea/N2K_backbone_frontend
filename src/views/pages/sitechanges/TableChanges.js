import React, {useState, useEffect, useRef} from 'react'
import { useTable, usePagination, useFilters,useGlobalFilter, useRowSelect, useAsyncDebounce, useSortBy, useExpanded, initialExpanded } from 'react-table'
import DropdownSiteChanges from './components/DropdownSiteChanges';
import {
  CPagination,
  CPaginationItem,
  CImage,
  CTooltip,
  CAlert
} from '@coreui/react'

import ConfigData from '../../../config.json';
import UtilsData from '../../../data/utils.json';

import {matchSorter} from 'match-sorter'

import { ModalChanges } from './ModalChanges';
import justificationrequired from './../../../assets/images/exclamation.svg'
import merge from './../../../assets/images/merge.svg'
import split from './../../../assets/images/split.svg'
import creation from './../../../assets/images/creation.svg'
import deletion from './../../../assets/images/deletion.svg'
import {DataLoader} from '../../../components/DataLoader';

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

  function GlobalFilter({
    preGlobalFilteredRows,
    globalFilter,
    setGlobalFilter,
  }) {
    const count = preGlobalFilteredRows.length
    const [value, setValue] = React.useState(globalFilter)
    const onChange = useAsyncDebounce(value => {
      setGlobalFilter(value || undefined)
    }, 200)

    return (
      <span>
        Search:{' '}
        <input
          value={value || ""}
          onChange={e => {
            setValue(e.target.value);
            onChange(e.target.value);
          }}
          placeholder={`${count} records...`}
          style={{
            fontSize: '1.1rem',
            border: '0',
          }}
        />
      </span>
    )
  }
  function DefaultColumnFilter({
    column: { filterValue, preFilteredRows, setFilter, filteredRows },
  }) {
    const count = preFilteredRows.length
    const _filteredRows = filteredRows.length

    return (
      /*
      <input
        value={filterValue || ''}
        onChange={e => {
          setFilter(e.target.value || undefined) // Set undefined to remove the filter entirely
        }}
        placeholder={`Search`}
        className="input--table-filters"
      />
      */
     <></>
    )
  }

  function fuzzyTextFilterFn(rows, id, filterValue) {
    return matchSorter(rows, filterValue, { keys: [row => row.values[id]] })
  }

  fuzzyTextFilterFn.autoRemove = val => !val

  function Table({ columns, data, setSelected, siteCodes, currentPage, currentSize, loadPage, status, updateModalValues, isTabChanged, setIsTabChanged, startExpanded }) {
    const pgCount = Math.ceil(siteCodes.length / currentSize);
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
      getToggleAllRowsExpandedProps,
      isAllRowsExpanded,
      state: { pageIndex, pageSize, selectedRowIds, expanded, expandSubRows },
    } = useTable(
      {
        columns,
        data,
        defaultColumn,
        filterTypes,
        initialState: {pageSize: currentSize, pageIndex:currentPage, hiddenColumns: ["EditedDate", "EditedBy", "JustificationRequired"]},
        manualPagination:true,
        pageCount: pgCount,
        paginateExpandedRows: false
      },
      useFilters,
      useGlobalFilter,
      useSortBy,
      useExpanded,
      usePagination,
      useRowSelect,
      (hooks) => {
        hooks.visibleColumns.push((columns) => [
          {
            id: "anyThing",
            Header: ({ toggleRowSelected, isAllPageRowsSelected, page }) => {
              let selectableRowsInCurrentPage = 0;
              let selectedRowsInCurrentPage = 0;
              page.forEach((row) => {
                row.isSelected && selectedRowsInCurrentPage++;
                !row.original.disabled && selectableRowsInCurrentPage++;
              });

              return (
                <div>
                  <IndeterminateCheckbox {...{...getToggleAllPageRowsSelectedProps(), ...checkSelectedRows()}} id={"sitechanges_check_all_" + status} />
                </div>
              );
            },
            Cell: ({ row }) => (
              <IndeterminateCheckbox {...row.getToggleRowSelectedProps()} name={"chk_"+row.original.SiteCode} sitecode={row.original.SiteCode} id={"sitechanges_check_" +  row.original.SiteCode} disabled={row.original.LineageChangeType !== "NoChanges"} style={{display: row.canExpand || row.original.LineageChangeType !== "NoChanges" ? "none" : ""}} />
            )
          },
          ...columns
        ]);
      }
    )

    let checkSelectedRows = () => {
      if(getSelectableCodes(page.map(a=>a.original)).length === page.filter(a => (a.original.LineageChangeType==="NoChanges") && a.isSelected).length && getSelectableCodes(page.map(a=>a.original)).length > 0) {
        return {checked: true, "indeterminate": false};
      }
    }

    let getSelectableCodes = (sites) => {
      return sites.filter(s => s.LineageChangeType == "NoChanges")
    }

    selectedRows === getSelectableCodes(siteCodes).length && setSelected ?
      setSelected(siteCodes.map(v => {return {SiteCode: v.SiteCode, VersionId: v.Version, LineageChangeType: v.LineageChangeType}}))
    :
      setSelected(Object.keys(selectedRowIds).filter(v=>!v.includes(".")).map(v => {return {SiteCode:data[v].SiteCode, VersionId: data[v].Version, LineageChangeType: data[v].LineageChangeType}}))

    let changePage = (page,chunk) => {
      loadPage(page,pageSize);
    }

    // clear selection when tab is changed
    useEffect(() => {
      if(isTabChanged) {
        setIsTabChanged(false);
        toggleAllRowsSelected(false);
      }
    }, [isTabChanged]);

    useEffect(() => {
      if (startExpanded && !document.querySelector(".tab-pane.active .expand-all")?.classList.contains("expanded")) {
        document.querySelector("#sitechanges_expand_all_"+status).click()
      }
    }, [startExpanded]);

    let countSitesOnPage = () => {
      return page.filter(row => !row.id.includes(".") && row.original.LineageChangeType == "NoChanges").length;
    }

    let isAllSelected = () => {
      if(getSelectableCodes(page.map(a => a.original)).length === page.filter(a => a.original.LineageChangeType==="NoChanges" && a.isSelected).length && getSelectableCodes(page.map(a=>a.original)).length > 0) {
        return true;
      }
      else {
        return false;
      }
    }

    // Render the UI for your table
    return (
      <>
      {(isAllPageRowsSelected || isAllSelected()) &&
        (
          (status === 'pending' || status === 'accepted' || status === 'rejected')
          && (selectedRows === getSelectableCodes(siteCodes).length || countSitesOnPage() == getSelectableCodes(siteCodes).length) ?
          <div className="message-board">
            <span className="message-board-text">All the <b>{getSelectableCodes(siteCodes).length}</b> sites are selected</span>
            <ClearSelectionLink {...{...getToggleAllPageRowsSelectedProps(), ...checkSelectedRows()}} id={"clear_check_all_" + status} onChange={() => {toggleAllRowsSelected(false); setSelectedRows(0)}}/>
          </div>
          :
          <div className="message-board">
            <span className="message-board-text">The <b>{countSitesOnPage()}</b> sites of this page are selected</span>
            <span className="message-board-link"
              onClick={() =>(setSelectedRows(getSelectableCodes(siteCodes).length), setSelected(getSelectableCodes(siteCodes)))}>
            Select {getSelectableCodes(siteCodes).length} sites</span>
          </div>
        )
      }
        <table className="table tablechanges" {...getTableProps()}>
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
                <tr {...row.getRowProps()} className={row.canExpand ? "siterow" : "subrow"}>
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
          <CPaginationItem onClick={() => changePage(0,gotoPage(0))} disabled={!canPreviousPage}>
            <i className="fa-solid fa-angles-left"></i>
          </CPaginationItem>
          <CPaginationItem onClick={() => changePage(pageIndex-1,previousPage())} disabled={!canPreviousPage}>
            <i className="fa-solid fa-angle-left"></i>
          </CPaginationItem>
          <span>
            Page{' '}
            <strong>
              {pageIndex+1} of {pageCount}
            </strong>{' '}
            ({siteCodes.length === 1 ? siteCodes.length + " result" : siteCodes.length + " results"})
          </span>
          <CPaginationItem onClick={() => changePage(pageIndex+1,nextPage())} disabled={!canNextPage}>
            <i className="fa-solid fa-angle-right"></i>
          </CPaginationItem>
          <CPaginationItem onClick={() => changePage(pageCount-1,gotoPage(pageCount - 1))} disabled={!canNextPage}>
            <i className="fa-solid fa-angles-right"></i>
          </CPaginationItem>
          <div className='pagination-rows'>
            <label className='form-label'>Rows per page</label>
            <select
              className='form-select'
              value={pageSize}
              onChange={e => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  gotoPage(0);
                  loadPage(0, newSize);
              }}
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

  function TableChanges(props) {
    const [modalItem, setModalItem] = useState({});
    const [modalVisible, setModalVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [changesData, setChangesData] = useState({});
    const [siteCodes, setSitecodes] = useState([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [currentSize, setCurrentSize] = useState(30);
    const [levelCountry, setLevelCountry] = useState({});
    const [errorRequest, setErrorRequest] = useState(false);
    const [startExpanded, setStartExpanded] = useState(false);
    const [isCacheReady, setIsCacheReady] = useState(false);
    const prevFilters = useRef(props.filters);
    const prevOrder = useRef(props.order);
    let dl = new(DataLoader);

    useEffect(() => {
      setIsCacheReady(false);
      props.setDisabledFilters(true);

      if (!props.connection) return;
      const handleMessage = (message) => {
        try {
          const parsed = JSON.parse(message);
          if (parsed.CountryCode === props.country) {
            setIsCacheReady(true);
            props.setDisabledFilters(false);
          }
        } catch (err) {
          console.error("Error parsing message:", err);
        }
      };

      props.connection.on("ChangeCacheLoaded", handleMessage);

      return () => {
        props.connection.off("ChangeCacheLoaded", handleMessage);
      };
    }, [props.connection, props.country]);

    useEffect(() => {
      if (!props.country) return;
      if (!props.connection || !props.connection.connectionId || props.connection.state !== "Connected") {
        return; 
      }
      if (!isCacheReady) {
        loadData(); 
        return;
      }

      const isResetNeeded = prevFilters.current !== props.filters || prevOrder.current !== props.order;
      prevFilters.current = props.filters;
      prevOrder.current = props.order;

      if (isResetNeeded) {
        setCurrentPage(0);
        loadData(0);
      } else {
        loadData();
      }
    }, [props.country, props.connection?.connectionId, isCacheReady, props.connection?.state, props.status, props.level, currentPage, currentSize, props.filters, props.order, props.forceRefresh]);

    let forceRefreshData = () => setChangesData({});

    let getSite = () => {
      if(siteCodes.length > 0) {
        const site = siteCodes.filter(v => v.SiteCode === props.site)[0];
        if(site) {
          props.setSite("");
          return site;
        }
      }
      return {};
    }

    let loadPage = (page,size) => {
      setCurrentPage(page);
      setCurrentSize(size);
      forceRefreshData();
    }

    let showModal = (data) => {
      if(Object.keys(modalItem).length === 0)
        if(props.status == data.status || props.site)
          openModal(data);
    }

    let openModal = (data, activeKey) => {
      setModalItem({...data, ActiveKey: activeKey});
      setModalVisible(true);
    }

    let closeModal = () => {
      setModalVisible(false);
      setModalItem({});
      props.closeModal();
    }

    let setBackToPendingWithVersion = (version) => {
      let newModalItem = modalItem;
      newModalItem.Version = version;
      setModalItem({...newModalItem});
      return setBackToPending(modalItem);
    }

    let setBackToPending = (change, refresh) => {
      return props.setBackToPending(change, refresh)
        .then(data => {
          if(data?.ok){
            if(refresh) {
              forceRefreshData();
            }
          }
          return data;
        });
    }

    let acceptChanges = (change, refresh) => {
      return props.accept(change, refresh)
        .then(data => {
          if(data?.ok){
            if(refresh) {
              forceRefreshData();
            }
          }
          return data;
      });
    }

    let rejectChanges = (change, refresh) => {
      return props.reject(change, refresh)
      .then(data => {
        if(data?.ok){
          if(refresh) {
            forceRefreshData();
          }
        }
        return data;
      });
    }

    let switchMarkChanges = (change) => {
      return props.mark({"SiteCode":change.SiteCode,"VersionId":change.Version,"Justification":!change.JustificationRequired})
      .then(data => {
        if(data?.Success){
          forceRefreshData();
        }else
          alert("something went wrong!");
        return data;
      }).catch(e => {
        alert("something went wrong!");
      });
    }

    let checkRowsExpanded = () => {
      if(document.querySelector(".tab-pane.active .expand-all")?.classList.contains("expanded")) {
        setStartExpanded(true);
      }
      else {
        setStartExpanded(false);
      }
    }

    const columns = React.useMemo(
      () => [
        {
          Header: ({ getToggleAllRowsExpandedProps, isAllRowsExpanded }) => {
            return (
              <div
                {...getToggleAllRowsExpandedProps()}
                className={"row-expand expand-all" + (isAllRowsExpanded ? " expanded" : "")}
                id={"sitechanges_expand_all_" + props.status}
              >
                {isAllRowsExpanded ?
                  <i className="fa-solid fa-square-minus"></i>
                  :
                  <i className="fa-solid fa-square-plus"></i>
                }
              </div>
            );
          },
          id: 'expander',
          cellWidth: '48px',
          Cell: ({ row }) =>
            row.canExpand ? (
              <div
                {...row.getToggleRowExpandedProps({
                  style: {
                    paddingLeft: `${row.depth * 2}rem`,
                  },
                })}
                className="row-expand"
              >
                {row.isExpanded ?
                  <i className="fa-solid fa-square-minus"></i>
                  :
                  <i className="fa-solid fa-square-plus"></i>
                }
              </div>
            ) : null,
        },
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
          }
        },
        {
          Header: 'Site Type',
          accessor: 'SiteType',
        },
        {
          Header: 'Level',
          accessor: 'Level',
          Cell: ({ row }) => {
            return (
              row.original.Level ? (
                <span className={"badge badge--" + row.original.Level.toLowerCase()}>
                  {row.values.Level}
                </span>
              ) : null
            )
          }
        },
        {
          Header: 'Change Category',
          accessor: 'ChangeCategory',
        },
        {
          Header: 'Change Type',
          accessor: 'ChangeType',
          Cell: ({ row }) => {
            const change = row.values.ChangeType
            if (change == "") return null
            const num = (() => {
              if (change.match(/((specie)|(habitat)).+((add)|(del)).+/gi)) return row.original.NumChanges
              if (change.match(/priorityform change/gi)) return row.original.NumChanges
              if (change.match(/((del).+(area)+)/gi)) {
                const res = (Math.abs(row.original.NewValue * 100 / row.original.Detail)).toFixed(4);
                return parseFloat(res) + "%";
              }
              if (change.match(/(spatial area decrease)/gi)) {
                const res = (Math.abs((row.original.OldValue - row.original.NewValue) * 100 / row.original.OldValue)).toFixed(4);
                return parseFloat(res) + "%";
              }
              else return undefined
            })()
            return change + (num != undefined ? ' ('+ num +')' : "")
          }
        },
        {
          Header: () => null,
          accessor: "LineageChangeType",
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
          }
        },
        {
          Header: () => null,
          accessor: 'Justification',
          Cell: ({row}) => (
            <>
              {row.values.JustificationRequired ?
                <CTooltip
                  content="Justification Missing"
                  placement="top"
                >
                  <div className="btn-icon btn-hover">
                    <CImage src={justificationrequired} className="ico--md "></CImage>
                  </div>
                </CTooltip>
              : null }
            </>
          )
        },
        {
          Header: () => null,
          accessor: 'Edition',
          Cell: ({ row }) => {
            return (
              row.values.EditedDate && row.values.EditedBy ? (
                  <CTooltip
                    content={"Edited"
                      + (row.values.EditedDate && " on " + row.values.EditedDate.slice(0,10).split('-').reverse().join('/'))
                      + (row.values.EditedBy && " by " + row.values.EditedBy)}>
                    <div className="btn-icon btn-hover">
                      <i className="fa-solid fa-pen-to-square"></i>
                    </div>
                  </CTooltip>
              ) : null
            )
          }
        },
        {
          Header: () => null,
          accessor: "JustificationRequired",
        },
        {
          Header: () => null,
          accessor: "EditedDate",
        },
        {
          Header: () => null,
          accessor: "EditedBy",
        },
        {
          Header: () => null,
          id: 'dropdownsiteChanges',
          cellWidth: '48px',
          Cell: ({ row }) => {
              const toggleMark = row.values.JustificationRequired ? "Unmark" : "Mark";

              let sdfSiteCode = row.original.ReferenceSiteCode
              if(row.original.LineageChangeType == "Creation" && props.status != "accepted"
                || row.original.LineageChangeType == "Deletion" && props.status == "accepted") {
                sdfSiteCode = null
              }
              if(row.original.LineageChangeType == "Recode" && props.status == "accepted"
                || row.original.LineageChangeType == "Creation" && props.status == "accepted") {
                sdfSiteCode = row.values.SiteCode
              }

              return row.canExpand ? (
                <DropdownSiteChanges actions={getContextActions(row, toggleMark)} siteCode={row.values.SiteCode} toggleMark={toggleMark}
                  referenceSiteCode={sdfSiteCode}/>
              ) : null
          }
        },
      ],
      []
    )

    let getContextActions = (row, toggleMark) => {
      switch(props.status){
        case 'pending':
          return {
            review: ()=>openModal(row.original),
            accept: ()=>props.updateModalValues("Accept Changes",
              "This will accept all the site changes" + (row.original.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be accepted: " + row.original.AffectedSites.split(",").join(", ") : ""),
              "Continue", ()=>acceptChanges(row.original, true).catch(e => {props.showErrorMessage("Accept changes"); console.log(e)}), "Cancel", ()=>{}),
            reject: ()=>props.updateModalValues("Reject Changes",
              "This will reject all the site changes" + (row.original.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be rejected: " + row.original.AffectedSites.split(",").join(", ") : ""),
              "Continue", ()=>rejectChanges(row.original, true).catch(e => {props.showErrorMessage("Reject changes"); console.log(e)}), "Cancel", ()=>{}),
            mark: ()=>props.updateModalValues(`${toggleMark} Changes`, `This will ${toggleMark.toLowerCase()} all the site changes`, "Continue", ()=>switchMarkChanges(row.original), "Cancel", ()=>{}),
          }
        case 'accepted':
          return {
            review: ()=>openModal(row.original),
            backPending: ()=>props.updateModalValues("Back to Pending",
              "This will set the changes back to Pending" + (row.original.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be set back to pending: " + row.original.AffectedSites.split(",").join(", ") : ""),
              "Continue", ()=>setBackToPending(row.original, true).catch(e => {props.showErrorMessage("Back to pending"); console.log(e)}), "Cancel", ()=>{}),
            edition: ()=>openModal(row.original, 3),
          }
        case 'rejected':
          return {
            review: ()=>openModal(row.original),
            backPending: ()=>props.updateModalValues("Back to Pending",
              "This will set the changes back to Pending" + (row.original.AffectedSites ? ", including lineage changes. Those sites related to this by lineage changes will also be set back to pending: " + row.original.AffectedSites.split(",").join(", ") : ""),
              "Continue", ()=>setBackToPending(row.original, true).catch(e => {props.showErrorMessage("Back to pending"); console.log(e)}), "Cancel", ()=>{}),
          }
        default:
          return {}
      }
    }

    const getFiltersBody = (sorting) => {
      let order = Object.values(UtilsData.ORDER).flat().find(i => i.name === props.order);
      const body = {
        Country: props.country,
        Filters: [
          {
            "Name": "Status",
            "Value": props.status.replace(/^./, (char) => char.toUpperCase())
          },
          {
            "Name": "Level",
            "Value": props.level.replace(/^./, (char) => char.toUpperCase())
          }
        ],
        ...(sorting && {
          SortedBy: [
            {
              "FieldName": order?.name,
              "SortOrder": order?.sort
            }
          ]
        })
      };

      const selectedSiteTypes = UtilsData.FILTERS.SiteType
        ?.filter(filter => props.filters?.includes(filter.name))
        .map(filter => filter.name);

      if (selectedSiteTypes && selectedSiteTypes.length > 0) {
        body.Filters.push({
          Name: "SiteType",
          Value: selectedSiteTypes.join(",")
        });
      }

      Object.keys(UtilsData.FILTERS).forEach(category => {
        if (category === "SiteType") return;

        UtilsData.FILTERS[category].forEach(filter => {
          if (props.filters?.includes(filter.name)) {
            body.Filters.push({
              Name: filter.name,
            });
          }
        });
      });
      return body;
    }

    let getSiteCodes= () => {
      sendRequest(ConfigData.SITECODES_GET,"POST",getFiltersBody())
      .then(response => response.json())
      .then(data => {
        if(data?.Success) {
          props.setSitecodes(props.status,data.Data);
          setSitecodes(data.Data);
        }
      })
    }

    let loadData = (forcedPage) => {
      if(props.getRefresh()||(!isLoading && changesData!=="nodata" && Object.keys(changesData).length===0)){
        let promises = [];
        setIsLoading(true);
        props.setLoadingSites(true);
        checkRowsExpanded();
        let page = forcedPage !== undefined ? forcedPage : currentPage;
        let size = currentSize;
        
        if(props.getRefresh()||(Object.keys(levelCountry).length === 0)||(levelCountry.level!==props.level)||(levelCountry.country!==props.country)){
          props.setRefresh(props.status,false);
          promises.push(getSiteCodes());
          if(levelCountry.country!==props.country || levelCountry.level!==props.level){
            page = 0;
            size = 30;
            setCurrentPage(page);
            setCurrentSize(size);
            setStartExpanded(false);
          }
          setLevelCountry({level:props.level,country:props.country});
        }

        const connectionId = props?.connection?.connectionId;
        promises.push(
          sendRequest(ConfigData.SITECHANGES_GET+'page='+(page+1)+'&limit='+size,"POST",getFiltersBody(true),false,{"SocketID":connectionId})
          .then(response => response.json())
          .then(data => {
            if(data?.Success) {
              if(Object.keys(data.Data).length===0)
                setChangesData("nodata");
              else {
                data.Data.map(a => {let row = a; a.SiteType = UtilsData.SITE_TYPES[a.SiteType]; return row});
                setChangesData(data.Data);
              }
            }
            else {
              setChangesData("nodata");
              setErrorRequest(true);
              console.log("Error: " + data.Message);
            }
          })
        )
        Promise.all(promises).then(() => {
          setIsLoading(false);
          props.setLoadingSites(false);
        });
      }
    }

    const sendRequest = (url,method,body,path,customHeaders = {}) => {
      const options = {
        method: method,
        headers: {
          'Content-Type': path? 'multipart/form-data' :'application/json',
          ...customHeaders
        },
        body: path ? body : JSON.stringify(body),
      };
      return dl.fetch(url, options)
    }

    useEffect(() => {
      if(props.country === "") return;
      if(!props.country) {
        setChangesData("nodata");
        setSitecodes([]);
        props.setSitecodes({});
        setIsLoading(false);
      }
    }, [props.country]);

    if (changesData === "nodata") {
      if (errorRequest) {
        return (<CAlert color="danger" className="mt-3">Something went wrong</CAlert>);
      } else {
        return (<div className="nodata-container"><em>No Data</em></div>);
      }
    } else if (isLoading || !Array.isArray(changesData)) {
      return (<div className="loading-container"><em>Loading...</em></div>);
    } else {
      const data = getSite();
      if(data.SiteCode){
        showModal(data);
      }

      return (
        <>
          <Table
            columns={columns}
            data={changesData}
            setSelected={props.setSelected}
            siteCodes={siteCodes}
            currentPage={currentPage}
            currentSize={currentSize}
            loadPage = {loadPage}
            status={props.status}
            isTabChanged={props.isTabChanged}
            setIsTabChanged={props.setIsTabChanged}
            startExpanded={startExpanded}
          />
          {props.showModal && showModal(props.showModal)}
          <ModalChanges
            visible = {modalVisible}
            close = {closeModal}
            accept={(changes)=>acceptChanges(changes)}
            reject={(changes)=>rejectChanges(changes)}
            backToPending={(version) => setBackToPendingWithVersion(version)}
            mark={()=>switchMarkChanges(modalItem)}
            status={props.status}
            level={props.level}
            item={modalItem.SiteCode}
            version={modalItem.Version}
            country={props.country}
            updateModalValues = {props.updateModalValues}
            justificationRequired={modalItem.JustificationRequired}
            activeKey={modalItem.ActiveKey}
            lineageChangeType={modalItem.LineageChangeType}
            hasChanges = {props.modalHasChanges}
            setHasChanges = {props.setModalHasChanges}
          />
        </>
      )
    }
  }

export default TableChanges
