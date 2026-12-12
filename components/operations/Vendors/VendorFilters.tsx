"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useState } from "react";

interface VendorFiltersProps {
  onSearch: (filters: FilterValues) => void;
  onReset: () => void;
}

export interface FilterValues {
  name: string;
  accountStatus: string;
  businessStatus: string;
}

export function VendorFilters({ onSearch, onReset }: VendorFiltersProps) {
  const [filters, setFilters] = useState<FilterValues>({
    name: "",
    accountStatus: "",
    businessStatus: "",
  });

  const handleInputChange = (field: keyof FilterValues, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearch = () => onSearch(filters);

  const handleReset = () => {
    setFilters({ name: "", accountStatus: "", businessStatus: "" });
    onReset();
  };

  const inputCls =
    "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-success";
  const labelCls = "block text-sm font-medium mb-1.5";

  return (
    <div className="glass-card p-4 sm:p-6 mb-6 w-full">
      {/* 1 col → 2 col → 4 col */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Name */}
        <div>
          <label className={`${labelCls} text-primary`}>Name</label>
          <input
            type="text"
            value={filters.name}
            onChange={(e) => handleInputChange("name", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className={inputCls}
            placeholder="Enter name"
          />
        </div>

        {/* Account Status */}
        <div>
          <label className={`${labelCls} text-primary`}>Account Status</label>
          <NativeSelect
            value={filters.accountStatus}
            onChange={(e) => handleInputChange("accountStatus", e.target.value)}
          >
            <option value="">Select Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </NativeSelect>
        </div>

        {/* Business Status */}
        <div>
          <label className={`${labelCls} text-primary`}>Business Status</label>
          <NativeSelect
            value={filters.businessStatus}
            onChange={(e) => handleInputChange("businessStatus", e.target.value)}
          >
            <option value="">Select Status</option>
            <option value="registered">Registered</option>
            <option value="unregistered">Unregistered</option>
            <option value="pending">Pending</option>
          </NativeSelect>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 items-end">
          <button
            onClick={handleSearch}
            className="flex-1 h-[42px] px-4 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all duration-300 bg-gradient-to-r from-primary to-primary/90"
          >
            Search
          </button>
          <button
            onClick={handleReset}
            className="flex-1 h-[42px] px-4 text-primary rounded-xl text-sm font-bold border border-primary/20 hover:bg-primary/5 active:scale-95 transition-all duration-300 bg-white shadow-sm"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
