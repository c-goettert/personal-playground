import logoImage from '../assets/logo.png';

export default function Logo({
  className = '',
  imageClassName = 'h-12',
  showText = true,
}) {
  return (
    <div className={`flex items-end gap-3 ${className}`}>
      <img
        src={logoImage}
        alt="Zwangsversteigerungen Rhein-Neckar"
        className={`${imageClassName} w-auto drop-shadow-sm`}
        style={{ objectFit: 'contain', display: 'block' }}
      />
      {showText && (
        <div className="leading-tight text-slate-900 dark:text-slate-100">
          <span className="block text-lg font-semibold tracking-tight">
            Zwangsversteigerungen
          </span>
          <span className="block text-sm font-medium text-slate-500 dark:text-slate-300">
            Rhein&nbsp;Neckar
          </span>
        </div>
      )}
    </div>
  );
}

