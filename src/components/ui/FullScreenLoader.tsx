import React from 'react';

interface FullScreenLoaderProps {
  label?: string;
}

export const FullScreenLoader: React.FC<FullScreenLoaderProps> = ({
  label = 'Загрузка панели управления...',
}) => {
  return (
    <div role="status" aria-live="polite" className="admin-full-screen-loader pointer-events-auto fixed inset-0 z-[9999] flex items-center justify-center bg-app text-app transition-colors duration-200">
      <div className="admin-loader-content flex flex-col items-center text-center">
        <img
          src="/brand/equa-symbol.svg"
          alt="EQUA"
          className="admin-loader-mark shrink-0 object-contain"
        />
        <div aria-hidden="true" className="admin-loader-spinner admin-spinner-ring animate-spin rounded-full border-2 motion-reduce:animate-none" />
        <p aria-hidden={!label} className={`admin-loader-caption text-xs font-medium text-muted tracking-wide ${label ? '' : 'opacity-0'}`}>
          {label || '\u00a0'}
        </p>
      </div>
    </div>
  );
};

export default FullScreenLoader;
