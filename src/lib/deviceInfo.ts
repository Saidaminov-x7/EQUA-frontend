import { Laptop, Monitor, Smartphone, Tablet } from 'lucide-react';

export function getDeviceInfo(userAgent: string | null | undefined) {
  const ua = userAgent || '';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? 'Safari' : null;
  const os = /Windows NT/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
  const mobile = /Mobile|iPhone|Android/.test(ua);
  const tablet = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua));
  return { browser, os, Icon: tablet ? Tablet : mobile ? Smartphone : /Windows NT|Mac OS X|Linux/.test(ua) ? Laptop : Monitor };
}

export function formatDeviceDate(value: string, language: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = language.startsWith('uz') ? 'uz-UZ' : language.startsWith('en') ? 'en-GB' : 'ru-RU';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
