import logoImage from '../assets/logo.png';

export default function Logo({ className = "h-12" }) {
  return (
    <img
      src={logoImage}
      alt="Zwangsversteigerungen Rhein-Neckar"
      className={className}
      style={{ objectFit: 'contain', display: 'block' }}
    />
  );
}

