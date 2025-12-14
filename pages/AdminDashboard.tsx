import React, { useEffect, useState } from 'react';
import { ref, onValue, update, runTransaction } from 'firebase/database';
import { db } from '../services/firebase';
import { Button, Card, Badge, Loader, Modal } from '../components/UI';
import { useAuth } from '../contexts/AuthContext';
import { Users, FileCheck, ArrowDownCircle, ArrowUpCircle, LogOut, Search, Check, X, Eye, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { UserProfile, Deposit, Withdrawal } from '../types';

type Tab = 'overview' | 'users' | 'kyc' | 'deposits' | 'withdrawals';

export const AdminDashboard = () => {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  
  // Data State
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [deposits, setDeposits] = useState<(Deposit & { uid: string, userName: string })[]>([]);
  const [withdrawals, setWithdrawals] = useState<(Withdrawal & { uid: string, userName: string })[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Action Confirmation State
  const [actionToConfirm, setActionToConfirm] = useState<{
    type: 'kyc' | 'deposit' | 'withdrawal';
    id: string; 
    payload?: any; 
    status: 'approved' | 'rejected';
  } | null>(null);

  useEffect(() => {
    const fetchData = () => {
      // 1. Fetch Users
      onValue(ref(db, 'users'), (snapshot) => {
        const data = snapshot.val();
        if (data) setUsers(Object.values(data));
      });

      // 2. Fetch Deposits
      onValue(ref(db, 'deposits'), async (snapshot) => {
        const data = snapshot.val();
        const flatList: any[] = [];
        if (data) {
          Object.keys(data).forEach(uid => {
             const userDeposits = data[uid];
             if (userDeposits) {
                 Object.values(userDeposits).forEach((item: any) => {
                    flatList.push({ ...item, uid });
                 });
             }
          });
        }
        setDeposits(flatList.sort((a,b) => b.timestamp - a.timestamp));
      });

      // 3. Fetch Withdrawals
      onValue(ref(db, 'withdrawals'), (snapshot) => {
        const data = snapshot.val();
        const flatList: any[] = [];
        if (data) {
          Object.keys(data).forEach(uid => {
             const userWithdrawals = data[uid];
             if (userWithdrawals) {
                 Object.values(userWithdrawals).forEach((item: any) => {
                    flatList.push({ ...item, uid });
                 });
             }
          });
        }
        setWithdrawals(flatList.sort((a,b) => b.timestamp - a.timestamp));
      });
      
      setLoading(false);
    };

    fetchData();
  }, []);

  const getUserName = (uid: string) => users.find(u => u.uid === uid)?.name || 'Unknown';

  // --- REQUEST ACTIONS (Opens Modal) ---

  const requestKYC = (uid: string, status: 'approved' | 'rejected') => {
      setActionToConfirm({ type: 'kyc', id: uid, status });
  };

  const requestDeposit = (item: any, status: 'approved' | 'rejected') => {
      setActionToConfirm({ type: 'deposit', id: item.id, payload: item, status });
  };

  const requestWithdrawal = (item: any, status: 'approved' | 'rejected') => {
      setActionToConfirm({ type: 'withdrawal', id: item.id, payload: item, status });
  };

  // --- EXECUTE ACTIONS (Runs on Modal Confirm) ---

  const executeConfirmedAction = async () => {
      if (!actionToConfirm) return;
      const { type, id, payload, status } = actionToConfirm;
      
      try {
          if (type === 'kyc') {
              await update(ref(db, `users/${id}`), { kycStatus: status });
          } 
          else if (type === 'deposit') {
              const item = payload;
              const updates: any = {};
              updates[`deposits/${item.uid}/${item.id}/status`] = status;
              
              if (status === 'approved') {
                  const balanceRef = ref(db, `portfolio/${item.uid}/balance/live`);
                  await runTransaction(balanceRef, (current) => (current || 0) + item.amount);
                  
                  const notifId = Date.now().toString();
                  updates[`notifications/${item.uid}/${notifId}`] = {
                      id: notifId, type: 'system', title: 'Deposit Approved', 
                      message: `Your deposit of $${item.amount} has been approved.`, read: false, timestamp: Date.now()
                  };
              } else {
                  const notifId = Date.now().toString();
                  updates[`notifications/${item.uid}/${notifId}`] = {
                      id: notifId, type: 'system', title: 'Deposit Rejected', 
                      message: `Your deposit of $${item.amount} was rejected.`, read: false, timestamp: Date.now()
                  };
              }
              await update(ref(db), updates);
          }
          else if (type === 'withdrawal') {
              const item = payload;
              const updates: any = {};
              updates[`withdrawals/${item.uid}/${item.id}/status`] = status;

              if (status === 'rejected') {
                  // Refund
                  const balanceRef = ref(db, `portfolio/${item.uid}/balance/live`);
                  await runTransaction(balanceRef, (current) => (current || 0) + item.amount);
                  
                  const notifId = Date.now().toString();
                  updates[`notifications/${item.uid}/${notifId}`] = {
                      id: notifId, type: 'system', title: 'Withdrawal Rejected', 
                      message: `Withdrawal of $${item.amount} rejected. Funds refunded.`, read: false, timestamp: Date.now()
                  };
              } else {
                  const notifId = Date.now().toString();
                  updates[`notifications/${item.uid}/${notifId}`] = {
                      id: notifId, type: 'system', title: 'Withdrawal Approved', 
                      message: `Withdrawal of $${item.amount} processed successfully.`, read: false, timestamp: Date.now()
                  };
              }
              await update(ref(db), updates);
          }
          
          setActionToConfirm(null); // Close modal on success
      } catch (error: any) {
          console.error("Action Error:", error);
          alert("Action failed: " + error.message);
      }
  };

  if (loading) return <div className="min-h-screen bg-dark-900 flex items-center justify-center"><Loader /></div>;

  const TabButton = ({ id, label, icon: Icon }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      type="button"
      className={clsx(
        "flex items-center gap-2 px-4 py-3 rounded-xl transition-all font-medium text-sm whitespace-nowrap",
        activeTab === id ? "bg-primary text-black shadow-lg" : "bg-dark-800 text-gray-400 hover:text-white"
      )}
    >
      <Icon size={18} /> {label}
    </button>
  );

  const pendingKYC = users.filter(u => u.kycStatus === 'pending');
  const pendingDeposits = deposits.filter(d => d.status === 'pending');
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');

  return (
    <div className="min-h-screen bg-dark-900 p-4 sm:p-6 text-white pb-20">
      <div className="flex justify-between items-center mb-8">
         <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
                <span className="bg-primary/20 text-primary p-2 rounded-lg"><Users size={24} /></span>
                Admin Panel
            </h1>
            <p className="text-gray-400 text-sm mt-1">Manage users, funds, and verifications.</p>
         </div>
         <Button variant="danger" className="py-2 px-4 text-sm" onClick={logout}>
            <LogOut size={16} /> Logout
         </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar mb-4">
        <TabButton id="overview" label="Overview" icon={Users} />
        <TabButton id="users" label="Users" icon={Search} />
        <TabButton id="kyc" label={`KYC (${pendingKYC.length})`} icon={FileCheck} />
        <TabButton id="deposits" label={`Deposits (${pendingDeposits.length})`} icon={ArrowDownCircle} />
        <TabButton id="withdrawals" label={`Withdrawals (${pendingWithdrawals.length})`} icon={ArrowUpCircle} />
      </div>

      {/* Content */}
      <div className="space-y-4">
         
         {/* OVERVIEW */}
         {activeTab === 'overview' && (
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                    <div className="text-gray-400 text-xs">Total Users</div>
                    <div className="text-2xl font-bold">{users.length}</div>
                </Card>
                <Card>
                    <div className="text-gray-400 text-xs">Pending KYC</div>
                    <div className="text-2xl font-bold text-yellow-500">{pendingKYC.length}</div>
                </Card>
                <Card>
                    <div className="text-gray-400 text-xs">Pending Deposits</div>
                    <div className="text-2xl font-bold text-primary">{pendingDeposits.length}</div>
                </Card>
                <Card>
                    <div className="text-gray-400 text-xs">Pending Withdrawals</div>
                    <div className="text-2xl font-bold text-danger">{pendingWithdrawals.length}</div>
                </Card>
             </div>
         )}

         {/* USERS */}
         {activeTab === 'users' && (
             <div className="space-y-3">
                 {users.map(u => (
                     <Card key={u.uid} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex items-center gap-3">
                            <img src={u.avatar} alt="avatar" className="w-10 h-10 rounded-full bg-dark-700" />
                            <div>
                                <div className="font-bold">{u.name}</div>
                                <div className="text-xs text-gray-400">{u.email}</div>
                                <div className="text-[10px] text-primary">ID: {u.tradingId}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                             <Badge type={u.kycStatus === 'approved' ? 'success' : u.kycStatus === 'pending' ? 'neutral' : 'danger'}>
                                 KYC: {u.kycStatus}
                             </Badge>
                             <div className="text-xs text-gray-500">Joined: {new Date(u.createdAt).toLocaleDateString()}</div>
                        </div>
                     </Card>
                 ))}
             </div>
         )}

         {/* KYC */}
         {activeTab === 'kyc' && (
             <div className="space-y-3">
                 {pendingKYC.length === 0 && <div className="text-center text-gray-500 py-10">No pending KYC requests.</div>}
                 {pendingKYC.map(u => (
                     <Card key={u.uid}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <img src={u.avatar} className="w-10 h-10 rounded-full" />
                                <div>
                                    <div className="font-bold">{u.name}</div>
                                    <div className="text-xs text-gray-400">{u.email}</div>
                                </div>
                            </div>
                            <Badge type="neutral">Pending Verification</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mb-4">
                            {['Pan Card', 'Aadhar Front', 'Aadhar Back', 'Selfie'].map(doc => {
                                const docUrl = u.documents ? u.documents[doc] : null;
                                return (
                                <div key={doc} className="bg-dark-800 p-2 rounded flex items-center justify-between">
                                    <span className="text-xs text-gray-300">{doc}</span>
                                    {docUrl ? (
                                        <button className="text-primary text-xs flex items-center gap-1" onClick={() => setSelectedImage(docUrl)}>
                                            <Eye size={12} /> View
                                        </button>
                                    ) : (
                                        <span className="text-[10px] text-gray-500">Not Uploaded</span>
                                    )}
                                </div>
                            )})}
                        </div>
                        <div className="flex gap-2 relative z-10">
                            <Button type="button" fullWidth onClick={() => requestKYC(u.uid, 'approved')}>Approve</Button>
                            <Button type="button" fullWidth variant="danger" onClick={() => requestKYC(u.uid, 'rejected')}>Reject</Button>
                        </div>
                     </Card>
                 ))}
             </div>
         )}

         {/* DEPOSITS */}
         {activeTab === 'deposits' && (
             <div className="space-y-3">
                {deposits.map(d => (
                    <Card key={d.id} className={clsx("border-l-4", d.status === 'pending' ? 'border-yellow-500' : d.status === 'approved' ? 'border-primary' : 'border-danger')}>
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <div className="text-xl font-bold">${d.amount.toFixed(2)}</div>
                                <div className="text-xs text-gray-400">{d.method}</div>
                            </div>
                            <div className="text-right">
                                <div className="font-bold text-sm">{getUserName(d.uid)}</div>
                                <div className="text-[10px] text-gray-500">{new Date(d.timestamp).toLocaleString()}</div>
                            </div>
                        </div>
                        
                        {d.screenshot && (
                            <div className="flex items-center gap-2 mb-3 bg-dark-800 p-2 rounded">
                                <FileCheck size={16} className="text-primary" />
                                <span className="text-xs text-gray-300 truncate flex-1">
                                    {d.screenshot.startsWith('data:') ? 'Payment Proof Attached' : 'Image Link'}
                                </span>
                                <button 
                                    className="text-xs text-primary underline" 
                                    onClick={() => setSelectedImage(d.screenshot || null)}
                                >
                                    View
                                </button>
                            </div>
                        )}

                        {d.status === 'pending' && (
                            <div className="flex gap-2 mt-2 relative z-10">
                                <Button type="button" className="flex-1 py-2 text-sm h-10" onClick={() => requestDeposit(d, 'approved')}>
                                    <Check size={16} /> Approve
                                </Button>
                                <Button type="button" variant="danger" className="flex-1 py-2 text-sm h-10" onClick={() => requestDeposit(d, 'rejected')}>
                                    <X size={16} /> Reject
                                </Button>
                            </div>
                        )}
                        {d.status !== 'pending' && (
                            <div className={clsx("text-center text-xs font-bold uppercase py-1 rounded", d.status === 'approved' ? "text-primary bg-primary/10" : "text-danger bg-danger/10")}>
                                {d.status}
                            </div>
                        )}
                    </Card>
                ))}
             </div>
         )}

         {/* WITHDRAWALS */}
         {activeTab === 'withdrawals' && (
             <div className="space-y-3">
                 {withdrawals.map(w => (
                     <Card key={w.id} className={clsx("border-l-4", w.status === 'pending' ? 'border-yellow-500' : w.status === 'approved' ? 'border-primary' : 'border-danger')}>
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <div className="text-xl font-bold">${w.amount.toFixed(2)}</div>
                                <div className="text-xs text-primary font-bold">{w.method}</div>
                            </div>
                            <div className="text-right">
                                <div className="font-bold text-sm">{getUserName(w.uid)}</div>
                                <div className="text-[10px] text-gray-500">{new Date(w.timestamp).toLocaleString()}</div>
                            </div>
                        </div>

                        <div className="bg-dark-800 p-3 rounded-lg mb-3">
                            <div className="text-[10px] text-gray-400 uppercase mb-1">Transfer Details</div>
                            <div className="text-sm font-mono break-all">{w.details}</div>
                        </div>

                        {w.status === 'pending' && (
                            <div className="flex gap-2 mt-2 relative z-10">
                                <Button type="button" className="flex-1 py-2 text-sm h-10" onClick={() => requestWithdrawal(w, 'approved')}>
                                    <Check size={16} /> Paid
                                </Button>
                                <Button type="button" variant="danger" className="flex-1 py-2 text-sm h-10" onClick={() => requestWithdrawal(w, 'rejected')}>
                                    <X size={16} /> Reject
                                </Button>
                            </div>
                        )}
                        {w.status !== 'pending' && (
                            <div className={clsx("text-center text-xs font-bold uppercase py-1 rounded", w.status === 'approved' ? "text-primary bg-primary/10" : "text-danger bg-danger/10")}>
                                {w.status}
                            </div>
                        )}
                     </Card>
                 ))}
             </div>
         )}
      </div>

      {/* Image Preview Modal */}
      <Modal isOpen={!!selectedImage} onClose={() => setSelectedImage(null)} title="Document Preview" className="max-w-3xl">
          <img src={selectedImage || ''} alt="Preview" className="w-full h-auto rounded-lg" />
      </Modal>

      {/* Action Confirmation Modal */}
      <Modal 
        isOpen={!!actionToConfirm} 
        onClose={() => setActionToConfirm(null)} 
        title="Confirm Action"
      >
        <div className="text-center p-4">
            <div className="w-16 h-16 bg-dark-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle size={32} className={actionToConfirm?.status === 'approved' ? 'text-primary' : 'text-danger'} />
            </div>
            <h3 className="text-lg font-bold mb-2">Are you sure?</h3>
            <p className="text-gray-400 text-sm mb-6">
                You are about to <span className={clsx("font-bold uppercase", actionToConfirm?.status === 'approved' ? "text-primary" : "text-danger")}>{actionToConfirm?.status}</span> this request. 
                This action cannot be undone.
            </p>
            <div className="flex gap-3">
                <Button fullWidth variant="outline" onClick={() => setActionToConfirm(null)}>
                    Cancel
                </Button>
                <Button 
                    fullWidth 
                    variant={actionToConfirm?.status === 'approved' ? 'primary' : 'danger'}
                    onClick={executeConfirmedAction}
                >
                    Confirm {actionToConfirm?.status === 'approved' ? 'Approval' : 'Rejection'}
                </Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};