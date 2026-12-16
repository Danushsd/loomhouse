import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Warehouse,
  Users,
  BarChart3,
  Settings,
  Search,
  LogOut,
  Plus,
  ArrowLeft,
  Shirt,
} from 'lucide-react';
import { apiRequest } from './api';

const STATUS_BADGE = {
  Pending: 'badge-amber',
  Processing: 'badge-blue',
  Packed: 'badge-blue',
  Shipped: 'badge-blue',
  Delivered: 'badge-green',
  Cancelled: 'badge-red',
  'In stock': 'badge-green',
  'Low stock': 'badge-amber',
  'Out of stock': 'badge-red',
  Active: 'badge-green',
  Draft: 'badge-gray',
  'On leave': 'badge-amber',
};

const ORDER_STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const STAFF_ROLES = ['Admin', 'Order staff', 'Warehouse', 'Support'];
const MODULE_KEYS = [
  'dashboard',
  'products',
  'categories',
  'orders',
  'inventory',
  'employees',
  'reports',
  'settings',
];

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('loomhouse_admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('loomhouse_admin_token');
    localStorage.removeItem('loomhouse_admin_user');
    setUser(null);
  };

  if (!user) {
    return (
      <LoginScreen
        onLoginSuccess={(u, token) => {
          localStorage.setItem('loomhouse_admin_token', token);
          localStorage.setItem('loomhouse_admin_user', JSON.stringify(u));
          setUser(u);
        }}
      />
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Prices', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'inventory', label: 'Inventory & Stock', icon: Warehouse },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'reports', label: 'Sales & Revenue', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const initials = (user.username || 'OW')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="app-shell">
      {/* Left Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="brand-logo">
            <span className="brand-bars">
              <span />
              <span />
            </span>
            <span>LOOMHOUSE</span>
          </div>
          <div className="sidebar-sub">Owner Operations Portal</div>

          <nav className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button className="nav-item" onClick={handleLogout}>
          <LogOut size={17} />
          <span>Log out</span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="search-box">
            <Search size={16} color="#6b7280" />
            <input
              type="text"
              placeholder="Search products, orders, customers..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
          </div>

          <div className="owner-chip">
            <div className="avatar-circle">{initials}</div>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{user.username}</div>
              <div style={{ fontSize: '11.5px', color: '#6b7280' }}>{user.role}</div>
            </div>
          </div>
        </header>

        <main className="content-body">
          {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'products' && <ProductsView search={globalSearch} />}
          {activeTab === 'categories' && <CategoriesView />}
          {activeTab === 'orders' && <OrdersView search={globalSearch} />}
          {activeTab === 'inventory' && <InventoryView search={globalSearch} />}
          {activeTab === 'employees' && <EmployeesView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'settings' && <SettingsView user={user} />}
        </main>
      </div>
    </div>
  );
}

/* ============================================================
   LOGIN SCREEN
   ============================================================ */
function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!data.user || data.user.role === 'Customer') {
        throw new Error('This portal is for Owner & Staff accounts only.');
      }
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand-logo" style={{ marginBottom: 8 }}>
          <span className="brand-bars">
            <span />
            <span />
          </span>
          <span>LOOMHOUSE</span>
        </div>
        <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 22 }}>
          Sign in to your Owner or Staff account
        </p>

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-input"
            placeholder="owner@loomhouse.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            type="password"
            className="form-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in as Owner / Admin'}
        </button>
      </form>
    </div>
  );
}

/* ============================================================
1. DASHBOARD VIEW
   ============================================================ */
function DashboardView({ onNavigate }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/admin/dashboard').then(setData).catch(console.error);
  }, []);

  if (!data) return <p>Loading live dashboard metrics...</p>;

  const { kpis, dailySales, topSellers, recentOrders } = data;
  const maxRev = Math.max(...dailySales.map((d) => d.revenue), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live overview of Loomhouse customer orders, revenue, and stock</p>
        </div>
        <button className="btn-primary" onClick={() => onNavigate('products')}>
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Sales today</div>
          <div className="kpi-value">₹{kpis.salesToday.toLocaleString('en-IN')}</div>
          <div className="kpi-note">Live from customer checkouts</div>
        </div>
        <div className="card">
          <div className="kpi-label">New orders today</div>
          <div className="kpi-value">{kpis.newOrders}</div>
          <div className="kpi-note warn">{kpis.pendingOrders} pending fulfillment</div>
        </div>
        <div className="card">
          <div className="kpi-label">Active products</div>
          <div className="kpi-value">{kpis.totalProducts}</div>
          <div className="kpi-note">{kpis.totalCategories} categories</div>
        </div>
        <div className="card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('inventory')}>
          <div className="kpi-label">Low stock sizes</div>
          <div className="kpi-value">{kpis.lowStock}</div>
          <div className="kpi-note warn">View inventory →</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Sales, last 7 days</h3>
          <p style={{ fontSize: 12.5, color: '#6b7280' }}>Daily revenue (₹)</p>
          <div className="bar-chart">
            {dailySales.map((d, i) => (
              <div className="bar-col" key={i}>
                <span style={{ fontSize: 11, color: '#4b5563' }}>₹{d.revenue}</span>
                <div
                  className="bar-fill"
                  style={{ height: `${Math.max(8, (d.revenue / maxRev) * 120)}px` }}
                />
                <span className="bar-label">{d.day_label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Top sellers</h3>
            <button className="link-btn" onClick={() => onNavigate('reports')}>
              Full report
            </button>
          </div>
          {topSellers.length === 0 ? (
            <p style={{ fontSize: 13, color: '#6b7280' }}>No orders placed yet.</p>
          ) : (
            topSellers.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '9px 0',
                  borderBottom: idx < topSellers.length - 1 ? '1px solid #f3f4f6' : 'none',
                  fontSize: 13.5,
                }}
              >
                <span style={{ fontWeight: 500 }}>{item.product_name}</span>
                <span style={{ color: '#6b7280', fontWeight: 600 }}>{item.sold_count} sold</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="table-wrap">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Recent customer orders</h3>
          <button className="link-btn" onClick={() => onNavigate('orders')}>
            View all orders
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.map((o) => (
              <tr key={o.id}>
                <td style={{ fontWeight: 600 }}>{o.order_number}</td>
                <td>{o.customer_name}</td>
                <td>{o.item_count} items</td>
                <td style={{ fontWeight: 600 }}>₹{o.total_amount.toLocaleString('en-IN')}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[o.status] || 'badge-gray'}`}>{o.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
2. PRODUCTS & PRICE UPDATES VIEW (WITH DYNAMIC CATEGORIES + IMAGE DROPZONE)
   ============================================================ */
function ProductsView({ search }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState('All');
  const [editingProduct, setEditingProduct] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(null);

  const loadData = () => {
    Promise.all([
      apiRequest('/admin/products'),
      apiRequest('/admin/categories').catch(() => ({ categories: [] })),
    ])
      .then(([prodRes, catRes]) => {
        setProducts(prodRes.products || []);
        setCategories(catRes.categories || []);
      })
      .catch(console.error);
  };

  useEffect(loadData, []);

  const dynamicTabs = [
    'All',
    ...(categories.length > 0
      ? categories.map((c) => c.name)
      : ['T-Shirts', 'Shirts', 'Winterwear', 'Bottomwear', 'Ethnic']),
    'Low stock',
  ];

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'All') return true;
    if (filter === 'Low stock') return p.stockStatus !== 'In stock';
    return p.category === filter;
  });

  const handleDelete = async () => {
    await apiRequest(`/admin/products/${deletingProduct.id}`, { method: 'DELETE' });
    setDeletingProduct(null);
    loadData();
  };

  if (isAdding || editingProduct) {
    return (
      <ProductForm
        product={editingProduct}
        categories={categories}
        onCancel={() => {
          setIsAdding(false);
          setEditingProduct(null);
        }}
        onSaved={() => {
          setIsAdding(false);
          setEditingProduct(null);
          loadData();
        }}
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products & Price Updates</h1>
          <p className="page-subtitle">{products.length} products synced with the customer storefront</p>
        </div>
        <button className="btn-primary" onClick={() => setIsAdding(true)}>
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="tabs-row">
        {dynamicTabs.map((tab) => (
          <button
            key={tab}
            className={`tab-pill ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Category</th>
              <th>Price (₹)</th>
              <th>Total Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td style={{ color: '#6b7280', fontWeight: 500 }}>{p.sku}</td>
                <td style={{ fontWeight: 600 }}>{p.name}</td>
                <td>{p.category}</td>
                <td style={{ fontWeight: 700 }}>₹{p.price.toLocaleString('en-IN')}</td>
                <td>{p.stock}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[p.stockStatus]}`}>{p.stockStatus}</span>
                </td>
                <td>
                  <button className="link-btn" onClick={() => setEditingProduct(p)}>
                    Edit Price / Details
                  </button>
                  <button className="link-btn danger" onClick={() => setDeletingProduct(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {deletingProduct && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 className="modal-title">Delete this product?</h3>
            <p style={{ fontSize: 14, color: '#4b5563' }}>
              <strong>{deletingProduct.name}</strong> will be removed from the store.
            </p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setDeletingProduct(null)}>
                Cancel
              </button>
              <button className="btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductForm({ product, categories, onCancel, onSaved }) {
  const isEdit = Boolean(product);
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const categoryOptions =
    categories && categories.length > 0
      ? categories.map((c) => c.name)
      : ['T-Shirts', 'Shirts', 'Winterwear', 'Bottomwear', 'Ethnic'];

  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || categoryOptions[0] || 'T-Shirts');
  const [sku, setSku] = useState(product?.sku || '');
  const [price, setPrice] = useState(product?.price ?? 0);
  const [stock, setStock] = useState(product?.stock ?? 0);
  const [sizes, setSizes] = useState(
    product?.sizes?.length ? product.sizes.map((s) => s.size).join(', ') : 'S, M, L, XL'
  );
  const [colours, setColours] = useState(product?.colours || 'White, Black, Navy');
  const [description, setDescription] = useState(product?.description || '');
  const [imageUrl, setImageUrl] = useState(product?.image_url || '');
  const [saving, setSaving] = useState(false);

  const handleFileSelect = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        category,
        sku,
        price: Number(price),
        stock: Number(stock),
        sizes,
        colours,
        description,
        image_url: imageUrl,
      };
      if (isEdit) {
        await apiRequest(`/admin/products/${product.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit product' : 'Add product'}</h1>
          <p className="page-subtitle">Fill in the details to list a garment on Loomhouse</p>
        </div>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, alignItems: 'start' }}>
        {/* Left Card: Product Details */}
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Product details</h3>

          <div className="form-group">
            <label className="form-label">Product name</label>
            <input
              className="form-input"
              placeholder="e.g. Cotton Crew T-Shirt"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">SKU</label>
              <input
                className="form-input"
                placeholder="Auto generated"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Price (₹)</label>
              <input
                type="number"
                className="form-input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Stock quantity</label>
              <input
                type="number"
                className="form-input"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Sizes</label>
            <input className="form-input" value={sizes} onChange={(e) => setSizes(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">Colours</label>
            <input className="form-input" value={colours} onChange={(e) => setColours(e.target.value)} />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              rows={3}
              placeholder="Soft 100% cotton, regular fit."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        {/* Right Card: Drag & Drop Images Module */}
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Images</h3>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              height: 220,
              borderRadius: 12,
              border: dragActive ? '2px dashed #4f46e5' : '1.5px dashed #c7d2fe',
              background: dragActive ? '#eef2ff' : '#f5f7ff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              cursor: 'pointer',
              padding: 16,
              textAlign: 'center',
            }}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Preview"
                style={{ maxHeight: 185, maxWidth: '100%', borderRadius: 8, objectFit: 'contain' }}
              />
            ) : (
              <>
                <Shirt size={44} color="#4f46e5" strokeWidth={1.6} />
                <span style={{ color: '#4f46e5', fontWeight: 600, fontSize: 13.5 }}>
                  Drop images or browse
                </span>
                <span style={{ color: '#6b7280', fontSize: 12 }}>
                  PNG, JPG, or WEBP
                </span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFileSelect(e.target.files?.[0])}
            />
          </div>

          <div className="form-group" style={{ marginTop: 14, marginBottom: 0 }}>
            <label className="form-label">Or paste image URL</label>
            <input
              className="form-input"
              placeholder="https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="modal-actions" style={{ marginTop: 18 }}>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  );
}

/* ============================================================
3. CATEGORIES VIEW (WITH STATUS FIELD + EDIT & DELETE ACTIONS)
   ============================================================ */
function CategoriesView() {
  const [categories, setCategories] = useState([]);
  const [editingCat, setEditingCat] = useState(null); // null = closed, {} = new, obj = edit
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Active');

  const load = () => apiRequest('/admin/categories').then((d) => setCategories(d.categories || []));
  useEffect(() => { load(); }, []);

  const openModal = (cat = null) => {
    if (cat) {
      setEditingCat(cat);
      setName(cat.name || '');
      setDescription(cat.description || '');
      setStatus(cat.is_active ? 'Active' : 'Draft');
    } else {
      setEditingCat({});
      setName('');
      setDescription('');
      setStatus('Active');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name,
      description,
      is_active: status === 'Active',
    };
    if (editingCat?.id) {
      await apiRequest(`/admin/categories/${editingCat.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setEditingCat(null);
    load();
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    await apiRequest(`/admin/categories/${cat.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organise your Loomhouse catalogue</p>
        </div>
        <button className="btn-primary" onClick={() => openModal(null)}>
          <Plus size={16} /> Add category
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Products</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 600 }}>{c.name}</td>
                <td>{c.product_count}</td>
                <td>
                  <span className={`badge ${c.is_active ? 'badge-green' : 'badge-gray'}`}>
                    {c.is_active ? 'Active' : 'Draft'}
                  </span>
                </td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: 12.5 }}
                    onClick={() => openModal(c)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ padding: '4px 10px', fontSize: 12.5 }}
                    onClick={() => handleDelete(c)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingCat !== null && (
        <div className="modal-backdrop">
          <form className="modal-box" onSubmit={handleSave}>
            <h3 className="modal-title">Add / edit category</h3>
            <div className="form-group">
              <label className="form-label">Category name</label>
              <input
                className="form-input"
                placeholder="e.g. Sportswear"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="form-input"
                placeholder="Short description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setEditingCat(null)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================
4. ORDERS MONITORING, DETAIL PAGE & UPDATE STATUS RADIO MODAL
   ============================================================ */
function OrdersView({ search }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('Processing');
  const [statusNote, setStatusNote] = useState('');

  const loadOrders = () => apiRequest('/admin/orders').then((d) => setOrders(d.orders || []));
  useEffect(() => { loadOrders(); }, []);

  const openOrder = async (id) => {
    const detail = await apiRequest(`/admin/orders/${id}`);
    setSelectedOrder(detail);
    setNewStatus(ORDER_STATUSES.includes(detail.order.status) ? detail.order.status : 'Processing');
    setStatusNote(detail.order.status_note || '');
  };

  const updateStatus = async (e) => {
    e.preventDefault();
    await apiRequest(`/admin/orders/${selectedOrder.order.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus, status_note: statusNote }),
    });
    setStatusModalOpen(false);
    await openOrder(selectedOrder.order.id);
    loadOrders();
  };

  // Sub-view: Full Order Detail Screen (Items module + Order Status & Customer modules)
  if (selectedOrder) {
    const ord = selectedOrder.order;
    const items = selectedOrder.items || [];
    const subtotal = items.reduce((sum, it) => sum + Number(it.quantity) * Number(it.unit_price), 0);

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Order {ord.order_number}</h1>
            <p className="page-subtitle">Placed by {ord.customer_name}</p>
          </div>
          <button
            className="btn-secondary"
            onClick={() => {
              setSelectedOrder(null);
              loadOrders();
            }}
          >
            Back to orders
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, alignItems: 'start' }}>
          {/* Left Module: Items & Payment Breakdown */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Items</h3>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td style={{ fontWeight: 600 }}>{it.product_name}</td>
                      <td>{it.size}</td>
                      <td>{it.quantity}</td>
                      <td style={{ fontWeight: 600 }}>
                        ₹{(Number(it.quantity) * Number(it.unit_price)).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'grid', gap: 8, fontSize: 13.5, borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Shipping</span>
                <span>Free</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, borderTop: '1px solid #e5e7eb', paddingTop: 8 }}>
                <span>Total (Paid)</span>
                <span>₹{Number(ord.total_amount || subtotal).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: 2 Stacked Modules (Order Status + Customer Info) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Module 1: Order Status Card */}
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Order status</h3>
              <span className={`badge ${STATUS_BADGE[ord.status] || 'badge-gray'}`}>{ord.status}</span>

              <div style={{ display: 'grid', gap: 10, fontSize: 13.5, marginTop: 14, marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Placed</span>
                  <span>{ord.created_at ? new Date(ord.created_at).toLocaleString('en-IN') : '—'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Assigned to</span>
                  <span>{ord.assigned_to || 'Unassigned'}</span>
                </div>
                {ord.status_note && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span style={{ color: '#6b7280' }}>Note</span>
                    <span style={{ textAlign: 'right' }}>{ord.status_note}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setStatusModalOpen(true)}
              >
                Update status
              </button>
            </div>

            {/* Module 2: Customer Card */}
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Customer</h3>
              <div style={{ display: 'grid', gap: 10, fontSize: 13.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Name</span>
                  <span style={{ fontWeight: 600 }}>{ord.customer_name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Phone</span>
                  <span>{ord.customer_phone || '—'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>City</span>
                  <span>{ord.city || 'Chennai'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>Orders so far</span>
                  <span style={{ fontWeight: 600 }}>{ord.customer_orders_count || 1}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal: Update Order Status with Radio Buttons */}
        {statusModalOpen && (
          <div className="modal-backdrop">
            <form className="modal-box" style={{ maxWidth: 440 }} onSubmit={updateStatus}>
              <h3 className="modal-title">Update order {ord.order_number}</h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {ORDER_STATUSES.map((st) => (
                  <label
                    key={st}
                    onClick={() => setNewStatus(st)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: newStatus === st ? '1.5px solid #4f46e5' : '1px solid #e5e7eb',
                      background: newStatus === st ? '#f5f7ff' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: 13.5,
                      fontWeight: 500,
                    }}
                  >
                    <input
                      type="radio"
                      name="orderStatus"
                      checked={newStatus === st}
                      onChange={() => setNewStatus(st)}
                    />
                    <span>{st}</span>
                  </label>
                ))}
              </div>

              <div className="form-group">
                <label className="form-label">Note (optional)</label>
                <input
                  className="form-input"
                  placeholder="Add a note for the team"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setStatusModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save status
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  const filtered = orders.filter((o) => {
    const matchText =
      o.order_number.toLowerCase().includes(search.toLowerCase()) ||
      (o.customer_name || '').toLowerCase().includes(search.toLowerCase());
    if (!matchText) return false;
    return statusFilter === 'All' || o.status === statusFilter;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Orders</h1>
          <p className="page-subtitle">Monitor incoming orders and update fulfillment status</p>
        </div>
      </div>

      <div className="tabs-row">
        {['All', 'Pending', ...ORDER_STATUSES].map((st) => (
          <button
            key={st}
            className={`tab-pill ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} onClick={() => openOrder(o.id)} style={{ cursor: 'pointer' }}>
                <td style={{ fontWeight: 600 }}>{o.order_number}</td>
                <td>{o.customer_name}</td>
                <td>{o.item_count} items</td>
                <td style={{ fontWeight: 600 }}>₹{o.total_amount.toLocaleString('en-IN')}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[o.status] || 'badge-gray'}`}>{o.status}</span>
                </td>
                <td>
                  <button
                    className="link-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      openOrder(o.id);
                    }}
                  >
                    Inspect / Update
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
5. INVENTORY & STOCK UPDATES VIEW
   ============================================================ */
function InventoryView({ search }) {
  const [data, setData] = useState({ summary: { totalUnits: 0, lowStock: 0, outOfStock: 0 }, inventory: [] });
  const [adjustItem, setAdjustItem] = useState(null);
  const [delta, setDelta] = useState(10);
  const [reason, setReason] = useState('New supplier delivery');

  const load = () => apiRequest('/admin/inventory').then(setData);
  useEffect(() => { load(); }, []);

  const handleAdjust = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({
        size_id: adjustItem.size_id,
        change_amount: Number(delta),
        reason,
      }),
    });
    setAdjustItem(null);
    load();
  };

  const items = data.inventory.filter(
    (r) =>
      r.product_name.toLowerCase().includes(search.toLowerCase()) ||
      r.full_sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory & Stock Updates</h1>
          <p className="page-subtitle">Real-time size-level stock synced with customer checkouts</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total units on hand</div>
          <div className="kpi-value">{data.summary.totalUnits.toLocaleString('en-IN')}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Low stock sizes</div>
          <div className="kpi-value">{data.summary.lowStock}</div>
          <div className="kpi-note warn">Needs restock</div>
        </div>
        <div className="card">
          <div className="kpi-label">Out of stock sizes</div>
          <div className="kpi-value">{data.summary.outOfStock}</div>
          <div className="kpi-note warn">Unavailable to customers</div>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Size</th>
              <th>On hand</th>
              <th>Reorder at</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.size_id}>
                <td style={{ fontWeight: 500, color: '#6b7280' }}>{r.full_sku}</td>
                <td style={{ fontWeight: 600 }}>{r.product_name}</td>
                <td>{r.size}</td>
                <td style={{ fontWeight: 700 }}>{r.available}</td>
                <td>{r.reorder_at}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status}</span>
                </td>
                <td>
                  <button
                    className="link-btn"
                    onClick={() => {
                      setAdjustItem(r);
                      setDelta(10);
                    }}
                  >
                    Adjust stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adjustItem && (
        <div className="modal-backdrop">
          <form className="modal-box" onSubmit={handleAdjust}>
            <h3 className="modal-title">Adjust stock</h3>
            <p style={{ fontSize: 13.5, color: '#6b7280', marginBottom: 14 }}>
              <strong>{adjustItem.product_name}</strong> · Size <strong>{adjustItem.size}</strong> (Current: {adjustItem.available})
            </p>
            <div className="form-group">
              <label className="form-label">Add / remove units (use negative to subtract)</label>
              <input type="number" className="form-input" value={delta} onChange={(e) => setDelta(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Reason</label>
              <input className="form-input" value={reason} onChange={(e) => setReason(e.target.value)} required />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setAdjustItem(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Update stock</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================
6. EMPLOYEES VIEW (WITH + ADD EMPLOYEE MODAL)
   ============================================================ */
function EmployeesView() {
  const [employees, setEmployees] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Order staff');
  const [permissions, setPermissions] = useState({
    dashboard: true,
    products: false,
    categories: false,
    orders: true,
    inventory: true,
    employees: false,
    reports: false,
    settings: false,
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiRequest('/admin/employees').then((d) => setEmployees(d.employees || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/employees', {
        method: 'POST',
        body: JSON.stringify({ username, email, phone, password, role, permissions }),
      });
      setUsername('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRole('Order staff');
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees & Access</h1>
          <p className="page-subtitle">{employees.length} team members</p>
        </div>
        <button className="btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Add employee
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id}>
                <td style={{ fontWeight: 600 }}>{e.username}</td>
                <td>{e.email}</td>
                <td>{e.role}</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[e.staff_status] || 'badge-green'}`}>
                    {e.staff_status || 'Active'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <form className="modal-box" style={{ maxWidth: 480 }} onSubmit={handleAddEmployee}>
            <h3 className="modal-title">Add employee</h3>

            <div className="form-group">
              <label className="form-label">Full name</label>
              <input
                className="form-input"
                placeholder="e.g. Priya S"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="priya@loomhouse.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  className="form-input"
                  placeholder="+91 90000 00000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Temporary password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)}>
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Module access</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 6 }}>
                {MODULE_KEYS.map((mk) => (
                  <label key={mk} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, textTransform: 'capitalize' }}>
                    <input
                      type="checkbox"
                      checked={role === 'Admin' || Boolean(permissions[mk])}
                      disabled={role === 'Admin'}
                      onChange={(e) =>
                        setPermissions((prev) => ({ ...prev, [mk]: e.target.checked }))
                      }
                    />
                    <span>{mk}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Adding...' : 'Add employee'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================
7. SALES & REVENUE REPORTS VIEW
   ============================================================ */
function ReportsView() {
  const [period, setPeriod] = useState('month');
  const [report, setReport] = useState(null);

  useEffect(() => {
    apiRequest(`/admin/reports/sales?period=${period}`).then(setReport);
  }, [period]);

  if (!report) return <p>Loading revenue report...</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sales & Revenue Reports</h1>
          <p className="page-subtitle">Track total revenue, order volume, and category performance</p>
        </div>
      </div>

      <div className="tabs-row">
        {[
          { id: 'today', label: 'Today' },
          { id: 'week', label: 'This week' },
          { id: 'month', label: 'This month' },
          { id: 'year', label: 'This year' },
        ].map((t) => (
          <button
            key={t.id}
            className={`tab-pill ${period === t.id ? 'active' : ''}`}
            onClick={() => setPeriod(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Revenue</div>
          <div className="kpi-value">₹{report.kpis.revenue.toLocaleString('en-IN')}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Orders</div>
          <div className="kpi-value">{report.kpis.orders}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Avg. order value</div>
          <div className="kpi-value">₹{report.kpis.avgOrderValue.toLocaleString('en-IN')}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Cancelled / Returns</div>
          <div className="kpi-value">{report.kpis.returns}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Sales by category</h3>
        {report.byCategory.map((c, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
            <span style={{ fontWeight: 500 }}>{c.category}</span>
            <span style={{ fontWeight: 700 }}>₹{c.revenue.toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
8. SETTINGS VIEW
   ============================================================ */
function SettingsView({ user }) {
  const [settings, setSettings] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    apiRequest('/admin/settings').then((d) => setSettings(d.settings));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    setSavedMsg('Store settings saved!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  if (!settings) return <p>Loading settings...</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Profile</h1>
          <p className="page-subtitle">Manage your owner account and Loomhouse store rules</p>
        </div>
      </div>

      <form className="card" style={{ maxWidth: 560 }} onSubmit={handleSave}>
        {savedMsg && (
          <div style={{ background: '#dcfce7', color: '#15803d', padding: 10, borderRadius: 8, marginBottom: 14, fontSize: 13 }}>
            {savedMsg}
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Owner Name</label>
          <input className="form-input" value={user.username} disabled />
        </div>
        <div className="form-group">
          <label className="form-label">Store Name</label>
          <input
            className="form-input"
            value={settings.store_name}
            onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
          />
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label">Low stock alert threshold</label>
            <input
              type="number"
              className="form-input"
              value={settings.low_stock_threshold}
              onChange={(e) => setSettings({ ...settings, low_stock_threshold: Number(e.target.value) })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Free shipping above (₹)</label>
            <input
              type="number"
              className="form-input"
              value={settings.free_shipping_above}
              onChange={(e) => setSettings({ ...settings, free_shipping_above: Number(e.target.value) })}
            />
          </div>
        </div>
        <button type="submit" className="btn-primary">Save changes</button>
      </form>
    </div>
  );
}