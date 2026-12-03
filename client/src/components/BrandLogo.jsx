import api from "../services/api";

function LotusMark() {
  return <svg className="brand-lotus" viewBox="0 0 64 64" role="img" aria-label="Lotus flower">
    <path d="M32 40C20 29 22 17 32 7c10 10 12 22 0 33Z" />
    <path d="M29 40C15 37 10 27 12 17c12 2 20 9 19 21Z" />
    <path d="M35 40c14-3 19-13 17-23-12 2-20 9-19 21Z" />
    <path d="M30 43c-12 2-20-2-24-9 10-4 19-1 26 6m2 3c12 2 20-2 24-9-10-4-19-1-26 6M32 40v16m-9 0h18" />
    <circle cx="32" cy="39" r="2" />
  </svg>;
}

export default function BrandLogo({ brand, className = "" }) {
  let imageUrl = "";
  try {
    if (brand.logoImage) imageUrl = new URL(brand.logoImage, api.defaults.baseURL).href;
  } catch {
    imageUrl = "";
  }

  return <span className={`brand-identity ${className}`}>
    {imageUrl
      ? <img className="brand-logo-image" src={imageUrl} alt={brand.logoAlt} />
      : <LotusMark />}
    <span className="brand-identity-copy">
      <span className="brand-name">{brand.name}</span>
      {brand.tagline && <i>{brand.tagline}</i>}
    </span>
  </span>;
}
