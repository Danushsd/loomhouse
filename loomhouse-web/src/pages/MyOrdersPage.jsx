import React, { useState, useEffect, useCallback } from 'react';

const FILTER_STATUSES = [
  'All',
  'Pending',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const TIMELINE_STEPS = ['Pending', 'Processing', 'Packed', 'Shipped', 'Delivered'];

const getOrderIdFromHash = () => {
  const match = window.location.hash.match(/^#orders\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// Extract price across any backend field naming convention (order, item, or matched product)
function resolveItemPrice(item, products = []) {
  const direct = Number(
    item?.price ??
      item?.unit_price ??
      item?.unitPrice ??
      item?.item_price ??
      item?.itemPrice ??
      item?.amount ??
      item?.product?.price ??
      0
  );
  if (direct > 0) return direct;

  const itemName = (
    item?.product_name ||
    item?.productName ||
    item?.name ||
    item?.title ||
    ''
  )
    .trim()
    .toLowerCase();

  if (itemName && Array.isArray(products) && products.length > 0) {
    const matched = products.find(
      (p) => (p.name || p.title || '').trim().toLowerCase() === itemName
    );
    if (matched && Number(matched.price) > 0) {
      return Number(matched.price);
    }
  }
  return 0;
}

// Normalize order items whether the API returns an `items` array or flat fields
function extractOrderDetails(order, products = []) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const firstItem = items[0] || {};

  const itemNames = items
    .map((it) => it.product_name || it.productName || it.name || it.title)
    .filter(Boolean);

  const primaryName =
    itemNames.length > 1
      ? `${itemNames[0]} + ${itemNames.length - 1} more`
      : itemNames[0] ||
        order?.product_name ||
        order?.productName ||
        order?.name ||
        'LOOMHOUSE Apparel';

  const size =
    items.length > 1
      ? items.map((it) => it.size).filter(Boolean).join(', ')
      : firstItem.size || order?.size || 'Standard';

  const totalQty =
    items.length > 0
      ? items.reduce((sum, it) => sum + Number(it.quantity ?? it.qty ?? 1), 0)
      : Number(order?.quantity ?? order?.qty ?? 1);

  const computedItemsTotal = items.reduce((sum, it) => {
    const qty = Number(it.quantity ?? it.qty ?? 1);
    const unit = resolveItemPrice(it, products);
    return sum + unit * qty;
  }, 0);

  const directOrderTotal = Number(
    order?.total_price ??
      order?.totalPrice ??
      order?.total_amount ??
      order?.totalAmount ??
      order?.grand_total ??
      order?.grandTotal ??
      order?.amount ??
      order?.total ??
      order?.price ??
      0
  );

  const fallbackSinglePrice =
    items.length === 0
      ? resolveItemPrice(order, products) * totalQty
      : 0;

  const totalPaid =
    directOrderTotal > 0
      ? directOrderTotal
      : computedItemsTotal > 0
        ? computedItemsTotal
        : fallbackSinglePrice;

  const displayCode =
    order?.order_number || order?.orderNumber || order?.code || `TL-${order?.id}`;

  return {
    items,
    primaryName,
    size,
    totalQty,
    totalPaid,
    displayCode,
  };
}

export default function MyOrdersPage({
  orders = [],
  products = [],
  onCancelOrder,
  resetTrigger = 0,
}) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedOrderId, setSelectedOrderId] = useState(getOrderIdFromHash);
  const [cancellingId, setCancellingId] = useState(null);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 860);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const normalizeStatus = (status) => {
    const raw = (status || 'Pending').trim();
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  };

  const filteredOrders = orders.filter((order) => {
    if (activeFilter === 'All') return true;
    return normalizeStatus(order.status).toLowerCase() === activeFilter.toLowerCase();
  });

  // Auto-select the URL-hashed order, or default to the first visible order
  const selectedOrder =
    (selectedOrderId !== null
      ? filteredOrders.find((o) => String(o.id) === String(selectedOrderId)) ||
        orders.find((o) => String(o.id) === String(selectedOrderId))
      : null) ||
    filteredOrders[0] ||
    null;

  // Sync with browser Back / Forward buttons
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash.startsWith('#orders')) {
        setSelectedOrderId(getOrderIdFromHash());
      }
    };
    syncFromHash();
    window.addEventListener('popstate', syncFromHash);
    return () => window.removeEventListener('popstate', syncFromHash);
  }, []);

  // Reset filter & selection when clicking "My Orders" in top navbar
  useEffect(() => {
    if (resetTrigger > 0) {
      setActiveFilter('All');
      setSelectedOrderId(null);
    }
  }, [resetTrigger]);

  const renderStatusBadge = (status) => {
    const normalized = normalizeStatus(status);
    const basePill = {
      display: 'inline-flex',
      alignItems: 'center',
      padding: '4px 12px',
      borderRadius: '999px',
      fontSize: '12px',
      fontWeight: 600,
      lineHeight: 1.2,
    };

    switch (normalized) {
      case 'Pending':
        return (
          <span style={{ ...basePill, backgroundColor: '#d99b26', color: '#ffffff' }}>
            Pending
          </span>
        );
      case 'Processing':
        return (
          <span style={{ ...basePill, backgroundColor: '#2563eb', color: '#ffffff' }}>
            Processing
          </span>
        );
      case 'Packed':
        return (
          <span style={{ ...basePill, backgroundColor: '#3b82f6', color: '#ffffff' }}>
            Packed
          </span>
        );
      case 'Shipped':
        return (
          <span style={{ ...basePill, backgroundColor: '#4338ca', color: '#ffffff' }}>
            Shipped
          </span>
        );
      case 'Delivered':
        return (
          <span style={{ ...basePill, backgroundColor: '#1f7a4c', color: '#ffffff' }}>
            Delivered
          </span>
        );
      case 'Cancelled':
        return (
          <span style={{ ...basePill, backgroundColor: '#dc2626', color: '#ffffff' }}>
            Cancelled
          </span>
        );
      default:
        return (
          <span style={{ ...basePill, backgroundColor: '#e5e7eb', color: '#1f2937' }}>
            {normalized}
          </span>
        );
    }
  };

  const handleSelectOrder = (order) => {
    setSelectedOrderId(order.id);
    if (window.location.hash !== `#orders/${order.id}`) {
      window.history.pushState(
        { tab: 'orders', orderId: order.id },
        '',
        `#orders/${order.id}`
      );
    }
  };

  const handleBackToAll = useCallback(() => {
    setActiveFilter('All');
    setSelectedOrderId(null);
    if (window.location.hash.startsWith('#orders/')) {
      window.history.replaceState({ tab: 'orders' }, '', '#orders');
    }
  }, []);

  const handleCancel = async (orderId) => {
    if (!onCancelOrder) return;
    try {
      setCancellingId(orderId);
      await onCancelOrder(orderId);
    } finally {
      setCancellingId(null);
    }
  };

  const selectedDetails = selectedOrder
    ? extractOrderDetails(selectedOrder, products)
    : null;
  const selectedStatus = selectedOrder ? normalizeStatus(selectedOrder.status) : 'Pending';
  const activeStepIndex = TIMELINE_STEPS.findIndex(
    (step) => step.toLowerCase() === selectedStatus.toLowerCase()
  );
  const selectedNote =
    selectedOrder?.note || selectedOrder?.status_note || selectedOrder?.statusNote;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <div>
          <h1 className="page-title">My Orders</h1>
          <p className="page-subtitle">Select an order to view fulfillment tracking</p>
        </div>
      </div>

      {/* 7 Status Filter Pills */}
      <div className="filter-bar" style={{ marginBottom: '22px' }}>
        {FILTER_STATUSES.map((status) => {
          const count =
            status === 'All'
              ? orders.length
              : orders.filter(
                  (o) => normalizeStatus(o.status).toLowerCase() === status.toLowerCase()
                ).length;

          return (
            <button
              key={status}
              type="button"
              className={`filter-pill ${activeFilter === status ? 'active' : ''}`}
              onClick={() => {
                setActiveFilter(status);
                setSelectedOrderId(null);
              }}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <div className="card ios-sheet-pop" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            You haven&apos;t placed any orders yet.
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="card ios-sheet-pop" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '12px' }}>
            No {activeFilter.toLowerCase()} orders found.
          </p>
          <button type="button" className="btn-secondary" onClick={handleBackToAll}>
            Show all orders
          </button>
        </div>
      ) : (
       /* Split-Screen Master-Detail Grid with 2 Independent Scrollbars */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile
              ? '1fr'
              : 'minmax(320px, 0.78fr) minmax(420px, 1.22fr)',
            gap: '20px',
            alignItems: 'stretch',
            height: isMobile ? 'auto' : 'calc(100vh - 235px)',
            minHeight: isMobile ? 'auto' : '460px',
          }}
        >
          {/* LEFT PANE: Independent Scrollbar 1 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              overflowY: isMobile ? 'visible' : 'auto',
              paddingRight: isMobile ? '0' : '8px',
              height: isMobile ? 'auto' : '100%',
            }}
          >
            {filteredOrders.map((order) => {
              const details = extractOrderDetails(order, products);
              const isSelected = selectedOrder && String(selectedOrder.id) === String(order.id);

              return (
                <div
                  key={order.id}
                  onClick={() => handleSelectOrder(order)}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    backgroundColor: isSelected ? '#dfece2' : '#f7f4ef',
                    border: isSelected
                      ? '1.5px solid #4e7e62'
                      : '1px solid var(--border-color, #dcd6cc)',
                    cursor: 'pointer',
                    transition: 'all 0.16s ease',
                    boxShadow: isSelected
                      ? '0 4px 14px rgba(31, 77, 58, 0.08)'
                      : '0 1px 3px rgba(0, 0, 0, 0.02)',
                  }}
                >
                  {/* Top row: Order Code + Status Pill */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 700,
                        color: 'var(--green-dark, #1f4d3a)',
                      }}
                    >
                      {details.displayCode}
                    </span>
                    {renderStatusBadge(order.status)}
                  </div>

                  {/* Bottom row: Item Name + Size/Qty on left, Price on right */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: 'var(--text-primary, #161817)',
                          marginBottom: '3px',
                        }}
                      >
                        {details.primaryName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Size: {details.size} · Qty: {details.totalQty}
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 700,
                        color: 'var(--text-primary, #161817)',
                      }}
                    >
                      ₹{details.totalPaid.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

         {/* RIGHT PANE: Independent Scrollbar 2 */}
          {selectedOrder && selectedDetails && (
            <div
              key={`inspector-${selectedOrder.id}`}
              className="card ios-app-open"
              style={{
                overflowY: isMobile ? 'visible' : 'auto',
                height: isMobile ? 'auto' : '100%',
                padding: '24px 26px',
                borderRadius: '16px',
                backgroundColor: '#f7f4ef',
                border: '1px solid var(--border-color, #dcd6cc)',
              }}
            >
              {/* Inspector Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                  paddingBottom: '16px',
                  borderBottom: '1px solid var(--border-color, #e2dcd2)',
                  marginBottom: '18px',
                }}
              >
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--text-primary, #161817)',
                    margin: 0,
                  }}
                >
                  Order {selectedDetails.displayCode}
                </h2>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {renderStatusBadge(selectedStatus)}
                  {activeFilter !== 'All' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12.5px' }}
                      onClick={handleBackToAll}
                    >
                      Back to orders
                    </button>
                  )}
                </div>
              </div>

              {/* Items List */}
              <div style={{ marginBottom: '18px' }}>
                <div
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '10px',
                  }}
                >
                  Items
                </div>

                {selectedDetails.items.length > 0 ? (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {selectedDetails.items.map((item, idx) => {
                      const name =
                        item.product_name || item.productName || item.name || 'LOOMHOUSE Apparel';
                      const qty = Number(item.quantity ?? item.qty ?? 1);
                      const unitPrice = resolveItemPrice(item, products);
                      return (
                        <div
                          key={item.id || `${name}-${idx}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '12px',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 600 }}>{name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              Size: {item.size || 'Standard'} · Qty: {qty}
                            </div>
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 700 }}>
                            ₹{(unitPrice * qty).toLocaleString('en-IN')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>
                        {selectedDetails.primaryName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Size: {selectedDetails.size} · Qty: {selectedDetails.totalQty}
                      </div>
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700 }}>
                      ₹{selectedDetails.totalPaid.toLocaleString('en-IN')}
                    </div>
                  </div>
                )}
              </div>

              {/* Price Breakdown: Subtotal / Shipping / Total (Paid) */}
              <div
                style={{
                  borderTop: '1px solid var(--border-color, #e2dcd2)',
                  borderBottom: '1px solid var(--border-color, #e2dcd2)',
                  padding: '14px 0',
                  marginBottom: '20px',
                  display: 'grid',
                  gap: '8px',
                  fontSize: '13.5px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                  <span>₹{selectedDetails.totalPaid.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Shipping</span>
                  <span>Free</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '15px',
                    fontWeight: 700,
                    marginTop: '4px',
                  }}
                >
                  <span>Total (Paid)</span>
                  <span>₹{selectedDetails.totalPaid.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Vertical 5-Stage Fulfillment Timeline */}
              <div style={{ marginBottom: '20px' }}>
                <div
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '14px',
                  }}
                >
                  Fulfillment Timeline
                </div>

                {selectedStatus === 'Cancelled' ? (
                  <div
                    style={{
                      backgroundColor: '#f8e0da',
                      color: '#a63a24',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      fontSize: '13px',
                    }}
                  >
                    This order was cancelled and inventory stock has been restored.
                  </div>
                ) : (
                  <div style={{ display: 'grid' }}>
                    {TIMELINE_STEPS.map((step, idx) => {
                      const effectiveIndex = activeStepIndex === -1 ? 0 : activeStepIndex;
                      const isCompleted = idx <= effectiveIndex;
                      const isLast = idx === TIMELINE_STEPS.length - 1;

                      return (
                        <div
                          key={step}
                          style={{
                            display: 'flex',
                            alignItems: 'stretch',
                            gap: '12px',
                          }}
                        >
                          {/* Step Indicator + Vertical Connector */}
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              width: '22px',
                            }}
                          >
                            <div
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                backgroundColor: isCompleted
                                  ? 'var(--green-dark, #1f4d3a)'
                                  : 'transparent',
                                border: isCompleted
                                  ? '2px solid var(--green-dark, #1f4d3a)'
                                  : '1.5px solid #c9c3b8',
                                color: '#ffffff',
                                fontSize: '11px',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {isCompleted ? '✓' : ''}
                            </div>
                            {!isLast && (
                              <div
                                style={{
                                  width: '1.5px',
                                  flex: 1,
                                  minHeight: '18px',
                                  backgroundColor:
                                    idx < effectiveIndex
                                      ? 'var(--green-dark, #1f4d3a)'
                                      : '#d6d0c5',
                                }}
                              />
                            )}
                          </div>

                          {/* Step Label */}
                          <div
                            style={{
                              paddingBottom: isLast ? '0' : '16px',
                              fontSize: '13.5px',
                              fontWeight: isCompleted ? 600 : 400,
                              color: isCompleted
                                ? 'var(--text-primary, #161817)'
                                : 'var(--text-muted)',
                              lineHeight: '20px',
                            }}
                          >
                            {step}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {selectedNote && (
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: '#eee9df',
                      fontSize: '12.5px',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <strong>Note:</strong> {selectedNote}
                  </div>
                )}
              </div>

              {/* Cancel Pending Order Button */}
              {selectedStatus === 'Pending' && onCancelOrder && (
                <button
                  type="button"
                  className="btn-secondary action-fx-btn"
                  style={{
                    color: '#a63a24',
                    borderColor: '#e5b8ae',
                    backgroundColor: '#fffaf9',
                  }}
                  disabled={cancellingId === selectedOrder.id}
                  onClick={() => handleCancel(selectedOrder.id)}
                >
                  {cancellingId === selectedOrder.id
                    ? 'Cancelling Order...'
                    : 'Cancel Pending Order'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}