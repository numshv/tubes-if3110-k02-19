import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';

export default function TopUpModal({ show, onClose, onSuccess }) {
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();
  
  const presetAmounts = [10000, 50000, 100000, 200000, 500000];

  useEffect(() => {
    if (show) setAmount('');
  }, [show]);

  const handlePresetClick = (val) => {
    setAmount(val.toString());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || parseInt(amount) <= 0) return;

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('amount', amount);

      const response = await fetch('/balance/topup', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        showToast('Top up berhasil!', 'success');
        if (onSuccess) onSuccess(); 
        onClose();
      } else {
        showToast('Gagal melakukan top up', 'error');
      }
    } catch (error) {
      console.error(error);
      showToast('Terjadi kesalahan koneksi', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!show) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-[1050] transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-2xl z-[1051] w-[90%] max-w-[450px] p-8">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>

        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6 font-sans">
          Balance Top-Up
        </h2>
        
        <div className="w-full h-px bg-nimons-green mb-6"></div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-gray-400 text-sm font-medium mb-2 font-sans">
              Top-Up Amount
            </label>
            <div className="flex items-center gap-2">
              <span className="text-gray-800 text-2xl font-bold">Rp</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full text-2xl font-bold text-gray-800 border-none focus:ring-0 focus:outline-none focus:border-transparent placeholder-gray-300 p-0"
                min="1000"
              />
              {amount && (
                <button 
                  type="button" 
                  onClick={() => setAmount('')}
                  className="w-5 h-5 rounded-full border border-gray-300 text-gray-300 flex items-center justify-center text-xs hover:border-gray-500 hover:text-gray-500"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-8">
            {presetAmounts.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`
                  px-4 py-1.5 rounded-full text-sm font-bold border transition-all duration-200
                  ${parseInt(amount) === preset 
                    ? 'bg-nimons-green border-nimons-green text-white shadow-md' 
                    : 'bg-white border-gray-300 text-gray-400 hover:bg-gray-50'}
                `}
              >
                Rp {preset.toLocaleString('id-ID')}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!amount || parseInt(amount) <= 0 || isLoading}
            className="w-full py-3 bg-nimons-green text-white rounded-lg font-bold text-lg hover:bg-green-700 transition-colors disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed flex justify-center items-center"
          >
            {isLoading ? (
              <span className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : null}
            {isLoading ? 'Processing...' : 'Top Up'}
          </button>
        </form>
      </div>
    </>
  );
}