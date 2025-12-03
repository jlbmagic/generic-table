import React, { useState, useMemo } from "react";
import FmGofer from "fm-gofer";
import {useQuery, useQueryClient, useMutation} from "@tanstack/react-query";
import { fetchFromFileMaker } from "./utils";
import Table from "../components/Table";

const App = ({columns,config}) => {
  const { refetchInterval, paginationConfig, fetchScriptName, rowClickScriptName } = config;

  const queryClient = useQueryClient();
  const [searchMode, setSearchMode] = useState('global'); // 'global' or 'column'
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnFilters, setColumnFilters] = useState({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: paginationConfig.pageSize
  });
  
  const query = useQuery({
    queryKey: ["tableData"],
    queryFn: () => fetchFromFileMaker(fetchScriptName, ""),
    refetchInterval: refetchInterval,
  });

  const handleRowClick = (rowData) => {
    FileMaker.PerformScript(rowClickScriptName, JSON.stringify(rowData));
  };
  // Get filterable columns - memoized to prevent infinite loops
  const filterableColumns = useMemo(() => {
    return columns.filter(col => col.filter !== false);
  }, [columns]);

  // Client-side filtering
  const filteredData = useMemo(() => {
    if (!query.data) return [];
    
    if (searchMode === 'global') {
      // Global search across all filterable columns
      if (!globalFilter || globalFilter.trim() === '') return query.data;
      
      const searchTerm = globalFilter.toLowerCase().trim();
      return query.data.filter(row => {
        return filterableColumns.some(column => {
          const key = column.accessorKey || column.id;
          
          // Handle nested accessors like "fieldData.CompanyName"
          let cellValue;
          if (key.includes('.')) {
            const keys = key.split('.');
            cellValue = keys.reduce((obj, k) => obj?.[k], row);
          } else {
            cellValue = row[key];
          }
          
          const stringValue = cellValue?.toString().toLowerCase() || '';
          return stringValue.includes(searchTerm);
        });
      });
    } else {
      // Column-specific filtering
      const hasActiveFilters = Object.values(columnFilters).some(value => value && value.trim() !== '');
      if (!hasActiveFilters) return query.data;

      return query.data.filter(row => {
        return Object.entries(columnFilters).every(([columnKey, searchTerm]) => {
          if (!searchTerm || searchTerm.trim() === '') return true;
          
          const column = filterableColumns.find(col => (col.accessorKey || col.id) === columnKey);
          if (!column) return true;
          
          // Handle nested accessors like "fieldData.CompanyName"
          let cellValue;
          if (columnKey.includes('.')) {
            const keys = columnKey.split('.');
            cellValue = keys.reduce((obj, k) => obj?.[k], row);
          } else {
            cellValue = row[columnKey];
          }
          
          const stringValue = cellValue?.toString().toLowerCase() || '';
          return stringValue.includes(searchTerm.toLowerCase().trim());
        });
      });
    }
  }, [query.data, searchMode, globalFilter, columnFilters, filterableColumns]);

  const handleColumnFilterChange = (columnKey, value) => {
    setColumnFilters(prev => ({
      ...prev,
      [columnKey]: value
    }));
  };

  const clearAllFilters = () => {
    setGlobalFilter('');
    setColumnFilters({});
  };

  const toggleSearchMode = (mode) => {
    setSearchMode(mode);
    // Clear filters when switching modes
    setGlobalFilter('');
    setColumnFilters({});
  };

  return (
    <div className="h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto h-full flex flex-col">
        {/* Filter Bar */}
        <div className="bg-white shadow-md rounded-lg p-6 mb-6 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Search</h2>
            <div className="flex items-center gap-4">
              {/* Search Mode Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => toggleSearchMode('global')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    searchMode === 'global'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Global Search
                </button>
                <button
                  onClick={() => toggleSearchMode('column')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    searchMode === 'column'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Column Search
                </button>
              </div>
              
              {/* Clear All Button */}
              {((searchMode === 'global' && globalFilter) || 
                (searchMode === 'column' && Object.values(columnFilters).some(value => value && value.trim() !== ''))) && (
                <button
                  onClick={clearAllFilters}
                  className="px-3 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors font-medium text-sm"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>
          
          {/* Search Input(s) */}
          {searchMode === 'global' ? (
            <div>
              <input
                type="text"
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search across all fields..."
                className="w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {filterableColumns.map((column) => {
                const columnKey = column.accessorKey || column.id;
                return (
                  <div key={columnKey}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {column.header}
                    </label>
                    <input
                      type="text"
                      value={columnFilters[columnKey] || ''}
                      onChange={(e) => handleColumnFilterChange(columnKey, e.target.value)}
                      placeholder={`Filter ${column.header}...`}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Data Display */}
        {query.isError ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{query.error.message}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0">
            <Table 
              data={filteredData} 
              columns={columns}
              paginationConfig={paginationConfig}
              pagination={pagination}
              setPagination={setPagination}
                isLoading={query.isLoading}
                onRowClick={handleRowClick}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
