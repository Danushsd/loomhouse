import React from 'react';

export default function AboutUsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">About LOOMHOUSE</h1>
          <p className="page-subtitle">Thoughtfully crafted everyday essentials</p>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
            Our Craft & Materials
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '14px' }}>
            LOOMHOUSE creates everyday wardrobe staples designed around breathable natural fabrics,
            clean tailoring, and durable stitching. From 100% combed cotton crew tees to handloom
            kurtas and European linen shirts, every piece is produced in small batches to minimize
            waste and maintain consistent sizing.
          </p>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7 }}>
            Every garment is pre-washed for softness and inspected before dispatch so what arrives
            at your doorstep fits reliably from day one.
          </p>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
            Customer Care & Store Policies
          </h3>
          <div style={{ display: 'grid', gap: '12px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Delivery</span>
              <span>Free standard shipping across India</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Size Exchanges</span>
              <span>15-day hassle-free exchange window</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Support Email</span>
              <span>care@loomhouse.store</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Design Studio</span>
              <span>Chennai, Tamil Nadu</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}