import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api';
import { CartNavIcon, OrdersNavIcon } from '../components/Navigationbar';

const DEFAULT_CATEGORIES = ['All', 'T-Shirts', 'Shirts', 'Winterwear', 'Bottomwear', 'Ethnic'];

const BASIC_COLORS = [
  { name: 'Aqua', hex: '#4dd4dc' },
  { name: 'Black', hex: '#1c1e1d' },
  { name: 'White', hex: '#ffffff', border: '#d6d1c7' },
  { name: 'Navy', hex: '#1e325c' },
  { name: 'Forest Green', hex: '#285943' },
  { name: 'Maroon', hex: '#7a2330' },
  { name: 'Sand Beige', hex: '#e9dfd1' },
];

const MEASUREMENT_ROWS = [
  { size: 'XS', chestIn: '36"', shoulderIn: '16"', lengthIn: '25.5"', sleeveIn: '7.5"', chestCm: '91 cm', shoulderCm: '40.5 cm', lengthCm: '65 cm', sleeveCm: '19 cm' },
  { size: 'S', chestIn: '38"', shoulderIn: '17"', lengthIn: '26.5"', sleeveIn: '8"', chestCm: '96.5 cm', shoulderCm: '43 cm', lengthCm: '67.5 cm', sleeveCm: '20.5 cm' },
  { size: 'M', chestIn: '40"', shoulderIn: '18"', lengthIn: '27.5"', sleeveIn: '8.5"', chestCm: '101.5 cm', shoulderCm: '45.5 cm', lengthCm: '70 cm', sleeveCm: '21.5 cm' },
  { size: 'L', chestIn: '42"', shoulderIn: '19"', lengthIn: '28.5"', sleeveIn: '9"', chestCm: '106.5 cm', shoulderCm: '48 cm', lengthCm: '72.5 cm', sleeveCm: '23 cm' },
  { size: 'XL', chestIn: '44"', shoulderIn: '20"', lengthIn: '29.5"', sleeveIn: '9.5"', chestCm: '112 cm', shoulderCm: '51 cm', lengthCm: '75 cm', sleeveCm: '24 cm' },
  { size: 'XXL', chestIn: '46"', shoulderIn: '21"', lengthIn: '30.5"', sleeveIn: '10"', chestCm: '117 cm', shoulderCm: '53.5 cm', lengthCm: '77.5 cm', sleeveCm: '25.5 cm' },
];

const getInitialProductId = () => {
  const match = window.location.hash.match(/^#products\/([^/]+)$/);
  return match ? match[1] : null;
};

function ShirtIcon({ size = 46, fillColor = 'none' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fillColor}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z" />
    </svg>
  );
}

function CheckIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export default function ProductsPage({
  user,
  products,
  loading,
  resetTrigger,
  onPlaceOrder,
  onAddToCart,
  onGoToCart,
}) {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProductId, setSelectedProductId] = useState(getInitialProductId);
  const [tapOrigin, setTapOrigin] = useState({ x: '50%', y: '30%' });
  const [selectedColor, setSelectedColor] = useState(BASIC_COLORS[0].name);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [measureUnit, setMeasureUnit] = useState('in');
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccessPulse, setOrderSuccessPulse] = useState(false);
  const [cartSuccessPulse, setCartSuccessPulse] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [addedMsg, setAddedMsg] = useState('');

  useEffect(() => {
    apiRequest('/products/categories')
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const names = rows.map((c) => c.name).filter(Boolean);
          setCategories(['All', ...Array.from(new Set(names))]);
        }
      })
      .catch(() => {
        const prodCats = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
        if (prodCats.length > 0) setCategories(['All', ...prodCats]);
      });
  }, [products]);

  useEffect(() => {
    if (resetTrigger > 0) {
      setSelectedProductId(null);
      setOrderError('');
      setAddedMsg('');
    }
  }, [resetTrigger]);

  useEffect(() => {
    const syncFromLocation = (event) => {
      const stateProductId = event?.state?.productId;
      const hashProductId = getInitialProductId();
      const resolvedId = stateProductId || hashProductId || null;
      setSelectedProductId(resolvedId);
      setOrderError('');
      setAddedMsg('');
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  const selectedProduct = products.find((p) => String(p.id) === String(selectedProductId));

  useEffect(() => {
    if (selectedProduct && !selectedSize) {
      const firstAvailable = selectedProduct.sizes.find((s) => s.available > 0);
      if (firstAvailable) {
        setSelectedSize(firstAvailable.size);
      }
    }
  }, [selectedProduct, selectedSize]);

  const getTotalStock = (product) =>
    product.sizes.reduce((sum, s) => sum + s.available, 0);

  const renderStockBadge = (count) => {
    if (count === 0) return <span className="badge badge-red">Out of stock</span>;
    if (count <= 10) return <span className="badge badge-amber">Low stock</span>;
    return <span className="badge badge-green">In stock</span>;
  };

  const filteredProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((item) => item.category === selectedCategory);

  const handleSelectProduct = (product, event) => {
    if (event?.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      const centerX = Math.round(rect.left + rect.width / 2);
      const centerY = Math.min(
        Math.max(Math.round(rect.top + rect.height / 2), 140),
        Math.round(window.innerHeight * 0.72)
      );
      setTapOrigin({ x: `${centerX}px`, y: `${centerY}px` });
    } else {
      setTapOrigin({ x: '50%', y: '30%' });
    }

    // Snap scroll to top immediately so the iOS inside-out expansion plays at full visibility
    window.scrollTo(0, 0);

    setSelectedProductId(product.id);
    const firstAvailable = product.sizes.find((s) => s.available > 0);
    setSelectedSize(firstAvailable ? firstAvailable.size : '');
    setSelectedColor(BASIC_COLORS[0].name);
    setQuantity(1);
    setOrderError('');
    setAddedMsg('');
    setCartSuccessPulse(false);
    setOrderSuccessPulse(false);
    window.history.pushState(
      { tab: 'products', productId: product.id },
      '',
      `#products/${product.id}`
    );
  };

  const handleBackToCatalog = () => {
    window.scrollTo(0, 0);
    if (window.location.hash.startsWith('#products/')) {
      window.history.back();
    } else {
      setSelectedProductId(null);
      window.history.replaceState({ tab: 'products' }, '', '#products');
    }
  };

  const handleAddToCartClick = () => {
    if (!selectedProduct || !selectedSize) return;
    setOrderError('');
    if (onAddToCart) {
      onAddToCart(selectedProduct, selectedSize, Number(quantity || 1));
    }
    setCartSuccessPulse(true);
    setAddedMsg(
      `Added ${quantity} × ${selectedProduct.name} (${selectedColor}, ${selectedSize}) to My Cart!`
    );
    setTimeout(() => setCartSuccessPulse(false), 1400);
  };

  const handleOrderSubmit = async () => {
    if (!selectedProduct || !selectedSize) return;
    setOrderError('');

    try {
      setSubmitting(true);
      setOrderSuccessPulse(true);
      await onPlaceOrder({
        productId: selectedProduct.id,
        size: selectedSize,
        quantity: Number(quantity),
      });
      setSelectedProductId(null);
    } catch (err) {
      setOrderError(err.message);
      setOrderSuccessPulse(false);
    } finally {
      setSubmitting(false);
    }
  };

  // VIEW 1: Product Detail (Identical iOS Inside-Out App Expansion for ALL products)
  if (selectedProduct) {
    const activeSizeObj = selectedProduct.sizes.find((s) => s.size === selectedSize);
    const maxAllowed = activeSizeObj ? activeSizeObj.available : 1;
    const activeColorObj = BASIC_COLORS.find((c) => c.name === selectedColor) || BASIC_COLORS[0];
    const totalPrice = Number(selectedProduct.price) * Number(quantity || 1);

    return (
      <div
        key={`detail-${selectedProduct.id}`}
        className="ios-app-open"
        style={{ '--origin-x': tapOrigin.x, '--origin-y': tapOrigin.y }}
      >
        <div className="page-header">
          <div>
            <h1 className="page-title">{selectedProduct.name}</h1>
            <p className="page-subtitle">
              SKU {selectedProduct.sku} · {selectedProduct.category}
            </p>
          </div>
          <button className="btn-secondary" onClick={handleBackToCatalog}>
            Back
          </button>
        </div>

        <div className="product-detail-layout">
          <div className="card product-showcase-card">
            <div className="product-showcase-stage">
              <span key={selectedColor} className="color-corner-pill ios-sheet-pop">
                {selectedColor}
              </span>

              {selectedProduct.image_url ? (
                <img
                  src={selectedProduct.image_url}
                  alt={selectedProduct.name}
                  className="product-showcase-img"
                />
              ) : (
                <div style={{ color: '#1b3a2d', filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.14))' }}>
                  <ShirtIcon size={170} fillColor={activeColorObj.hex} />
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="detail-price-row">
              <div>
                <div className="detail-price">
                  ₹{Number(selectedProduct.price).toLocaleString('en-IN')}
                </div>
                <div className="detail-tax-note">Inclusive of taxes</div>
              </div>

              <div className="detail-meta-pills">
                {selectedProduct.fabric && (
                  <span className="meta-pill">
                    Fabric <strong>{selectedProduct.fabric}</strong>
                  </span>
                )}
                {selectedProduct.fit && (
                  <span className="meta-pill">
                    Fit <strong>{selectedProduct.fit}</strong>
                  </span>
                )}
              </div>
            </div>

            <p className="detail-description">
              {selectedProduct.description ||
                'An everyday essential cut from soft, breathable combed fabric with double-stitched hems and a relaxed regular fit that holds its shape wash after wash.'}
            </p>

            <div className="detail-section">
              <div className="detail-section-header">
                <span className="detail-label">Colour</span>
                <span className="detail-selected-value">{selectedColor}</span>
              </div>

              <div className="color-swatch-row">
                {BASIC_COLORS.map((color) => {
                  const isSelected = selectedColor === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      title={color.name}
                      aria-label={color.name}
                      className={`color-swatch ${isSelected ? 'selected' : ''}`}
                      style={{
                        backgroundColor: color.hex,
                        borderColor: color.border || color.hex,
                      }}
                      onClick={() => setSelectedColor(color.name)}
                    >
                      {isSelected && (
                        <span className="swatch-check-badge">
                          <CheckIcon size={10} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="detail-section size-qty-wrapper">
              <div className="size-selector-block">
                <div className="detail-section-header">
                  <span className="detail-label">Size &amp; Availability</span>
                  <span className="detail-selected-value">
                    {selectedSize
                      ? `${selectedSize} · ${activeSizeObj?.available || 0} left`
                      : 'Select a size'}
                  </span>
                </div>

                <div className="unified-size-grid">
                  {selectedProduct.sizes.map((s) => {
                    const outOfStock = s.available <= 0;
                    const isSelected = selectedSize === s.size;
                    return (
                      <button
                        key={s.size}
                        type="button"
                        disabled={outOfStock}
                        className={`size-stock-pill ${isSelected ? 'selected' : ''} ${
                          outOfStock ? 'out' : ''
                        }`}
                        onClick={() => {
                          setSelectedSize(s.size);
                          setQuantity(1);
                          setAddedMsg('');
                        }}
                      >
                        <span className="size-pill-code">{s.size}</span>
                        <span
                          className={`size-pill-stock ${
                            outOfStock
                              ? 'stock-out'
                              : s.available <= 10
                                ? 'stock-low'
                                : 'stock-ok'
                          }`}
                        >
                          {outOfStock ? 'Out of stock' : `${s.available} in stock`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="qty-stepper-block">
                <span className="detail-label" style={{ display: 'block', marginBottom: '10px' }}>
                  Quantity
                </span>
                <div className="qty-stepper">
                  <button
                    type="button"
                    disabled={!selectedSize || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, Number(q) - 1))}
                  >
                    −
                  </button>
                  <span>{String(quantity).padStart(2, '0')}</span>
                  <button
                    type="button"
                    disabled={!selectedSize || quantity >= maxAllowed}
                    onClick={() => setQuantity((q) => Math.min(maxAllowed, Number(q) + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="measurement-box">
              <div className="measurement-header">
                <span className="measurement-title">Measurement guide</span>
                <div className="unit-toggle">
                  <button
                    type="button"
                    className={measureUnit === 'in' ? 'active' : ''}
                    onClick={() => setMeasureUnit('in')}
                  >
                    Inches
                  </button>
                  <button
                    type="button"
                    className={measureUnit === 'cm' ? 'active' : ''}
                    onClick={() => setMeasureUnit('cm')}
                  >
                    cm
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="measurement-table">
                  <thead>
                    <tr>
                      <th>Size</th>
                      <th>Chest</th>
                      <th>Shoulder</th>
                      <th>Length</th>
                      <th>Sleeve</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MEASUREMENT_ROWS.map((row) => (
                      <tr
                        key={row.size}
                        className={selectedSize === row.size ? 'highlight-row' : ''}
                      >
                        <td style={{ fontWeight: 600 }}>{row.size}</td>
                        <td>{measureUnit === 'in' ? row.chestIn : row.chestCm}</td>
                        <td>{measureUnit === 'in' ? row.shoulderIn : row.shoulderCm}</td>
                        <td>{measureUnit === 'in' ? row.lengthIn : row.lengthCm}</td>
                        <td>{measureUnit === 'in' ? row.sleeveIn : row.sleeveCm}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {orderError && (
              <div
                className="ios-sheet-pop"
                style={{
                  background: '#f8e0da',
                  color: '#a63a24',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginTop: '14px',
                }}
              >
                {orderError}
              </div>
            )}

            {addedMsg && (
              <div className="added-banner ios-sheet-pop">
                <span>{addedMsg}</span>
                {onGoToCart && (
                  <button type="button" onClick={onGoToCart} className="added-banner-btn">
                    View My Cart →
                  </button>
                )}
              </div>
            )}

            <div className="detail-footer-bar">
              <div>
                <div className="detail-total-label">Total</div>
                <div className="detail-total-amount">
                  ₹{totalPrice.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="detail-action-buttons">
                <button
                  type="button"
                  className={`btn-secondary action-fx-btn ${cartSuccessPulse ? 'btn-pulse-success' : ''}`}
                  disabled={!selectedSize}
                  onClick={handleAddToCartClick}
                >
                  {cartSuccessPulse ? <CheckIcon size={16} /> : <CartNavIcon size={16} />}
                  <span>{cartSuccessPulse ? 'Added to My Cart' : 'Add to Cart'}</span>
                </button>

                <button
                  type="button"
                  className={`btn-primary action-fx-btn ${orderSuccessPulse ? 'btn-pulse-order' : ''}`}
                  disabled={!selectedSize || submitting}
                  onClick={handleOrderSubmit}
                >
                  <OrdersNavIcon size={16} />
                  <span>{submitting ? 'Placing Order...' : 'Place Order'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VIEW 2: Main Catalog Grid (Matches My Orders / My Cart / Chat with Us transition)
  return (
    <div key="catalog-view">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hi {user.username}!</h1>
          <p className="page-subtitle">Browse LOOMHOUSE products and place your order</p>
        </div>
      </div>

      <div className="filter-bar">
        {categories.map((category) => (
          <button
            key={category}
            className={`filter-pill ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading catalog...</p>
      ) : filteredProducts.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
          No products in {selectedCategory} yet.
        </p>
      ) : (
        <div key={selectedCategory} className="product-grid ios-sheet-pop">
          {filteredProducts.map((product) => {
            const totalStock = getTotalStock(product);
            return (
              <div
                key={product.id}
                className="product-card"
                onClick={(e) => handleSelectProduct(product, e)}
              >
                <div className="product-img-box">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="product-card-img"
                    />
                  ) : (
                    <ShirtIcon size={54} />
                  )}
                </div>

                <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px' }}>
                  {product.name}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: 'var(--text-muted)',
                    marginBottom: '12px',
                  }}
                >
                  <span>{product.category}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {renderStockBadge(totalStock)}
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {totalStock} left
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}