import React from 'react';

export default function Navbar({ user, activeTab, setActiveTab, onLogout, cartCount = 0 }) {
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
            Products
          </button>

          <button
            className={`nav-pill ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            My Orders
          </button>

          <button
            className={`nav-pill ${activeTab === 'cart' ? 'active' : ''}`}
            onClick={() => setActiveTab('cart')}
          >
            Cart{cartCount > 0 ? ` (${cartCount})` : ''}
          </button>

          <button
            className={`nav-pill ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => setActiveTab('about')}
          >
            About Us
          </button>

          <button
            className={`nav-pill ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            Chat with Us
          </button>
        </nav>
      </div>

      <div className="navbar-right">
        <button
          className={`profile-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <span className="avatar-badge">{getInitials(user?.username)}</span>
          <span>Profile</span>
        </button>

        <button className="logout-btn" onClick={onLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}