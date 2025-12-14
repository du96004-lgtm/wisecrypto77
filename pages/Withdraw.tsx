import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Card, Button, Input, Badge } from '../components/UI';
import { ArrowLeft, History, Wallet, Coins, QrCode, Landmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';

export const Withdraw = () => {
  const navigate = useNavigate();
  const { submitWithdrawal, withdrawals, balance, accountType } = useData();
  
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'USDT' | 'UPI' | 'BANK'>('USDT');
  const [loading, setLoading] = useState(false);

  // Form States
  const [walletAddress, setWalletAddress] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankDetails, setBankDetails] = useState({
    accountNo: '',
    ifsc: '',
    holder: ''
  });

  const handleSubmit = async () => {
    if (!amount) return;
    
    let detailsString = '';
    let methodString = '';

    // Validate and Format Data
    if (method === 'USDT') {
      if (!walletAddress) return;
      detailsString = walletAddress;
      methodString = 'USDT (TRC20)';
    } else if (method === 'UPI') {
      if (!upiId) return;
      detailsString = upiId;
      methodString = 'UPI';
    } else if (method === 'BANK') {
      if (!bankDetails.accountNo || !bankDetails.ifsc || !bankDetails.holder) return;
      detailsString = `Acc: ${bankDetails.accountNo} | IFSC: ${bankDetails.ifsc} | Name: ${bankDetails.holder}`;
      methodString = 'Bank Transfer';
    }

    setLoading(true);
    const success = await submitWithdrawal(parseFloat(amount), methodString, detailsString);
    if (success) {
        setAmount('');
        setWalletAddress('');
        setUpiId('');
        setBankDetails({ accountNo: '', ifsc: '', holder: '' });
        alert("Withdrawal request submitted successfully!");
    }
    setLoading(false);
  };

  const isDisabled = () => {
    if (!amount || loading || accountType === 'demo') return true;
    if (method === 'USDT' && !walletAddress) return true;
    if (method === 'UPI' && !upiId) return true;
    if (method === 'BANK' && (!bankDetails.accountNo || !bankDetails.ifsc || !bankDetails.holder)) return true;
    return false;
  };

  return (
    <div className="pb-24 p-5 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <ArrowLeft className="cursor-pointer" onClick={() => navigate(-1)} />
        <h1 className="text-xl font-bold">Withdraw Funds</h1>
      </div>

      {/* Available Balance */}
      <Card className="bg-gradient-to-r from-blue-900/40 to-dark-800 border-l-4 border-blue-500">
         <div className="flex items-center gap-2 text-gray-400 mb-1">
             <Wallet size={16} /> Available to Withdraw (Live)
         </div>
         <div className="text-2xl font-bold">
            ${accountType === 'live' ? balance.toFixed(2) : 'Switch to Live'}
         </div>
         {accountType === 'demo' && (
             <div className="text-xs text-yellow-500 mt-1">Switch to Live account to withdraw real funds.</div>
         )}
      </Card>

      {/* Method Selection Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-dark-800 p-1 rounded-xl">
        <button 
          onClick={() => setMethod('USDT')}
          className={clsx(
            "py-2 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1",
            method === 'USDT' ? "bg-primary text-black" : "text-gray-400 hover:bg-white/5"
          )}
        >
          <Coins size={16} /> USDT
        </button>
        <button 
          onClick={() => setMethod('UPI')}
          className={clsx(
            "py-2 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1",
            method === 'UPI' ? "bg-primary text-black" : "text-gray-400 hover:bg-white/5"
          )}
        >
          <QrCode size={16} /> UPI
        </button>
        <button 
          onClick={() => setMethod('BANK')}
          className={clsx(
            "py-2 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1",
            method === 'BANK' ? "bg-primary text-black" : "text-gray-400 hover:bg-white/5"
          )}
        >
          <Landmark size={16} /> Bank
        </button>
      </div>

      {/* Withdraw Form */}
      <Card>
        <h3 className="font-semibold mb-4">Withdrawal Details</h3>
        <div className="space-y-4">
          <Input 
            label="Amount (USD)" 
            type="number" 
            placeholder="Min $10" 
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          {/* Dynamic Inputs based on Method */}
          {method === 'USDT' && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <Input 
                label="USDT (TRC20) Address" 
                placeholder="Enter TRC20 Wallet Address"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
              />
              <p className="text-[10px] text-yellow-500 mt-2">Ensure the address is on the TRC20 network.</p>
            </div>
          )}

          {method === 'UPI' && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <Input 
                label="UPI ID" 
                placeholder="e.g. user@okhdfcbank"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
            </div>
          )}

          {method === 'BANK' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
               <Input 
                label="Account Number" 
                type="number"
                placeholder="Enter Bank Account Number"
                value={bankDetails.accountNo}
                onChange={(e) => setBankDetails({...bankDetails, accountNo: e.target.value})}
              />
              <Input 
                label="IFSC Code" 
                placeholder="e.g. HDFC0001234"
                value={bankDetails.ifsc}
                onChange={(e) => setBankDetails({...bankDetails, ifsc: e.target.value})}
              />
              <Input 
                label="Account Holder Name" 
                placeholder="Name as per Bank Records"
                value={bankDetails.holder}
                onChange={(e) => setBankDetails({...bankDetails, holder: e.target.value})}
              />
            </div>
          )}

          <Button fullWidth onClick={handleSubmit} disabled={isDisabled()}>
             {loading ? 'Processing...' : 'Submit Withdrawal'}
          </Button>
        </div>
      </Card>

      {/* Withdrawal History */}
      <div>
        <div className="flex items-center gap-2 mb-3">
           <History size={18} className="text-gray-400" />
           <h3 className="font-semibold">Withdrawal History</h3>
        </div>
        
        {withdrawals.length === 0 ? (
          <div className="text-center text-gray-500 py-8 bg-dark-800/50 rounded-xl border border-dashed border-gray-700">
             No withdrawal history found.
          </div>
        ) : (
          <div className="space-y-2">
            {withdrawals.slice().reverse().map((w) => (
               <div key={w.id} className="glass p-3 rounded-xl flex justify-between items-center">
                  <div>
                     <div className="font-bold text-white">${w.amount.toFixed(2)}</div>
                     <div className="text-xs text-primary font-bold">{w.method}</div>
                     <div className="text-[10px] text-gray-500">{new Date(w.timestamp).toLocaleString()}</div>
                     <div className="text-[10px] text-gray-400 mt-1 truncate w-40">{w.details}</div>
                  </div>
                  <div>
                    <Badge type={w.status === 'approved' ? 'success' : w.status === 'rejected' ? 'danger' : 'neutral'}>
                       {w.status.toUpperCase()}
                    </Badge>
                  </div>
               </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};