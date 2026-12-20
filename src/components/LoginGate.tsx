import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, ArrowRight } from 'lucide-react';
import { MOCK_AGENTS } from '../lib/constants';
import { signInAgent } from '../services/storageService';
import { playAccessDenied, playAccessGranted, playKeyTick } from '../lib/audio';
import { AgentProfile } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface LoginGateProps {
  onSuccess: (agent: AgentProfile) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onSuccess }) => {
  const [selectedUid, setSelectedUid] = useState<string>(MOCK_AGENTS[0].uid);
  const [email, setEmail] = useState<string>(MOCK_AGENTS[0].email);
  const [password, setPassword] = useState<string>(MOCK_AGENTS[0].password);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSelectAgent = (agent: AgentProfile) => {
    playKeyTick();
    setSelectedUid(agent.uid);
    setEmail(agent.email);
    setPassword(agent.password);
    setErrorMessage(null);
  };

  const handleQuickAuthorize = async (agent: AgentProfile) => {
    setSelectedUid(agent.uid);
    setEmail(agent.email);
    setPassword(agent.password);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const user = await signInAgent(agent.email, agent.password);
      playAccessGranted();
      onSuccess(user);
    } catch (err) {
      playAccessDenied();
      setErrorMessage(err instanceof Error ? err.message : 'Odmowa dostępu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      playAccessDenied();
      setErrorMessage('Wprowadź identyfikator e-mail oraz hasło dostępu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await signInAgent(email, password);
      playAccessGranted();
      onSuccess(user);
    } catch (err) {
      playAccessDenied();
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Błąd poświadczenia. Sprawdź dane logowania agenta.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#0a0c0a] flex flex-col items-center justify-center px-4 py-10 sm:py-16">
      {/* Subtle CRT scanlines */}
      <div className="pointer-events-none fixed inset-0 crt-scanlines opacity-50" aria-hidden="true" />

      <main className="relative z-10 w-full max-w-4xl">
        {/* Classification header */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#263326] pb-6">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-xs tracking-wider text-[#d99b26]">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>DOSTĘP ŚCIŚLE TAJNY – WYMAGANE POŚWIADCZENIE</span>
            </div>
            <h1 className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[#e8f5e8] text-balance">
              KRYPTYDOZOOLOGIA
            </h1>
            <p className="mt-2 text-sm text-[#9ab09a] max-w-xl leading-relaxed">
              Prywatne archiwum podejrzanych fotografii, anomalii osiedlowych i wątpliwej jakości
              dowodów terenowych. Tylko dla 4 upoważnionych agentów.
            </p>
          </div>
          <div className="shrink-0 font-mono text-xs text-[#c94a3a] border border-[#c94a3a]/60 px-3 py-1.5 w-fit tracking-widest">
            ODTAJNIANIE KONTROLOWANE
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Quick Agent Selection */}
          <section
            aria-label="Wybór zamockowanego agenta"
            className="lg:col-span-7 flex flex-col justify-between"
          >
            <div>
              <h2 className="font-mono text-xs font-semibold tracking-wider text-[#8ba38b] mb-4">
                1. Wybierz profil agenta (szybki dostęp do archiwum)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MOCK_AGENTS.map((agent) => {
                  const isSelected = selectedUid === agent.uid;
                  return (
                    <div
                      key={agent.uid}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectAgent(agent)}
                      onDoubleClick={() => handleQuickAuthorize(agent)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectAgent(agent);
                        }
                      }}
                      className={`group text-left p-4 border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] ${
                        isSelected
                          ? 'bg-[#151d15] border-[#39ff14]'
                          : 'bg-[#121612] border-[#263326] hover:border-[#3e543e] hover:bg-[#141a14]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <AgentAvatar variant={agent.avatarVariant} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-semibold text-[#e6f3e6] truncate">
                              {agent.codename}
                            </span>
                            {isSelected && (
                              <span className="font-mono text-[11px] text-[#39ff14] shrink-0">
                                WYBRANY
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-[#8ba38b] truncate">
                            {agent.clearanceLabel}
                          </p>
                          <p className="mt-1.5 font-mono text-[11px] text-[#6d826d] truncate">
                            {agent.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAuthorize(agent);
                        }}
                        className="mt-3 w-full py-2 px-3 border border-[#2c3d2c] bg-[#0e120e] hover:border-[#39ff14] hover:text-[#39ff14] font-mono text-xs text-[#b8cbb8] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        <span>Autoryzuj Agenta</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-5 font-mono text-xs text-[#6f856f] leading-relaxed">
              Wskazówka: Kliknij kartę agenta, aby uzupełnić formularz obok, albo użyj przycisku
              „Autoryzuj Agenta”, aby wejść od razu.
            </p>
          </section>

          {/* Email / Password Credential Form (prepared for Firebase Auth) */}
          <section
            aria-label="Formularz logowania e-mail i hasło"
            className="lg:col-span-5 bg-[#121612] border border-[#263326] p-6 flex flex-col justify-between"
          >
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <h2 className="font-mono text-xs font-semibold tracking-wider text-[#8ba38b]">
                  2. Logowanie poświadczeniem
                </h2>
                <p className="mt-1 text-xs text-[#7b927b]">
                  Moduł zgodny ze standardem Firebase Auth (tryb lokalnej bazy).
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
                >
                  E-mail agenta
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="agent@kryptydy.pl"
                  className="w-full px-3.5 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none font-mono text-sm text-[#e8f5e8] placeholder:text-[#556655] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
                >
                  Hasło dostępu
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="Wprowadź tajne hasło"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none font-mono text-sm text-[#e8f5e8] placeholder:text-[#556655] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7f967f] hover:text-[#39ff14] transition-colors cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 border border-[#c94a3a]/70 bg-[#c94a3a]/10 text-[#f3a89e] text-xs leading-relaxed"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#c94a3a]" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-[#39ff14] hover:bg-[#53ff33] active:bg-[#2ee00d] text-[#081008] font-mono text-sm font-bold tracking-wide transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? 'Weryfikacja akt...' : 'Autoryzuj Agenta'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4 shrink-0" />}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#202b20] font-mono text-[11px] text-[#708670] flex items-center justify-between gap-2">
              <span>Archiwum prywatne · 4 sloty</span>
              <span className="tabular-nums">Hasło demo: wybrane automatycznie</span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
