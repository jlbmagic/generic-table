import App from "./App";
import React from "react";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import Button from "../components/Button";

window.loadApp = (json) => {
  const obj = JSON.parse(json);
  const queryClient = new QueryClient();
  const container = document.getElementById("root");
  const root = createRoot(container);
  const config = {
    refetchInterval: 100000,
    paginationConfig: { enabled: true, pageSize: 20, pageSizeOptions: [5, 10, 25, 50, 100] },
    fetchScriptName: "Fetch Data",
    rowClickScriptName: "Row Clicked"
    
  }
  const columns = [
    {
      id: "actions",
      header: "Actions",
      size: 120,
      enableSorting: false,
      cell: ({ row }) => (
        <button
          
          onClick={(e) => {
            e.stopPropagation();
            alert(`Action clicked for: ${row.original.fieldData?.CompanyName || 'Unknown'}`);
          }}
          variant="primary"
          size="sm"
        >
          Action
        </button>
      ),
    },
    { accessorKey: "fieldData.CompanyName",filter:true, header: "Name" },
    {accessorKey:"fieldData.City", header:"City"},
    {accessorKey:"fieldData.State", header:"State"},
    {accessorKey:"fieldData.Zip", header:"Zip Code"}
  ];
  root.render(
    <QueryClientProvider client={queryClient}>
      <App columns={columns} config={config} />
    </QueryClientProvider>
  );
};