import React, { useState } from 'react';

const STATUS_COLUMNS = ['Pending', 'Processing', 'Packed', 'Shipped', 'Delivered'];

export default function MyOrdersPage({ orders, onCancelOrder }) {
  // Tracks which order card the customer clicked to inspect
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  // Calculates total items and rupee amount for any order
  const getOrderSummary = (order) => {
    const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = order.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );
    return { totalItems, totalAmount };
  };

  // Matches badge color to order status
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return <span className="badge badge-amber">Pending</span>;
      case 'Delivered':
        return <span className="badge badge-green">Delivered</span>;
      case 'Cancelled':
        return <span className="badge badge-red">Cancelled</span>;
      default:
        return <span className="badge badge-blue">{status}</span>;
    }
  };

  // VIEW 1: Order Detail Screen (Matches Figma Screen 3: Order #TL-1048)
  if (selectedOrder) {
    const { totalItems, totalAmount } = getOrderSummary(selectedOrder);

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Order #{selectedOrder.orderNumber}</h1>
            <p className="page-subtitle">Placed on {selectedOrder.createdAt}</p>
          </div>
          <button className="btn-secondary" onClick={() => setSelectedOrderId(null)}>
            Back to my orders
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
          {/* Left Card: Line Items & Price Breakdown */}
          <div className="card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>Items</h3>

            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Size</th>
                  <th>Qty</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: 500 }}>{item.productName}</td>
                    <td>{item.size}</td>
                    <td>{item.quantity}</td>
                    <td style={{ textAlign: 'right' }}>
                      ₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: '18px', display: 'grid', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                <span>₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Shipping</span>
                <span>Free</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                <span>Total (Paid)</span>
                <span>₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Right Card: Order Status & Customer Cancel Action */}
          <div className="card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
              Order status
            </h3>

            <div style={{ marginBottom: '16px' }}>{getStatusBadge(selectedOrder.status)}</div>

            <div style={{ display: 'grid', gap: '8px', fontSize: '13px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Placed</span>
                <span>{selectedOrder.createdAt}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total items</span>
                <span>{totalItems}</span>
              </div>
            </div>

            {selectedOrder.status === 'Pending' && (
              <button
                className="btn-secondary"
                style={{ width: '100%', color: '#a63a24' }}
                onClick={() => {
                  onCancelOrder(selectedOrder.id);
                  setSelectedOrderId(null);
                }}
              >
                Cancel order
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Filter any cancelled orders to display cleanly below the active board
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');

  // VIEW 2: Main Orders Kanban Board (Matches Figma Screen 2)
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My orders</h1>
          <p className="page-subtitle">Click any order card to view items and status</p>
        </div>
      </div>

      <div className="orders-board">
        {STATUS_COLUMNS.map((status) => {
          const columnOrders = orders.filter((o) => o.status === status);

          return (
            <div key={status} className="order-column">
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {status} · {columnOrders.length}
              </div>

              {columnOrders.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px' }}>
                  No orders
                </p>
              ) : (
                columnOrders.map((order) => {
                  const { totalItems, totalAmount } = getOrderSummary(order);
                  return (
                    <div
                      key={order.id}
                      className="order-card"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
                        #{order.orderNumber}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹
                        {totalAmount.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        {order.createdAt}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      {cancelledOrders.length > 0 && (
        <div style={{ marginTop: '28px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-muted)' }}>
            Cancelled orders ({cancelledOrders.length})
          </h3>
          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
            {cancelledOrders.map((order) => {
              const { totalItems, totalAmount } = getOrderSummary(order);
              return (
                <div
                  key={order.id}
                  className="order-card"
                  style={{ width: '240px', marginTop: 0 }}
                  onClick={() => setSelectedOrderId(order.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, fontSize: '14px' }}>#{order.orderNumber}</span>
                    <span className="badge badge-red">Cancelled</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹
                    {totalAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}