import type { Ref } from 'react';
import { Bell, Menu, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';

interface HeaderProps { title?: string; onToggleMobileMenu?: () => void; isMobileMenuOpen?: boolean; mobileMenuTriggerRef?: Ref<HTMLButtonElement> }

export default function Header({ title, onToggleMobileMenu, isMobileMenuOpen = false, mobileMenuTriggerRef }: HeaderProps) {
  const { user } = useAuth();
  return <header className="equa-topbar sticky top-0 z-30 flex min-h-[76px] w-full items-center gap-4 border-b border-white/10 bg-[#242424] px-4 text-white shadow-card md:px-6">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {onToggleMobileMenu && <Button size="icon" variant="ghost" ref={mobileMenuTriggerRef} type="button" onClick={onToggleMobileMenu} aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={isMobileMenuOpen} aria-controls="admin-mobile-navigation" className="rounded-full text-white lg:hidden">{isMobileMenuOpen ? <X size={19} /> : <Menu size={19} />}</Button>}
      <Link to="/" className="flex items-center gap-2 lg:hidden" aria-label="EQUA overview"><img src="/brand/equa-symbol.svg" width={34} height={34} alt=""/><span className="hidden text-base font-semibold sm:inline">Equa</span></Link>
      {title && <span className="truncate text-sm text-white/70 md:hidden">{title}</span>}
    </div>
    <div className="flex shrink-0 items-center gap-2 md:gap-3"><Link to="/projects" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/90"><Plus size={17}/><span className="hidden sm:inline">New Project</span></Link><Link to="/notifications" aria-label="Notifications" className="relative grid size-11 place-items-center rounded-full bg-[#151515] text-white"><Bell size={18}/><i className="absolute right-2.5 top-2 size-2 rounded-full bg-[#f47718]"/></Link><Link to="/profile" aria-label={`Profile for ${user?.name || 'account'}`} className="grid size-11 place-items-center overflow-hidden rounded-full border border-white/20 bg-[#ddd] text-sm font-semibold text-black">{user?.name?.slice(0,1).toUpperCase() || 'E'}</Link></div>
  </header>;
}
