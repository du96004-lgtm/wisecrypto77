import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Card, Button, Input, Badge } from '../components/UI';
import { ArrowLeft, Upload, Copy, Check, History, Landmark, QrCode, Coins } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';

export const Deposit = () => {
  const navigate = useNavigate();
  const { submitDeposit, deposits } = useData();
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<'USDT' | 'UPI' | 'BANK'>('USDT');

  const DEPOSIT_DETAILS = {
    USDT: {
      title: "USDT (TRC20)",
      address: "TMxZ2x1z2z3z4z5z6z7z8z9z0z1z2z3z4z",
      network: "Tron (TRC20)",
      warning: "Send only USDT (TRC20) to this address. Sending any other asset may result in permanent loss."
    },
    UPI: {
      title: "UPI Transfer",
      address: "wisecrypto@upi",
      warning: "Please use the exact UPI ID. Transfers to other IDs will not be credited."
    },
    BANK: {
      bankName: "HDFC Bank",
      accountNo: "50100123456789",
      ifsc: "HDFC0001234",
      holder: "WiseCrypto Solutions",
      warning: "IMPS/NEFT/RTGS only. Cash deposits are not accepted."
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!amount || !file) return;
    setLoading(true);
    
    // Determine method string based on selection
    let methodString = method === 'USDT' ? 'USDT (TRC20)' : method === 'UPI' ? 'UPI' : 'Bank Transfer';

    // Convert File to Base64 to enable viewing in Admin Panel without external storage
    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = async () => {
        const base64String = reader.result as string;
        
        try {
            await submitDeposit(parseFloat(amount), methodString, base64String);
            setAmount('');
            setFile(null);
            alert("Deposit submitted for verification!");
        } catch (error) {
            console.error(error);
            alert("Failed to submit deposit.");
        } finally {
            setLoading(false);
        }
    };

    reader.onerror = () => {
        setLoading(false);
        alert("Error reading file.");
    };
  };

  return (
    <div className="pb-24 p-5 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <ArrowLeft className="cursor-pointer" onClick={() => navigate(-1)} />
        <h1 className="text-xl font-bold">Deposit Funds</h1>
      </div>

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

      {/* Dynamic Deposit Details */}
      <Card className="bg-gradient-to-br from-dark-800 to-black border border-white/10 transition-all">
        {method === 'USDT' && (
          <div className="animate-in fade-in zoom-in duration-300">
             <h3 className="text-sm text-gray-400 mb-2">Deposit Address (TRC20)</h3>
             <div className="bg-black/50 p-4 rounded-xl flex justify-between items-center break-all mb-2 border border-white/5">
                <div>
                   <span className="text-primary font-mono text-sm block mb-1">{DEPOSIT_DETAILS.USDT.address}</span>
                   <span className="text-[10px] text-gray-500">Network: {DEPOSIT_DETAILS.USDT.network}</span>
                </div>
                <button onClick={() => handleCopy(DEPOSIT_DETAILS.USDT.address)} className="ml-2 text-gray-400 hover:text-white p-2 glass rounded-lg">
                  {copied ? <Check size={18} className="text-primary" /> : <Copy size={18} />}
                </button>
             </div>
             <div className="mt-4 p-3 bg-yellow-500/10 rounded-lg text-xs text-yellow-500 flex items-start gap-2">
                <span>⚠️</span> {DEPOSIT_DETAILS.USDT.warning}
             </div>
          </div>
        )}

        {method === 'UPI' && (
          <div className="animate-in fade-in zoom-in duration-300">
             <h3 className="text-sm text-gray-400 mb-2">UPI ID / VPA</h3>
             <div className="bg-black/50 p-4 rounded-xl flex justify-between items-center border border-white/5">
                <span className="text-white font-mono text-lg">{DEPOSIT_DETAILS.UPI.address}</span>
                <button onClick={() => handleCopy(DEPOSIT_DETAILS.UPI.address)} className="ml-2 text-gray-400 hover:text-white p-2 glass rounded-lg">
                  {copied ? <Check size={18} className="text-primary" /> : <Copy size={18} />}
                </button>
             </div>
             <div className="mt-4 p-3 bg-yellow-500/10 rounded-lg text-xs text-yellow-500 flex items-start gap-2">
                <span>⚠️</span> {DEPOSIT_DETAILS.UPI.warning}
             </div>
          </div>
        )}

        {method === 'BANK' && (
          <div className="space-y-3 animate-in fade-in zoom-in duration-300">
             <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs">Bank Name</span>
                <span className="font-semibold text-sm">{DEPOSIT_DETAILS.BANK.bankName}</span>
             </div>
             <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs">Account No</span>
                <div className="flex items-center gap-2">
                   <span className="font-mono text-sm">{DEPOSIT_DETAILS.BANK.accountNo}</span>
                   <Copy size={12} className="cursor-pointer text-primary" onClick={() => handleCopy(DEPOSIT_DETAILS.BANK.accountNo)} />
                </div>
             </div>
             <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs">IFSC Code</span>
                <div className="flex items-center gap-2">
                   <span className="font-mono text-sm">{DEPOSIT_DETAILS.BANK.ifsc}</span>
                   <Copy size={12} className="cursor-pointer text-primary" onClick={() => handleCopy(DEPOSIT_DETAILS.BANK.ifsc)} />
                </div>
             </div>
             <div className="flex justify-between items-center">
                <span className="text-gray-400 text-xs">Account Name</span>
                <span className="font-semibold text-sm">{DEPOSIT_DETAILS.BANK.holder}</span>
             </div>
             
             <div className="mt-4 p-3 bg-yellow-500/10 rounded-lg text-xs text-yellow-500 flex items-start gap-2">
                <span>⚠️</span> {DEPOSIT_DETAILS.BANK.warning}
             </div>
          </div>
        )}
      </Card>

      {/* Deposit Form */}
      <Card>
        <h3 className="font-semibold mb-4">Submit Payment Proof</h3>
        <div className="space-y-4">
          <Input 
            label="Amount Transferred (USD)" 
            type="number" 
            placeholder="e.g. 1000" 
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <div className="border border-dashed border-gray-600 rounded-xl p-6 text-center hover:bg-white/5 transition-colors">
             <input type="file" id="screenshot" className="hidden" accept="image/*" onChange={handleFileChange} />
             <label htmlFor="screenshot" className="cursor-pointer flex flex-col items-center gap-2 w-full">
                <div className="w-12 h-12 bg-dark-700 rounded-full flex items-center justify-center">
                   {file ? <Check className="text-primary" /> : <Upload className="text-gray-400" />}
                </div>
                <span className="text-sm text-gray-300">{file ? file.name : "Upload Payment Screenshot"}</span>
                <span className="text-[10px] text-gray-500">Supports: JPG, PNG</span>
             </label>
          </div>

          <Button fullWidth onClick={handleSubmit} disabled={!amount || !file || loading}>
             {loading ? 'Submitting...' : 'Confirm Deposit'}
          </Button>
        </div>
      </Card>

      {/* Deposit History */}
      <div>
        <div className="flex items-center gap-2 mb-3">
           <History size={18} className="text-gray-400" />
           <h3 className="font-semibold">Deposit History</h3>
        </div>
        
        {deposits.length === 0 ? (
          <div className="text-center text-gray-500 py-8 bg-dark-800/50 rounded-xl border border-dashed border-gray-700">
             No deposit history found.
          </div>
        ) : (
          <div className="space-y-2">
            {deposits.slice().reverse().map((deposit) => (
               <div key={deposit.id} className="glass p-3 rounded-xl flex justify-between items-center">
                  <div>
                     <div className="font-bold text-white">${deposit.amount.toFixed(2)}</div>
                     <div className="text-xs text-gray-400">{deposit.method}</div>
                     <div className="text-[10px] text-gray-500">{new Date(deposit.timestamp).toLocaleString()}</div>
                     {deposit.screenshot && (
                        <div className="text-[10px] text-primary mt-1 flex items-center gap-1">
                           <Check size={10} /> Screenshot Uploaded
                        </div>
                     )}
                  </div>
                  <div>
                    <Badge type={deposit.status === 'approved' ? 'success' : deposit.status === 'rejected' ? 'danger' : 'neutral'}>
                       {deposit.status.toUpperCase()}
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