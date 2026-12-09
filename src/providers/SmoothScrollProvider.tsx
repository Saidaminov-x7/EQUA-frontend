import { useEffect, type ReactNode } from 'react';
import Lenis from 'lenis';
import { getAdminScrollContent } from './adminScrollContent';
import { ADMIN_TOUCH_SCROLL_OPTIONS } from './adminTouchScrollOptions';

const easing = (time: number) => Math.min(1, 1.001 - Math.pow(2, -10 * time));

function hasScrollLock() {
  return document.body.style.overflow === 'hidden'
    || document.documentElement.style.overflow === 'hidden';
}

function containsAdminScrollRoot(node: Node) {
  return node instanceof HTMLElement
    && (node.matches('.admin-scroll') || node.querySelector('.admin-scroll') !== null);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    let lenis: Lenis | null = null;
    let currentWrapper: HTMLElement | Window | null = null;
    let frameId = 0;
    let locked = hasScrollLock();

    const syncScrollRoot = () => {
      const adminScrollRoot = document.querySelector<HTMLElement>('.admin-scroll');
      const wrapper: HTMLElement | Window = adminScrollRoot ?? window;
      if (lenis && currentWrapper === wrapper) {
        if (locked) lenis.stop();
        else lenis.start();
        return;
      }

      lenis?.destroy();
      lenis = new Lenis({
        wrapper,
        content: getAdminScrollContent(adminScrollRoot, document.documentElement),
        duration: 1.2,
        easing,
        // Keep wheel input native in the admin scroll container so repeated
        // trackpad/mouse-wheel gestures respond immediately instead of easing
        // behind Lenis's 1.2s animation.
        smoothWheel: false,
        ...ADMIN_TOUCH_SCROLL_OPTIONS,
        allowNestedScroll: true,
        anchors: true,
        respectReducedMotion: true,
      });
      currentWrapper = wrapper;
      if (locked) lenis.stop();
    };

    const syncScrollLock = () => {
      locked = hasScrollLock();
      if (locked) lenis?.stop();
      else lenis?.start();
    };

    const rootObserver = new MutationObserver((records) => {
      const scrollRootChanged = records.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(containsAdminScrollRoot),
      );
      if (scrollRootChanged) syncScrollRoot();
    });
    rootObserver.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });

    const lockObserver = new MutationObserver(syncScrollLock);
    lockObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    lockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

    syncScrollRoot();
    syncScrollLock();

    const raf = (time: number) => {
      lenis?.raf(time);
      frameId = requestAnimationFrame(raf);
    };
    frameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frameId);
      rootObserver.disconnect();
      lockObserver.disconnect();
      lenis?.destroy();
      currentWrapper = null;
    };
  }, []);

  return <>{children}</>;
}
