import React from 'react';
import { Search } from 'lucide-react';

function SearchBar({ value, onChange, placeholder = "Cari di wbdpedia ..." }) {
  return (
    <div className="w-[40%] px-4 py-2 rounded-[5px] border border-[#B3BBC9] flex items-center gap-[21px]">
      <Search className="w-[18px] h-[18px] text-[#B3BBC9] flex-shrink-0" strokeWidth={2} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 text-sm font-sans text-gray-800 placeholder:text-[#B3BBC9] outline-none bg-transparent"
      />
    </div>
  );
}
export default SearchBar; 