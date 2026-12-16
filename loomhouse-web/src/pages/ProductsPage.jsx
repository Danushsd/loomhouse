import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api';

const DEFAULT_CATEGORIES = ['All', 'T-Shirts', 'Shirts', 'Winterwear', 'Bottomwear', 'Ethnic'];

function ShirtIcon({ size = 46 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z" />
    </svg>
  );
}

export default function ProductsPage({ user, products, loading, onPlaceOrder, onAddToCart, onGoToCart }) {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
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

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleSelectProduct = (product) => {
    setSelectedProductId(product.id);
    const firstAvailable = product.sizes.find((s) => s.available > 0);
    setSelectedSize(firstAvailable ? firstAvailable.size : '');
    setQuantity(1);
    setOrderError('');
    setAddedMsg('');
  };

  const handleAddToCartClick = () => {
    if (!selectedProduct || !selectedSize) return;
    setOrderError('');
    if (onAddToCart) {
      onAddToCart(selectedProduct, selectedSize, Number(quantity || 1));
    }
    setAddedMsg(`Added ${quantity} × ${selectedProduct.name} (${selectedSize}) to Cart!`);
  };

  const handleOrderSubmit = async () => {
    if (!selectedProduct || !selectedSize) return;
    setOrderError('');

    try {
      setSubmitting(true);
      await onPlaceOrder({
        productId: selectedProduct.id,
        size: selectedSize,
        quantity: Number(quantity),
      });
      setSelectedProductId(null);
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // VIEW 1: Product Detail & Add to Cart / Order Placement Screen
  if (selectedProduct) {
    const activeSizeObj = selectedProduct.sizes.find((s) => s.size === selectedSize);
    const maxAllowed = activeSizeObj ? activeSizeObj.available : 1;

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">{selectedProduct.name}</h1>
            <p className="page-subtitle">
              SKU {selectedProduct.sku} · {selectedProduct.category}
            </p>
          </div>
          <button className="btn-secondary" onClick={() => setSelectedProductId(null)}>
            Back
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px' }}>
          <div
            style={{
              backgroundColor: 'var(--sage-light)',
              borderRadius: '16px',
              minHeight: '340px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--green-dark)',
              overflow: 'hidden',
            }}
          >
            {selectedProduct.image_url ? (
              <img
                src={selectedProduct.image_url}
                alt={selectedProduct.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <ShirtIcon size={96} />
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
              Product details
            </h3>

            <div style={{ display: 'grid', gap: '10px', fontSize: '13px', marginBottom: '22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Price</span>
                <span style={{ fontWeight: 600 }}>
                  ₹{selectedProduct.price.toLocaleString('en-IN')}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Colours</span>
                <span>{selectedProduct.colours}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Fabric</span>
                <span>{selectedProduct.fabric}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Fit</span>
                <span>{selectedProduct.fit}</span>
              </div>
              {selectedProduct.description && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Description</span>
                  <span style={{ textAlign: 'right' }}>{selectedProduct.description}</span>
                </div>
              )}
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px' }}>
              Stock by size
            </h4>
            <table className="data-table" style={{ marginBottom: '20px' }}>
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Available</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {selectedProduct.sizes.map((s) => (
                  <tr key={s.size}>
                    <td>{s.size}</td>
                    <td>{s.available}</td>
                    <td>{renderStockBadge(s.available)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {orderError && (
              <div
                style={{
                  background: '#f8e0da',
                  color: '#a63a24',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '14px',
                }}
              >
                {orderError}
              </div>
            )}

            {addedMsg && (
              <div
                style={{
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{addedMsg}</span>
                {onGoToCart && (
                  <button
                    type="button"
                    onClick={onGoToCart}
                    style={{
                      background: '#166534',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    View Cart →
                  </button>
                )}
              </div>
            )}

            <div
              style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: '18px',
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-end',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <label className="form-label">Select Size</label>
                <select
                  className="form-input"
                  style={{ width: '145px' }}
                  value={selectedSize}
                  onChange={(e) => {
                    setSelectedSize(e.target.value);
                    setQuantity(1);
                    setAddedMsg('');
                  }}
                >
                  <option value="">Choose size</option>
                  {selectedProduct.sizes
                    .filter((s) => s.available > 0)
                    .map((s) => (
                      <option key={s.size} value={s.size}>
                        {s.size} ({s.available} left)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="form-label">Quantity</label>
                <input
                  type="number"
                  min="1"
                  max={maxAllowed}
                  className="form-input"
                  style={{ width: '90px' }}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  disabled={!selectedSize}
                />
              </div>

              <button
                type="button"
                className="btn-secondary"
                disabled={!selectedSize}
                onClick={handleAddToCartClick}
              >
                Add to Cart
              </button>

              <button
                type="button"
                className="btn-primary"
                disabled={!selectedSize || submitting}
                onClick={handleOrderSubmit}
              >
                {submitting
                  ? 'Placing order...'
                  : `Place Order · ₹${(selectedProduct.price * Number(quantity || 1)).toLocaleString('en-IN')}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VIEW 2: Main Catalog Grid
  return (
    <div>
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
        <div className="product-grid">
          {filteredProducts.map((product) => {
            const totalStock = getTotalStock(product);
            return (
              <div
                key={product.id}
                className="product-card"
                onClick={() => handleSelectProduct(product)}
              >
                <div className="product-img-box" style={{ overflow: 'hidden' }}>
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <ShirtIcon size={48} />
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
                    ₹{product.price.toLocaleString('en-IN')}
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