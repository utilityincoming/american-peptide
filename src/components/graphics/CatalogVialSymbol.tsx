// Define the miniature once per catalog, regardless of result count or view.
export default function CatalogVialSymbol() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" viewBox="0 0 32 44" className="absolute">
      <defs>
        <linearGradient id="catalog-glass">
          <stop stopColor="#96A9BD" />
          <stop offset=".3" stopColor="#FAFCFF" />
          <stop offset=".75" stopColor="#C0CFDD" />
          <stop offset="1" stopColor="#8298AE" />
        </linearGradient>
        <symbol id="catalog-vial" viewBox="0 0 32 44">
          <path d="M9 6H23V12Q29 15 29 18V38Q29 42 25 42H7Q3 42 3 38V18Q3 15 9 12Z" fill="url(#catalog-glass)" stroke="#8195A7" />
          <rect x="8" y="5" width="16" height="5" rx="1" fill="url(#catalog-glass)" stroke="#8195A7" />
          <rect x="7" y="2" width="18" height="4" rx="1" fill="currentColor" />
          <path d="M3 19H29V35H3Z" fill="#F8FAFC" />
          <path d="M3 19H29V22H3Z" fill="currentColor" />
          <path d="M8 27H24M11 30H21" stroke="#526881" strokeWidth="1.5" />
          <rect x="5" y="37" width="22" height="3" rx="1.5" fill="white" />
        </symbol>
      </defs>
    </svg>
  )
}
