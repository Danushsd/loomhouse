import React, { useState, useRef, useEffect } from 'react';

export function ProductsNavIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z" />
    </svg>
  );
}

export function OrdersNavIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}

export function CartNavIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
    </svg>
  );
}

export function AboutNavIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

export function ChatNavIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  );
}

function SearchNavIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function Navbar({
  user,
  activeTab,
  setActiveTab,
  cartCount = 0,
  products = [],
  onSelectProduct,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name = '') => {
    return (
      name
        .trim()
        .split(' ')
        .map((word) => word[0]?.toUpperCase())
        .slice(0, 2)
        .join('') || 'U'
    );
  };

  // Partial, case-insensitive match on product name, category, or SKU
  const q = searchQuery.trim().toLowerCase();
  const matchedProducts = q
    ? products.filter((p) => {
        const name = (p.name || '').toLowerCase();
        const category = (p.category || '').toLowerCase();
        const sku = (p.sku || '').toLowerCase();
        return name.includes(q) || category.includes(q) || sku.includes(q);
      })
    : [];

  const handlePickProduct = (product) => {
    setSearchQuery('');
    setShowDropdown(false);
    setIsSearchFocused(false);
    if (onSelectProduct) {
      onSelectProduct(product);
    }
  };

  const searchActive = isSearchFocused || searchQuery.length > 0;

  return (
    <header className="navbar">
      <div className="navbar-left">
        <div className="brand-logo" onClick={() => setActiveTab('products')}>
          LOOMHOUSE
        </div>

        <nav className="nav-links">
          <button
            className={`nav-pill ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <ProductsNavIcon size={16} />
            <span>Products</span>
          </button>

          <button
            className={`nav-pill ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <OrdersNavIcon size={16} />
            <span>My Orders</span>
          </button>

          <button
            className={`nav-pill ${activeTab === 'cart' ? 'active' : ''}`}
            onClick={() => setActiveTab('cart')}
          >
            <CartNavIcon size={16} />
            <span>My Cart{cartCount > 0 ? ` (${cartCount})` : ''}</span>
          </button>

          <button
            className={`nav-pill ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => setActiveTab('about')}
          >
            <AboutNavIcon size={16} />
            <span>About Us</span>
          </button>

          <button
            className={`nav-pill ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <ChatNavIcon size={16} />
            <span>Chat with Us</span>
          </button>
        </nav>
      </div>

      <div
        className="navbar-right"
        style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: '16px' }}
      >
        {/* Live Product Search Bar (turns solid white when clicked/active) */}
        <div
          ref={searchRef}
          style={{
            position: 'relative',
            width: searchActive ? '210px' : '180px',
            transition: 'width 0.18s ease',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: searchActive ? '#1f4d3a' : 'rgba(255, 255, 255, 0.82)',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.18s ease',
            }}
          >
            <SearchNavIcon size={15} />
          </span>

          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              setIsSearchFocused(true);
              setShowDropdown(true);
            }}
            onBlur={() => {
              if (!searchQuery) setIsSearchFocused(false);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowDropdown(true);
            }}
            placeholder="Search products..."
            aria-label="Search products"
            style={{
              width: '100%',
              padding: '8px 14px 8px 34px',
              borderRadius: '999px',
              border: searchActive
                ? '1px solid #ffffff'
                : '1px solid rgba(255, 255, 255, 0.28)',
              backgroundColor: searchActive ? '#ffffff' : 'rgba(255, 255, 255, 0.14)',
              color: searchActive ? '#161817' : '#ffffff',
              fontSize: '13.5px',
              fontWeight: searchActive ? 500 : 400,
              outline: 'none',
              boxShadow: searchActive ? '0 2px 10px rgba(0, 0, 0, 0.14)' : 'none',
              transition: 'all 0.18s ease',
            }}
          />

         {showDropdown && q.length > 0 && (
            <div
              className="nav-search-dropdown"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                right: 0,
                width: '100%',
                minWidth: '240px',
                maxWidth: 'calc(100vw - 28px)',
                maxHeight: '320px',
                overflowY: 'auto',
                backgroundColor: '#f7f4ef',
                border: '1px solid #dcd6cc',
                borderRadius: '12px',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18)',
                zIndex: 1200,
                padding: '6px',
              }}
            >
              {matchedProducts.length === 0 ? (
                <div style={{ padding: '12px', fontSize: '13px', color: '#6b7280' }}>
                  No products found for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                matchedProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handlePickProduct(product)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      border: 'none',
                      borderRadius: '8px',
                      backgroundColor: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: '#161817',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#dfece2')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>
                        {product.name}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#6b7280' }}>
                        {product.category}
                      </div>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#1f4d3a' }}>
                      ₹{Number(product.price || 0).toLocaleString('en-IN')}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Circle-only Initials Avatar Button */}
        <button
          type="button"
          title="Profile"
          aria-label="Profile"
          onClick={() => setActiveTab('profile')}
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            border: activeTab === 'profile' ? '2px solid #ffffff' : '1.5px solid rgba(255, 255, 255, 0.45)',
            backgroundColor: activeTab === 'profile' ? '#ffffff' : 'rgba(255, 255, 255, 0.16)',
            color: activeTab === 'profile' ? '#1f4d3a' : '#ffffff',
            fontWeight: 700,
            fontSize: '13.5px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'all 0.18s ease',
          }}
        >
          {getInitials(user?.username)}
        </button>
      </div>
    </header>
  );
}