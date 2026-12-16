import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, Lock, UserPlus } from 'lucide-react';
import { UserProfile } from '../types/story';
import { enterInstantDemoAccount, loginDemoUser, registerDemoUser } from '../storage/db';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  notice?: string | null;
  onModeChange?: (mode: 'login' | 'register') => void;
  onBack: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode,
  notice,
  onModeChange,
  onBack,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [penName, setPenName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    onModeChange?.(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Demo passphrase must be at least 4 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await registerDemoUser({ name, penName, email, password });
        if (res.error) {
          setError(res.error);
        } else if (res.user) {
          onAuthenticated(res.user);
        }
      } else {
        const res = await loginDemoUser(email, password);
        if (res.error) {
          setError(res.error);
        } else if (res.user) {
          onAuthenticated(res.user);
        }
      }
    } catch {
      setError('Unable to complete local authentication in this browser.');
    } finally {
      setLoading(false);
    }
  };

  const handleInstantDemo = async () => {
    setError('');
    setLoading(true);
    try {
      const demoUser = await enterInstantDemoAccount();
      onAuthenticated(demoUser);
    } catch {
      setError('Unable to initialize the local demo workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E0B14] text-[#F3ECE1] flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#B8AEBF] hover:text-[#F3ECE1] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to StoryForge Home
        </button>

        <div className="rounded-xl border border-[#2C233E] bg-[#161120] p-7">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-semibold text-[#F3ECE1]">
              {mode === 'login' ? 'Sign in to StoryForge' : 'Create your local studio'}
            </h1>
            <p className="text-xs text-[#B8AEBF] mt-1">
              Authentication is required to enter the story editor, node canvas, and world bible.
            </p>
          </div>

          {notice && (
            <div className="rounded-lg border border-[#8E5B32] bg-[#291D12] px-3.5 py-2.5 mb-4 text-xs text-[#FDE68A]">
              {notice}
            </div>
          )}

          {/* Explicit Non-Production Security Disclosure */}
          <div className="rounded-lg border border-[#6E3B4E] bg-[#261624] p-3.5 mb-6 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[#E88A9E] shrink-0 mt-0.5" />
