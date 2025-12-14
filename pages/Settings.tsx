import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button, Card } from '../components/UI';
import { Shield, Bell, LogOut, Copy, Check, Upload, CreditCard, Headset, MapPin } from 'lucide-react';
import { ref, update } from 'firebase/database';
import { db } from '../services/firebase';
import { useNavigate } from 'react-router-dom';

export const Settings = () => {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  
  // KYC State
  const [kycStep, setKycStep] = useState(0); // 0: None, 1: Form
  const [fileStatus, setFileStatus] = useState<any>({});
  const [kycDocs, setKycDocs] = useState<Record<string, string>>({}); // Store base64 strings

  const copyReferral = () => {
    navigator.clipboard.writeText(`https://wisecrypto.app/invite/${profile?.tradingId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = () => {
        const base64 = reader.result as string;
        setKycDocs(prev => ({ ...prev, [field]: base64 }));
        setFileStatus((prev: any) => ({ ...prev, [field]: 'uploaded' }));
      };
      
      reader.readAsDataURL(file);
    }
  };

  const verifyLocation = () => {
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const locString = `${position.coords.latitude},${position.coords.longitude}`;
                setFileStatus((prev: any) => ({ ...prev, 'Location': 'verified' }));
                // Optionally store location string in kycDocs if needed, but keeping it simple for now
            },
            (error) => {
                alert("Location access is required for KYC.");
            }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
  };

  const submitKYC = async () => {
    if (profile) {
      await update(ref(db, `users/${profile.uid}`), { 
          kycStatus: 'pending',
          documents: kycDocs 
      });
      alert("KYC Submitted for verification!");
      setKycStep(0);
    }
  };

  if (!profile) return null;

  return (
    <div className="p-5 space-y-6">
      <h2 className="text-2xl font-bold">Settings</h2>

      {/* Profile Card */}
      <Card className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-dark-700 overflow-hidden">
          <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg">{profile.name}</h3>
          <p className="text-gray-400 text-sm">{profile.email}</p>
          <div className="text-xs text-primary mt-1">ID: {profile.tradingId}</div>
        </div>
      </Card>

      {/* Live Account Funding */}
      <Card>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
            <CreditCard size={18} /> Deposit Funds (Live)
        </h3>
        <p className="text-xs text-gray-400 mb-3">Deposit crypto or fiat to your trading account securely.</p>
        <Button fullWidth onClick={() => navigate('/deposit')}>
            Go to Deposit Page
        </Button>
      </Card>

      {/* KYC Section */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Shield size={18} className="text-primary" /> Identity Verification
          </h3>
          <span className={`text-xs px-2 py-1 rounded capitalize ${
            profile.kycStatus === 'approved' ? 'bg-green-500/20 text-green-500' :
            profile.kycStatus === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
            'bg-red-500/20 text-red-500'
          }`}>
            {profile.kycStatus}
          </span>
        </div>
        
        {profile.kycStatus === 'none' && kycStep === 0 && (
          <Button fullWidth onClick={() => setKycStep(1)}>Complete KYC</Button>
        )}

        {kycStep === 1 && (
          <div className="space-y-4">
            {['Pan Card', 'Aadhar Front', 'Aadhar Back', 'Selfie'].map(field => (
              <div key={field} className="flex justify-between items-center border border-dashed border-gray-600 p-3 rounded-lg">
                <span className="text-sm text-gray-300">{field}</span>
                {fileStatus[field] ? (
                  <Check size={18} className="text-primary" />
                ) : (
                  <label className="cursor-pointer">
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, field)} />
                    <Upload size={18} className="text-gray-400" />
                  </label>
                )}
              </div>
            ))}
            
            {/* Location Verification */}
            <div className="flex justify-between items-center border border-dashed border-gray-600 p-3 rounded-lg">
                <span className="text-sm text-gray-300">Geo-Location</span>
                {fileStatus['Location'] ? (
                    <Check size={18} className="text-primary" />
                ) : (
                    <Button variant="outline" onClick={verifyLocation} className="py-1 px-3 text-xs h-auto border-white/20">
                        <MapPin size={14} className="mr-1" /> Detect
                    </Button>
                )}
            </div>

            <Button fullWidth onClick={submitKYC} disabled={Object.keys(fileStatus).length < 5}>
              Submit Documents
            </Button>
          </div>
        )}
      </Card>

      {/* Referral */}
      <Card>
        <h3 className="font-semibold mb-2 flex items-center gap-2">Refer & Earn</h3>
        <p className="text-xs text-gray-400 mb-3">Invite friends and earn 10% of their trading fees.</p>
        <div className="bg-black/30 p-3 rounded-lg flex justify-between items-center">
          <span className="text-sm text-gray-300 truncate mr-2">wisecrypto.app/invite/{profile.tradingId}</span>
          <button onClick={copyReferral}>
            {copied ? <Check size={16} className="text-primary" /> : <Copy size={16} />}
          </button>
        </div>
      </Card>

      {/* Notifications */}
      <div className="space-y-2">
        <div className="flex justify-between items-center p-3 glass rounded-xl">
          <span className="flex items-center gap-3">
            <Bell size={18} /> Push Notifications
          </span>
          <div className="w-10 h-5 bg-primary rounded-full relative cursor-pointer">
            <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Help & Support */}
      <Card>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Headset size={18} /> Help & Support
        </h3>
        <div className="space-y-3">
            <a href="mailto:support@wisecrypto.app" className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                <span className="text-sm">Email Support</span>
                <span className="text-xs text-primary">support@wisecrypto.app</span>
            </a>
            <a href="https://t.me/wisecrypto_support" target="_blank" rel="noreferrer" className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                <span className="text-sm">Telegram Support</span>
                <span className="text-xs text-blue-400">@wisecrypto_support</span>
            </a>
        </div>
      </Card>

      <Button variant="danger" fullWidth onClick={logout} className="mt-4">
        <LogOut size={18} /> Log Out
      </Button>
    </div>
  );
};