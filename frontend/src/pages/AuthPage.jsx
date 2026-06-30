import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  useLoginMutation,
  useRegisterMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useForgotPasswordMutation,
} from '../features/apiSlice';
import { setCredentials } from '../features/authSlice';
import { ShieldCheck, Mail, Lock, User, Phone, CheckCircle, RefreshCw } from 'lucide-react';

const AuthPage = () => {
  const [activeTab, setActiveTab] = useState('login'); // login, register, otp, forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Customer');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // RTK Query hooks
  const [loginUser, { isLoading: isLoggingIn }] = useLoginMutation();
  const [registerUser, { isLoading: isRegistering }] = useRegisterMutation();
  const [verifyOtpCode, { isLoading: isVerifying }] = useVerifyOtpMutation();
  const [resendOtpCode, { isLoading: isResending }] = useResendOtpMutation();
  const [requestForgot, { isLoading: isRequestingForgot }] = useForgotPasswordMutation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    try {
      const res = await loginUser({ email, password }).unwrap();
      dispatch(setCredentials(res));
      navigate('/');
    } catch (err) {
      if (err.data && err.data.isVerified === false) {
        setErrorMsg('Account not verified. Verification OTP sent.');
        setActiveTab('otp');
        // Auto request OTP resend
        try {
          const resendRes = await resendOtpCode({ email }).unwrap();
          const devOtpMessage = resendRes.otp ? ` (Dev OTP: ${resendRes.otp})` : '';
          setMessage(`Verification OTP sent.${devOtpMessage}`);
        } catch (resendErr) {
          setErrorMsg(resendErr.data?.message || 'Failed to resend OTP.');
        }
      } else {
        setErrorMsg(err.data?.message || 'Login failed. Please try again.');
      }
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    try {
      const res = await registerUser({ name, email, password, role, phone }).unwrap();
      const devOtpMessage = res.otp ? ` (Dev OTP: ${res.otp})` : '';
      setMessage(`Registration successful! Check your email for OTP.${devOtpMessage}`);
      setActiveTab('otp');
    } catch (err) {
      setErrorMsg(err.data?.message || 'Registration failed.');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    try {
      const res = await verifyOtpCode({ email, otp }).unwrap();
      dispatch(setCredentials(res));
      setMessage('Account verified successfully!');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setErrorMsg(err.data?.message || 'Invalid or expired OTP.');
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg('');
    setMessage('');
    try {
      const res = await resendOtpCode({ email }).unwrap();
      const devOtpMessage = res.otp ? ` (Dev OTP: ${res.otp})` : '';
      setMessage(`Verification OTP resent successfully.${devOtpMessage}`);
    } catch (err) {
      setErrorMsg(err.data?.message || 'Failed to resend OTP.');
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    try {
      const res = await requestForgot({ email }).unwrap();
      setMessage(res.message || 'Reset link sent to your email.');
    } catch (err) {
      setErrorMsg(err.data?.message || 'Failed to send reset link.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[85vh] px-4 py-12">
      <div className="glass max-w-md w-full p-8 rounded-2xl shadow-2xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-brand-500/10 rounded-full blur-3xl"></div>

        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold tracking-tight gold-gradient-text">
            {activeTab === 'login' && 'Welcome Back'}
            {activeTab === 'register' && 'Create Account'}
            {activeTab === 'otp' && 'Verify Account'}
            {activeTab === 'forgot' && 'Reset Password'}
          </h2>
          <p className="text-slate-400 text-sm mt-2">
            {activeTab === 'login' && 'Sign in to reserve your table'}
            {activeTab === 'register' && 'Join us and start booking fine dine tables'}
            {activeTab === 'otp' && `Enter the 6-digit OTP code sent to ${email}`}
            {activeTab === 'forgot' && 'Provide your email to receive recovery instructions'}
          </p>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/40 border border-rose-800/40 text-rose-300 text-xs px-4 py-3 rounded-lg mb-6">
            {errorMsg}
          </div>
        )}

        {message && (
          <div className="bg-emerald-950/40 border border-emerald-800/40 text-emerald-300 text-xs px-4 py-3 rounded-lg mb-6 flex items-center space-x-2">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{message}</span>
          </div>
        )}

        {activeTab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setActiveTab('forgot')}
                className="text-xs text-brand-400 hover:text-brand-300 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold py-3 rounded-lg text-sm shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              {isLoggingIn ? 'Signing In...' : 'Sign In'}
            </button>

            <p className="text-slate-400 text-xs text-center mt-6">
              Don't have an account?{' '}
              <button type="button" onClick={() => setActiveTab('register')} className="text-brand-400 font-semibold hover:underline">
                Register Here
              </button>
            </p>
          </form>
        )}

        {activeTab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="Amit Kumar"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="amit@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="+91 99999 99999"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="Min 6 characters"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Role Type</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
              >
                <option value="Customer">Customer (Diner)</option>
                <option value="Manager">Restaurant Manager</option>
                <option value="Receptionist">Host/Receptionist</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isRegistering}
              className="w-full bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold py-3 rounded-lg text-sm shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              {isRegistering ? 'Registering...' : 'Create Account'}
            </button>

            <p className="text-slate-400 text-xs text-center mt-6">
              Already have an account?{' '}
              <button type="button" onClick={() => setActiveTab('login')} className="text-brand-400 font-semibold hover:underline">
                Sign In
              </button>
            </p>
          </form>
        )}

        {activeTab === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">One-Time Password (OTP)</label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  maxLength="6"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 text-center tracking-widest font-mono placeholder-slate-600 outline-none transition-colors"
                  placeholder="000000"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold py-3 rounded-lg text-sm shadow-lg transition-all"
            >
              {isVerifying ? 'Verifying...' : 'Verify OTP'}
            </button>

            <div className="flex items-center justify-between text-xs mt-6">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="text-brand-400 font-semibold hover:underline flex items-center space-x-1"
              >
                <RefreshCw className={`h-3 w-3 ${isResending ? 'animate-spin' : ''}`} />
                <span>Resend OTP Code</span>
              </button>
              <button type="button" onClick={() => setActiveTab('login')} className="text-slate-400 hover:text-slate-300">
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {activeTab === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg w-full pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isRequestingForgot}
              className="w-full bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold py-3 rounded-lg text-sm shadow-lg transition-all"
            >
              {isRequestingForgot ? 'Sending...' : 'Send Recovery Link'}
            </button>

            <p className="text-slate-400 text-xs text-center mt-6">
              Remember your password?{' '}
              <button type="button" onClick={() => setActiveTab('login')} className="text-brand-400 font-semibold hover:underline">
                Sign In
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
