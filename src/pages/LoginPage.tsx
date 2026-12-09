import { Input as SharedInput } from '../components/ui/Input';
// src/pages/LoginPage.tsx
// Страница входа в административную панель с поддержкой Telegram 2FA

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { hasAdminAccess } from '../hooks/useAuth';
import { loginApi, verify2faApi, resend2faApi, verifyAdminTotpLoginApi } from '../lib/authApi';
import Dropdown from '../components/Dropdown/Dropdown';
import ThemeToggle from '../components/ThemeToggle/ThemeToggle';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { getAdminDocumentTitle } from '../components/pageTitle';

const LOGIN_LANGUAGES = [
  { code: 'ru', label: 'Русский' },
  { code: 'uz', label: 'Oʻzbek' },
  { code: 'en', label: 'English' },
] as const;

type LoginMessage = string | { key: string };

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { setAuth } = useAuthStore();

  const [step, setStep] = useState<'credentials' | 'telegram' | 'totp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 2FA state
  const [tempToken, setTempToken] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [infoMessage, setInfoMessage] = useState<LoginMessage>('');

  const [error, setError] = useState<LoginMessage>('');
  const [loading, setLoading] = useState(false);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const submitInFlight = useRef(false);

  useEffect(() => {
    localStorage.removeItem('admin_remembered_email');
  }, []);

  useEffect(() => {
    document.title = getAdminDocumentTitle(t('login.signInTitle'));
  }, [i18n.language, t]);

  // Таймер для повторной отправки кода
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (resendCooldown > 0) {
      interval = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Фокус на инпут кода при переходе на 2FA
  useEffect(() => {
    if (step !== 'credentials') {
      setTimeout(() => {
        codeInputRef.current?.focus();
      }, 100);
    }
  }, [step]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitInFlight.current) return;
    submitInFlight.current = true;
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const data = await loginApi({ email, password });

      if (data.requireTotp && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setTwoFactorCode('');
        setStep('totp');
        setInfoMessage('');
        return;
      }

      // Если требуется 2FA подтверждение через Telegram
      if (data.require2fa && data.tempToken) {
        setTempToken(data.tempToken);
        setStep('telegram');
        setResendCooldown(60); // 60 секунд до повторной отправки
        setInfoMessage({ key: 'login.telegramCheckMessages' });
        return;
      }

      // Если авторизация без 2FA (для обычных ролей, если вызывается)
      if (data.accessToken && data.user) {
        if (!hasAdminAccess(data.user)) {
          setError({ key: 'login.accessDenied' });
          return;
        }

        setAuth(data.accessToken, data.user);

        navigate('/', { replace: true });
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
      if (errorObj.response?.status === 401 || errorObj.response?.status === 403) {
        setError({ key: 'login.invalidCredentials' });
      } else if (
        errorObj.response?.status === 429
        || errorObj.message?.toLowerCase().includes('too many')
        || errorObj.message?.toLowerCase().includes('rate limit')
        || errorObj.message?.includes('Слишком много')
        || errorObj.message?.includes('urinishlar juda ko‘p')
      ) {
        setError({ key: 'login.rateLimited' });
      } else {
        setError({ key: 'login.connectionError' });
      }
    } finally {
      submitInFlight.current = false;
      setLoading(false);
    }
  };

  const handle2faSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitInFlight.current) return;
    submitInFlight.current = true;
    setError('');
    setLoading(true);

    try {
      const data = await verify2faApi({
        tempToken,
        code: twoFactorCode.trim(),
      });

      if (!hasAdminAccess(data.user)) {
        setError({ key: 'login.accessDenied' });
        return;
      }

      setAuth(data.accessToken, data.user);

      navigate('/', { replace: true });
    } catch (err: unknown) {
      const errorObj = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
      if (errorObj.response?.status === 400 || errorObj.response?.status === 401) {
        setError({ key: 'login.invalidVerificationCode' });
      } else {
        setError({ key: 'login.verificationError' });
      }
    } finally {
      submitInFlight.current = false;
      setLoading(false);
    }
  };

  const handleTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitInFlight.current) return;
    submitInFlight.current = true;
    setError('');
    setLoading(true);
    try {
      const data = await verifyAdminTotpLoginApi(challengeToken, twoFactorCode.trim());
      if (!hasAdminAccess(data.user)) {
        setError({ key: 'login.accessDenied' });
        return;
      }
      setAuth(data.accessToken, data.user);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const errorObj = err as { response?: { status?: number } };
      setError(errorObj.response?.status === 400 || errorObj.response?.status === 401
        ? { key: 'login.invalidTotpCode' }
        : { key: 'login.verificationError' });
    } finally {
      submitInFlight.current = false;
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || !tempToken || loading || submitInFlight.current) return;
    submitInFlight.current = true;
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      await resend2faApi(tempToken);
      setInfoMessage({ key: 'login.telegramResent' });
      setResendCooldown(60);
    } catch {
      setError({ key: 'login.resendError' });
    } finally {
      submitInFlight.current = false;
      setLoading(false);
    }
  };

  const handleBackToLogin = (event: React.MouseEvent<HTMLButtonElement>) => {
    // React may reuse the clicked button as the credentials submit button.
    // Prevent its default action before changing the form contents.
    event.preventDefault();
    setStep('credentials');
    setTempToken('');
    setChallengeToken('');
    setTwoFactorCode('');
    setError('');
    setInfoMessage('');
  };

  const errorText = typeof error === 'string' ? error : t(error.key);
  const infoText = typeof infoMessage === 'string' ? infoMessage : t(infoMessage.key);

  return (
    <div className="equa-admin-shell min-h-screen bg-app">
      <header className="h-20 border-b border-app bg-surface">
        <Container padded={false} className="flex h-full items-center justify-between px-5 sm:px-8 lg:px-12">
          <div className="flex min-w-0 items-center gap-2">
            <img src="/brand/equa-symbol.svg" width={64} height={64} alt="EQUA" fetchPriority="high" className="size-10 object-contain sm:size-12" />
            <span className="bg-[var(--color-primary)] px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-on-primary)]">ADMIN</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Dropdown
              align="right"
              ariaLabel={t('login.languageAccessibleName', {
                language: `${(i18n.language?.slice(0, 2) || 'ru').toUpperCase()} ${LOGIN_LANGUAGES.find(({ code }) => i18n.language?.startsWith(code))?.label ?? LOGIN_LANGUAGES[0].label}`,
              })}
              trigger={(
                <span className="inline-flex size-11 items-center justify-center border border-app bg-surface text-app transition-colors hover:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  <span aria-hidden="true" className="text-sm font-semibold tracking-wide">{i18n.language?.startsWith('uz') ? 'UZ' : i18n.language?.startsWith('en') ? 'EN' : 'RU'}</span>
                </span>
              )}
              contentClassName="!w-[88px] min-w-0 rounded-[var(--radius-input)] border border-app bg-surface p-0 shadow-xl"
              scrollable={false}
            >
              {LOGIN_LANGUAGES.map(({ code, label }) => {
                const active = i18n.language?.startsWith(code);
                return (
                  <Button
                    key={code}
                    type="button"
                    variant="ghost"
                    role="menuitemradio"
                    aria-label={label}
                    aria-checked={Boolean(active)}
                    onClick={() => {
                      void i18n.changeLanguage(code);
                      localStorage.setItem('i18nextLng', code);
                    }}
                    className={`flex h-20 w-full items-center justify-center !gap-0 !rounded-[var(--radius-pill)] !px-0 text-2xl font-medium transition-colors ${
                      active ? 'bg-[var(--color-surface-soft)] text-app font-semibold' : 'text-app hover:bg-[var(--color-surface-soft)]'
                    }`}
                  >
                    <span aria-hidden="true" className="text-2xl font-bold tracking-wide">{code.toUpperCase()}</span>
                  </Button>
                );
              })}
            </Dropdown>
            <ThemeToggle />
          </div>
        </Container>
      </header>

      <Container as="main" padded={false} className="grid min-h-[calc(100vh-5rem)] items-stretch lg:grid-cols-[minmax(0,1fr)_520px]">
        <section className="hidden border-r border-app bg-surface-soft px-12 py-16 lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.18em] text-muted">{t('login.heroKicker')}</p>
            <h1 className="max-w-2xl text-5xl font-black leading-[1.02] text-app xl:text-6xl">
              {t('login.heroTitleFirst')}<br />{t('login.heroTitleSecond')}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted">
              {t('login.heroDescription')}
            </p>
          </div>
          <div className="grid grid-cols-3 border-y border-app py-5 text-xs font-semibold uppercase tracking-wider text-muted">
            <span>{t('login.goals')}</span><span>{t('login.tasks')}</span><span>{t('login.analytics')}</span>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-12 sm:px-10">
      <div className="relative w-full max-w-sm">
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">{t('login.staffOnly')}</p>
          <h1 className="text-3xl font-black text-app">
            {step !== 'credentials' ? t('login.confirmationTitle') : t('login.signInTitle')}
          </h1>
          <p className="text-muted text-sm mt-1">
            {step === 'telegram' ? t('login.telegramHint') : step === 'totp' ? t('login.totpHint') : t('login.credentialsHint')}
          </p>
        </div>

        {/* Форма */}
        <Card className={step !== 'credentials' ? 'login-confirmation-card' : undefined}>
          {step === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-app mb-1.5">{t('login.emailLabel')}</label>
                <SharedInput
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('login.emailPlaceholder')}
                  required
                  autoComplete="email"
                />
              </div>

              {/* Пароль */}
              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-app mb-1.5">{t('login.passwordLabel')}</label>
                <div className="relative">
                  <SharedInput
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('login.passwordPlaceholder')}
                    required
                    autoComplete="current-password"
                    className="pr-11"
                  />
                  <Button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center bg-transparent text-muted transition-colors hover:bg-transparent hover:text-app focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </Button>
                </div>
              </div>

              {/* Ошибка */}
              {errorText && (
                <Alert variant="error">{errorText}</Alert>
              )}

              {/* Кнопка входа */}
              <Button
                type="submit"
                id="login-submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <svg className="admin-spinner-icon animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {t('login.checking')}
                  </>
                ) : t('login.signIn')}
              </Button>
            </form>
          ) : step === 'telegram' ? (
            <form onSubmit={handle2faSubmit} className="space-y-4">
              {/* Уведомление о Telegram */}
              <Alert
                variant="info"
                className="items-center text-xs"
                icon={<span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--color-primary)] text-[var(--color-on-primary)]">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21.198 2.433a2.242 2.242 0 0 0-1.022.215l-17.5 7.5a2.25 2.25 0 0 0 .126 4.15l4.898 1.633 1.83 5.488a1.5 1.5 0 0 0 2.502.504l2.842-2.842 4.962 3.722a2.25 2.25 0 0 0 3.518-1.517l3.5-17a2.25 2.25 0 0 0-2.656-2.853z" />
                  </svg>
                </span>}
              >
                <div className="leading-tight">
                  <p className="font-semibold text-sm mb-0.5">{t('login.telegramTwoFactor')}</p>
                  <p className="opacity-90">{infoText || t('login.telegramCheckMessages')}</p>
                </div>
              </Alert>

              {/* Поле ввода 6-значного кода */}
              <div>
                <label htmlFor="2fa-code" className="block text-sm font-medium text-app mb-1.5">{t('login.verificationCodeLabel')}</label>
                <SharedInput
                  ref={codeInputRef}
                  id="2fa-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  placeholder={t('login.verificationCodePlaceholder')}
                  required
                  autoComplete="one-time-code"
                  className="text-center font-mono text-xl font-bold tracking-[0.5em]"
                />
              </div>

              {/* Ошибка */}
              {errorText && (
                <Alert variant="error">{errorText}</Alert>
              )}

              {/* Кнопка подтверждения */}
              <Button
                type="submit"
                id="verify-2fa-submit"
                disabled={loading || twoFactorCode.length !== 6}
                className="w-full !text-[var(--color-on-action)]"
              >
                {loading ? (
                  <>
                    <svg className="admin-spinner-icon animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {t('login.confirming')}
                  </>
                ) : t('login.confirmAndSignIn')}
              </Button>

              {/* Повторная отправка и назад */}
              <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2 sm:items-stretch">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackToLogin}
                  className="!h-auto min-h-11 w-full min-w-0 whitespace-normal px-3 py-2 text-center text-xs leading-snug text-app hover:text-app transition-colors"
                >
                  {t('login.backToPassword')}
                </Button>

                <Button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || loading}
                  className="!h-auto min-h-11 w-full min-w-0 whitespace-normal px-3 py-2 text-center text-xs leading-snug text-primary-700 hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200 font-semibold disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0 ? t('login.resendCountdown', { seconds: resendCooldown }) : t('login.resendCode')}
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleTotpSubmit} className="space-y-4">
              <Alert variant="info">{t('login.totpInstructions')}</Alert>
              <div>
                <label htmlFor="totp-code" className="mb-1.5 block text-sm font-medium text-app">
                  {t('login.totpCodeLabel')}
                </label>
                <SharedInput
                  ref={codeInputRef}
                  id="totp-code"
                  type="text"
                  inputMode="text"
                  value={twoFactorCode}
                  onChange={(event) => setTwoFactorCode(event.target.value.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40))}
                  placeholder={t('login.totpCodePlaceholder')}
                  required
                  autoComplete="one-time-code"
                  className="text-center font-mono font-bold tracking-widest"
                />
              </div>
              {errorText && <Alert variant="error">{errorText}</Alert>}
              <Button
                type="submit"
                disabled={loading || twoFactorCode.trim().length < 6}
                className="w-full"
              >
                {loading ? t('login.checking') : t('login.confirmAndSignIn')}
              </Button>
              <Button type="button" onClick={handleBackToLogin} className="w-full pt-2 text-xs text-muted transition-colors hover:text-app">
                {t('login.backToPassword')}
              </Button>
            </form>
          )}
        </Card>

        <p className="mt-6 text-center text-xs text-muted">
          {t('login.protectedSignIn')}
        </p>
      </div>
        </section>
      </Container>
    </div>
  );
};

export default LoginPage;
