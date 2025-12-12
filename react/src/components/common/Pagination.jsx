import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function Pagination({ 
  currentPage, 
  totalPages, 
  itemsPerPage, 
  totalItems,
  onPageChange, 
  onItemsPerPageChange 
}) {
  const itemsPerPageOptions = [5, 10, 15, 20];
  
  // Calculate start and end entry numbers
  const startEntry = (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalItems);
  
  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages = [];
    
    if (totalPages <= 5) {
      // Show all pages if total is 5 or less
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);
      
      if (currentPage > 3) {
        pages.push('...');
      }
      
      // Show pages around current page
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) {
          pages.push(i);
        }
      }
      
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }
      
      // Always show last page
      if (!pages.includes(totalPages)) {
        pages.push(totalPages);
      }
    }
    
    return pages;
  };
  
  const pageNumbers = getPageNumbers();
  
  return (
    <div className="w-full flex justify-start items-center gap-6">
      {/* Items per page dropdown */}
      <div className="relative">
        <select
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          className="h-6 px-1.5 pr-8 text-[#40444E] text-xs font-medium border border-black rounded-[3px] appearance-none bg-white cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-black"
        >
          {itemsPerPageOptions.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#40444E]">
          <svg width="10" height="6" viewBox="0 0 8 5" fill="none">
            <path d="M1 1L4 4L7 1" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
        </div>
      </div>
      
      {/* Pagination buttons */}
      <div className="flex justify-start items-center gap-1.5">
        {/* Previous button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`w-6 h-6 p-1 rounded-[3px] flex items-center justify-center
            ${currentPage === 1 
              ? 'bg-[rgba(170,180,200,0.25)] cursor-not-allowed opacity-50' 
              : 'bg-[rgba(170,180,200,0.25)] hover:bg-[rgba(170,180,200,0.4)] cursor-pointer'
            }`}
        >
          <ChevronLeft className="w-5 h-5 text-[#40444E]" strokeWidth={2} />
        </button>
        
        {/* Page numbers */}
        {pageNumbers.map((page, index) => (
          <React.Fragment key={index}>
            {page === '...' ? (
              <div className="w-6 h-6 px-1.5 bg-[rgba(170,180,200,0.25)] rounded-[3px] flex items-center justify-center">
                <div className="text-center text-[#40444E] text-xs font-medium leading-5">...</div>
              </div>
            ) : (
              <button
                onClick={() => onPageChange(page)}
                className={`w-6 h-6 px-1.5 rounded-[3px] flex items-center justify-center transition-colors
                  ${page === currentPage 
                    ? 'bg-[#40444E]' 
                    : 'bg-[rgba(170,180,200,0.25)] hover:bg-[rgba(170,180,200,0.4)]'
                  }`}
              >
                <div className={`text-center text-xs font-medium leading-5
                  ${page === currentPage ? 'text-white' : 'text-[#40444E]'}`}>
                  {page}
                </div>
              </button>
            )}
          </React.Fragment>
        ))}
        
        {/* Next button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`w-6 h-6 p-1 rounded-[3px] flex items-center justify-center
            ${currentPage === totalPages 
              ? 'bg-[rgba(170,180,200,0.25)] cursor-not-allowed opacity-50' 
              : 'bg-[rgba(170,180,200,0.25)] hover:bg-[rgba(170,180,200,0.4)] cursor-pointer'
            }`}
        >
          <ChevronRight className="w-5 h-5 text-[#40444E]" strokeWidth={2} />
        </button>
      </div>
      
      {/* Entry info */}
      <div className="text-center text-[#40444E] text-xs font-medium leading-5">
        Entri {startEntry} – {endEntry} dari {totalItems}
      </div>
    </div>
  );
}

export default Pagination;