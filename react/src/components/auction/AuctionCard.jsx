import React, { useEffect, useState } from 'react';
import { Store, ImageIcon } from 'lucide-react';

function AuctionCard({ 
  auction,
  onClick 
}) {
  const [timeRemaining, setTimeRemaining] = useState({ hours: '00', minutes: '00', seconds: '00' });

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const targetTime = auction.status === 'scheduled'
        ? new Date(auction.startDateTime).getTime()
        : new Date(auction.endDateTime).getTime();
      const distance = targetTime - now;

      if (distance < 0) {
        setTimeRemaining({ hours: '00', minutes: '00', seconds: '00' });
        return;
      }

      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeRemaining({
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0')
      });
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [auction]);

  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col gap-2 p-4"
    >
      {/* Image Placeholder */}
      <div className="w-full h-[180px] bg-[#E4EBF5] rounded-[4px] flex items-center justify-center">
        {auction.imageUrl ? (
          <img src={auction.imageUrl} alt={auction.title} className="w-full h-full object-cover rounded-[4px]" />
        ) : (
          <ImageIcon className="w-12 h-12 text-[#C9CED5]" strokeWidth={1.5} />
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-col gap-2">
        {/* Title */}
        <div className="flex flex-col gap-1">
          <div className="text-black text-base font-semibold font-sans truncate">
            {auction.title}
          </div>
          
          {/* Store Name with Icon */}
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#42B549]" strokeWidth={2} />
            <div className="flex-1 text-[#6F7071] text-sm font-semibold font-sans truncate">
              {auction.storeName}
            </div>
          </div>
        </div>

        {/* Bid Info */}
        <div className="flex flex-col">
          <div>
            <div className="text-[#6F7071] text-[13px] font-semibold font-sans">
              {auction.bidderCount === 0 ? 'Starting bid' : 'Current winning bid'}
            </div>
            <div className="text-black text-lg font-bold font-sans">
              Rp {auction.currentBid.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="text-black text-[11px] font-semibold font-sans">
            {auction.bidderCount} people have bid on it!
          </div>
        </div>

        {/* Countdown */}
        <div className="flex justify-end gap-3 flex-right items-center ">
          <div className="text-[#6F7071] text-[13px] font-bold font-sans">
            {auction.status === 'scheduled' ? 'Starts on' : 'Ends on'}
          </div>
          <div className="flex items-center gap-0.5">
            {/* Hours */}
            <div className="px-[3px] py-[1px] bg-[#00AA5B] rounded-[2px]">
              <div className="text-[#E4EBF5] text-[13px] font-bold font-sans">
                {timeRemaining.hours}
              </div>
            </div>
            <div className="text-black text-xl font-semibold font-sans">:</div>
            
            {/* Minutes */}
            <div className="px-[3px] py-[1px] bg-[#00AA5B] rounded-[2px]">
              <div className="text-[#E4EBF5] text-[13px] font-bold font-sans">
                {timeRemaining.minutes}
              </div>
            </div>
            <div className="text-black text-xl font-semibold font-sans">:</div>
            
            {/* Seconds */}
            <div className="px-[3px] py-[1px] bg-[#00AA5B] rounded-[2px]">
              <div className="text-[#E4EBF5] text-[13px] font-bold font-sans">
                {timeRemaining.seconds}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuctionCard;