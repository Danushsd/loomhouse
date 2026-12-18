import React, { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navigationbar';
import AuthPage from './pages/AuthPage';
import ProductsPage from './pages/ProductsPage';
import MyOrdersPage from './pages/MyOrdersPage';
import AboutUsPage from './pages/AboutUsPage';
import ProfilePage from './pages/ProfilePage';
import { apiRequest } from './api';

const VALID_TABS = ['products', 'orders', 'cart', 'about', 'chat', 'profile'];

const getInitialTab = () => {
  const hashTab = window.location.hash.replace('#', '').split('/')[0];
  return VALID_TABS.includes(hashTab) ? hashTab : 'products';
};

export default function App() {
  const [user, setUser] = useState(() => {
    // Always open the Login page when visiting the bare root URL (no #hash)
    if (!window.location.hash) {
      localStorage.removeItem('loomhouse_token');
      localStorage.removeItem('loomhouse_user');
      return null;
    }

    try {
      const saved = localStorage.getItem('loomhouse_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [productsResetCount, setProductsResetCount] = useState(0);
  const [ordersResetCount, setOrdersResetCount] = useState(0);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [orders, setOrders] = useState([]);
  const [screenPhase, setScreenPhase] = useState('visible');
  const [orderSuccessToast, setOrderSuccessToast] = useState(null);
  const [cart, setCart] = useState([]);

  const navigateTab = useCallback(
    (nextTab) => {
      const targetTab = VALID_TABS.includes(nextTab) ? nextTab : 'products';
      if (targetTab === 'products') {
        setProductsResetCount((c) => c + 1);
      }
      if (targetTab === 'orders') {
        setOrdersResetCount((c) => c + 1);
      }
      if (activeTab !== targetTab || window.location.hash !== `#${targetTab}`) {
        window.history.pushState({ tab: targetTab }, '', `#${targetTab}`);
      }
      window.scrollTo(0, 0);
      setActiveTab(targetTab);
    },
    [activeTab]
  );

  useEffect(() => {
    if (!user) return;

    const initialTab = getInitialTab();
    const currentHash = window.location.hash;
    const preserveSubHash =
      (initialTab === 'products' && currentHash.startsWith('#products/')) ||
      (initialTab === 'orders' && currentHash.startsWith('#orders/'));

    if (!preserveSubHash) {
      window.history.replaceState({ tab: initialTab }, '', `#${initialTab}`);
    }

    const handlePopState = (event) => {
      const stateTab = event.state?.tab;
      const hashTab = window.location.hash.replace('#', '').split('/')[0];
      const resolvedTab = VALID_TABS.includes(stateTab)
        ? stateTab
        : VALID_TABS.includes(hashTab)
          ? hashTab
          : 'products';

      window.scrollTo(0, 0);
      setActiveTab(resolvedTab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const data = await apiRequest('/products');
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load products:', err.message);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadOrders = async () => {
    try {
      const data = await apiRequest('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load orders:', err.message);
    }
  };

  const loadCart = async () => {
    try {
      const data = await apiRequest('/cart');
      setCart(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load cart:', err.message);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (user) {
      loadOrders();
      loadCart();
    } else {
      setOrders([]);
      setCart([]);
    }
  }, [user]);

  const handleAddToCart = async (productOrPayload, sizeArg, quantityArg) => {
    const product = productOrPayload?.product || productOrPayload;
    const size = productOrPayload?.size || sizeArg || 'M';
    const quantity = Number(productOrPayload?.quantity ?? quantityArg ?? 1);

    if (!product?.id) return;

    // Optimistic UI update so it feels instant
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.size === size
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          price: Number(product.price || 0),
          size,
          quantity,
        },
      ];
    });

    try {
      const updatedCart = await apiRequest('/cart', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          size,
          quantity,
        }),
      });
      if (Array.isArray(updatedCart)) {
        setCart(updatedCart);
      }
    } catch (err) {
      console.error('Failed to sync cart add:', err.message);
      await loadCart();
    }
  };

  const handleUpdateCartQty = async (productId, size, newQty) => {
    if (newQty <= 0) {
      setCart((prev) =>
        prev.filter((item) => !(item.productId === productId && item.size === size))
      );
    } else {
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: newQty }
            : item
        )
      );
    }

    try {
      await apiRequest(`/cart/${productId}/${encodeURIComponent(size)}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity: newQty }),
      });
    } catch (err) {
      console.error('Failed to update cart quantity:', err.message);
      await loadCart();
    }
  };

  const handleRemoveFromCart = async (productId, size) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );

    try {
      await apiRequest(`/cart/${productId}/${encodeURIComponent(size)}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Failed to remove cart item:', err.message);
      await loadCart();
    }
  };

  const handleCheckoutCart = async () => {
    let lastCreatedOrder = null;
    for (const item of cart) {
      const createdOrder = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        }),
      });
      setOrders((prev) => [createdOrder, ...prev]);
      lastCreatedOrder = createdOrder;
    }

    try {
      await apiRequest('/cart', { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to clear backend cart:', err.message);
    }

    await loadProducts();
    setCart([]);
    showOrderSuccessAndRedirect(lastCreatedOrder);
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = () => {
    setScreenPhase('fading-out');
    setTimeout(() => {
      localStorage.removeItem('loomhouse_token');
      localStorage.removeItem('loomhouse_user');
      localStorage.removeItem('loomhouse_cart');
      window.history.replaceState(null, '', window.location.pathname);
      window.scrollTo(0, 0);
      setUser(null);
      setCart([]);
      setOrders([]);
      setScreenPhase('visible');
    }, 200);
  };

  const showOrderSuccessAndRedirect = (createdOrder) => {
    setOrderSuccessToast({
      orderNumber: createdOrder?.order_number || createdOrder?.orderNumber || '',
    });

    setTimeout(() => {
      setOrderSuccessToast(null);
      navigateTab('orders');
    }, 1800);
  };

  const handlePlaceOrder = async ({ productId, size, quantity }) => {
    const createdOrder = await apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify({ productId, size, quantity }),
    });

    setOrders((prev) => [createdOrder, ...prev]);
    await loadProducts();
    showOrderSuccessAndRedirect(createdOrder);
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: 'PUT' });
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: 'Cancelled' } : order
        )
      );
      await loadProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  if (!user) {
    return (
      <div
        key="auth-shell"
        className={`auth-switch-shell ${
          screenPhase === 'fading-out' ? 'auth-switch-exit' : 'auth-switch-enter'
        }`}
      >
        <AuthPage
          paused={screenPhase === 'fading-out'}
          onAuthSuccess={(loggedInUser) => {
            setScreenPhase('fading-out');
            setTimeout(() => {
              window.scrollTo(0, 0);
              setUser(loggedInUser);
              setActiveTab('products');
              setScreenPhase('visible');
            }, 200);
          }}
        />
      </div>
    );
  }

  return (
    <div
      key="app-shell"
      className={`auth-switch-shell ${
        screenPhase === 'fading-out' ? 'auth-switch-exit' : 'auth-switch-enter'
      }`}
    >
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={navigateTab}
        cartCount={totalCartCount}
        products={products}
        onSelectProduct={(product) => {
          window.history.pushState(
            { tab: 'products', productId: product.id },
            '',
            `#products/${product.id}`
          );
          window.dispatchEvent(new PopStateEvent('popstate'));
          window.scrollTo(0, 0);
          setActiveTab('products');
        }}
      />

      <main key={activeTab} className="page-container smooth-enter">
        {activeTab === 'products' && (
          <ProductsPage
            user={user}
            products={products}
            loading={loadingProducts}
            resetTrigger={productsResetCount}
            onPlaceOrder={handlePlaceOrder}
            onAddToCart={handleAddToCart}
            onGoToCart={() => navigateTab('cart')}
          />
        )}

        {activeTab === 'orders' && (
          <MyOrdersPage
            orders={orders}
            products={products}
            resetTrigger={ordersResetCount}
            onCancelOrder={handleCancelOrder}
          />
        )}

        {activeTab === 'cart' && (
          <CartPage
            cart={cart}
            onUpdateQty={handleUpdateCartQty}
            onRemove={handleRemoveFromCart}
            onCheckout={handleCheckoutCart}
            onBrowseProducts={() => navigateTab('products')}
          />
        )}

        {activeTab === 'about' && (
          <div className="ios-sheet-pop">
            <AboutUsPage />
          </div>
        )}

        {activeTab === 'chat' && <ChatWithUsPage user={user} />}

        {activeTab === 'profile' && (
          <div className="ios-sheet-pop">
            <ProfilePage
              user={user}
              onUpdateUser={(updated) => setUser(updated)}
              onLogout={handleLogout}
            />
          </div>
        )}
      </main>

      {/* Centered Order Placed Successfully Overlay */}
      {orderSuccessToast && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(22, 24, 23, 0.35)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            className="ios-sheet-pop"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '28px 36px',
              textAlign: 'center',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.22)',
              border: '1px solid #e5e0d8',
              maxWidth: '340px',
              width: '90%',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#dcefe2',
                color: '#1f4d3a',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h2
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#161817',
                margin: '0 0 6px 0',
              }}
            >
              Order placed successfully
            </h2>

            <p
              style={{
                fontSize: '13.5px',
                color: '#6b7280',
                margin: 0,
              }}
            >
              {orderSuccessToast.orderNumber
                ? `Order ${orderSuccessToast.orderNumber} confirmed. Redirecting to My Orders…`
                : 'Redirecting to My Orders…'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function CartPage({ cart, onUpdateQty, onRemove, onCheckout, onBrowseProducts }) {
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleProceed = async () => {
    setError('');
    try {
      setCheckingOut(true);
      await onCheckout();
    } catch (err) {
      setError(err.message || 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Cart</h1>
          <p className="page-subtitle">
            {cart.length === 0
              ? 'Your cart is currently empty'
              : `${cart.reduce((s, i) => s + i.quantity, 0)} item(s) ready to order`}
          </p>
        </div>
        <button className="btn-secondary" onClick={onBrowseProducts}>
          Continue Shopping
        </button>
      </div>

      {error && (
        <div
          className="ios-sheet-pop"
          style={{
            background: '#f8e0da',
            color: '#a63a24',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      {cart.length === 0 ? (
        <div className="card ios-app-open" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
            No items in your cart yet. Browse products and click &ldquo;Add to Cart&rdquo;.
          </p>
          <button className="btn-primary" onClick={onBrowseProducts}>
            Browse Products
          </button>
        </div>
      ) : (
        <div className="cart-layout ios-app-open">
          <div className="card table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Size</th>
                  <th>Price</th>
                  <th style={{ textAlign: 'center' }}>Qty</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item) => (
                  <tr key={`${item.productId}-${item.size}`}>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.size}</td>
                    <td>₹{Number(item.price || 0).toLocaleString('en-IN')}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                        }}
                      >
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '2px 8px' }}
                          onClick={() => onUpdateQty(item.productId, item.size, item.quantity - 1)}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '18px', textAlign: 'center' }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '2px 8px' }}
                          onClick={() => onUpdateQty(item.productId, item.size, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      ₹{(Number(item.price || 0) * item.quantity).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onRemove(item.productId, item.size)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#b91c1c',
                          cursor: 'pointer',
                          fontSize: '13px',
                          fontWeight: 500,
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
              Order Summary
            </h3>
            <div style={{ display: 'grid', gap: '10px', fontSize: '14px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Shipping</span>
                <span style={{ color: '#166534', fontWeight: 500 }}>Free</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '12px',
                  fontWeight: 700,
                  fontSize: '16px',
                }}
              >
                <span>Total</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary action-fx-btn"
              style={{ width: '100%' }}
              disabled={checkingOut}
              onClick={handleProceed}
            >
              {checkingOut ? 'Placing order...' : `Place Order · ₹${subtotal.toLocaleString('en-IN')}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ChatWithUsPage({ user }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'support',
      text: `Hi ${user?.username || 'there'}! Welcome to LOOMHOUSE Support. How can we help you with sizing, orders, or fabrics today?`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const chatBoxRef = useRef(null);

  useEffect(() => {
    const box = chatBoxRef.current;
    if (box) {
      box.scrollTo({
        top: box.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const quickTopics = [
    'Track my order',
    'Size & fit guide',
    'Return / exchange policy',
    'Fabric & wash care',
  ];

  const getAutoReply = (text) => {
    const q = text.toLowerCase();
    if (q.includes('order') || q.includes('track')) {
      return 'You can check live fulfillment status anytime in the "My Orders" tab at the top. Orders are dispatched within 24–48 hours.';
    }
    if (q.includes('size') || q.includes('fit')) {
      return 'Our garments follow standard Indian regular-fit sizing (XS, S, M, L, XL, XXL). If you prefer a relaxed drape, we recommend sizing up.';
    }
    if (q.includes('return') || q.includes('exchange')) {
      return 'We offer hassle-free 7-day exchanges and returns for unworn items with original tags intact.';
    }
    if (q.includes('fabric') || q.includes('wash') || q.includes('care')) {
      return 'Most LOOMHOUSE essentials are crafted from 100% breathable combed cotton. Machine wash cold and dry in shade for best longevity.';
    }
    return 'Thanks for reaching out! A LOOMHOUSE support specialist has noted your message and will follow up shortly. You can also reach us at support@loomhouse.in.';
  };

  const sendMessage = (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { id: Date.now(), sender: 'user', text: trimmed, time: now }]);
    setInput('');

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'support',
          text: getAutoReply(trimmed),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 400);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Chat with Us</h1>
          <p className="page-subtitle">Instant assistance from the LOOMHOUSE team</p>
        </div>
      </div>

      <div className="card ios-app-open" style={{ maxWidth: '720px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {quickTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              className="filter-pill"
              style={{ fontSize: '12.5px', padding: '6px 14px' }}
              onClick={() => sendMessage(topic)}
            >
              {topic}
            </button>
          ))}
        </div>

        <div
          ref={chatBoxRef}
          style={{
            height: '320px',
            overflowY: 'auto',
            backgroundColor: '#f8f7f4',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            return (
              <div
                key={m.id}
                className="ios-sheet-pop"
                style={{
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  backgroundColor: isUser ? 'var(--green-dark, #1f4d3a)' : '#ffffff',
                  color: isUser ? '#ffffff' : 'var(--text-primary, #161817)',
                  border: isUser ? 'none' : '1px solid var(--border-color, #e5e7eb)',
                  borderRadius: '14px',
                  padding: '10px 14px',
                  fontSize: '13.5px',
                  lineHeight: 1.45,
                }}
              >
                <div>{m.text}</div>
                <div style={{ fontSize: '10.5px', opacity: 0.7, marginTop: '4px', textAlign: 'right' }}>
                  {m.time}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Type your question about orders, sizes, or products..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ flex: 1, minWidth: 0 }}
          />
          <button type="submit" className="btn-primary action-fx-btn">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}