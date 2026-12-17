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
            <p className="text-xs text-[#E4CED8] leading-relaxed">
              <strong className="font-semibold text-[#F3ECE1]">Local Demo Authentication Notice:</strong>{' '}
              Accounts and manuscripts are stored only in your browser’s LocalStorage and IndexedDB. This is not production-grade security—do not reuse real passwords.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0E0B14] p-1 border border-[#2C233E] mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#2C203D] text-[#F3ECE1]'
                  : 'text-[#9E92A8] hover:text-[#F3ECE1]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#2C203D] text-[#F3ECE1]'
                  : 'text-[#9E92A8] hover:text-[#F3ECE1]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Clara Vance"
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3.5 py-2.5 text-sm text-[#F3ECE1] placeholder-[#7B6E87] focus:border-[#D65A76] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                    Pen Name (for story exports)
                  </label>
                  <input
                    type="text"
                    value={penName}
                    onChange={(e) => setPenName(e.target.value)}
                    placeholder="C. E. Vance"
                    className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3.5 py-2.5 text-sm text-[#F3ECE1] placeholder-[#7B6E87] focus:border-[#D65A76] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="author@example.com"
                className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3.5 py-2.5 text-sm text-[#F3ECE1] placeholder-[#7B6E87] focus:border-[#D65A76] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D6C9DF] mb-1.5">
                Demo Passphrase
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="w-full rounded-lg border border-[#352A4B] bg-[#0E0B14] px-3.5 py-2.5 text-sm text-[#F3ECE1] placeholder-[#7B6E87] focus:border-[#D65A76] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-[#9E3D56] bg-[#301622] px-3.5 py-2.5 text-xs text-[#F5C2CE]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#C94A67] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D65A76] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {mode === 'login' ? <Lock className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {loading
                ? 'Opening Studio...'
                : mode === 'login'
                ? 'Log In to Studio'
                : 'Register & Open Studio'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#2C233E]">
            <button
              type="button"
              onClick={handleInstantDemo}
              disabled={loading}
              className="w-full rounded-lg border border-[#3B2E52] bg-[#1E172C] px-4 py-2.5 text-xs font-semibold text-[#F3ECE1] hover:border-[#D65A76] hover:bg-[#281F3A] transition-colors cursor-pointer"
            >
              Enter Preloaded Demo Account (Clara Vance)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
