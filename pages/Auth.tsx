import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import { ref, set } from 'firebase/database';
import { auth, googleProvider, db } from '../services/firebase';
import { Button, Input } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Mail, Lock, User, Chrome } from 'lucide-react';

export const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (isLogin) {
        const res = await signInWithEmailAndPassword(auth, email, password);
        if (res.user.email === 'admin@wisecrypto.app') {
            navigate('/admin');
        } else {
            navigate('/dashboard');
        }
      } else {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        
        // 1. Update Firebase Auth Profile
        if (name) {
          await updateProfile(res.user, { displayName: name });
        }

        // 2. Create Database Profile explicitly to ensure Name is captured immediately
        const demoExpiry = Date.now() + (3 * 24 * 60 * 60 * 1000); 
        const newProfile = {
              uid: res.user.uid,
              name: name || 'WiseCrypto Trader',
              email: email,
              tradingId: Math.floor(100000 + Math.random() * 900000).toString(),
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${res.user.uid}`,
              kycStatus: 'none',
              createdAt: Date.now(),
              demoExpiresAt: demoExpiry
        };
        
        // Write user profile to DB
        await set(ref(db, `users/${res.user.uid}`), newProfile);
        
        // Write initial balance
        await set(ref(db, `portfolio/${res.user.uid}/balance`), {
          demo: 10000,
          live: 0
        });
        
        if (email === 'admin@wisecrypto.app') {
            navigate('/admin');
        } else {
            navigate('/dashboard');
        }
      }
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="w-full max-w-sm z-10">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-[0_0_30px_rgba(0,200,5,0.2)]">
            <TrendingUp size={32} className="text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-2">WiseCrypto</h1>
          <p className="text-gray-400">Trade smarter, not harder.</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            <Input 
              placeholder="Full Name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              icon={<User size={18} />}
            />
          )}
          <Input 
            placeholder="Email Address" 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
          />
          <Input 
            placeholder="Password" 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
          />
          
          {error && <div className="text-danger text-sm text-center bg-danger/10 p-2 rounded-lg">{error}</div>}

          <Button fullWidth type="submit" disabled={loading}>
            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
          </Button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-800"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-dark-900 text-gray-500">Or continue with</span>
            </div>
          </div>

          <Button type="button" variant="outline" fullWidth onClick={handleGoogle}>
            <Chrome size={20} /> Google
          </Button>
        </form>

        <p className="text-center mt-8 text-gray-400 text-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} className="text-primary hover:underline font-medium">
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  );
};