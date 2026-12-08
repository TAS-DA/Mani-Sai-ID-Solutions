import { Component } from 'react';
import { siteConfig } from './siteConfig';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally silent in production UI; fallback handles recovery
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const primaryPhone = siteConfig.phones[0];
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: siteConfig.colors.cream,
          color: siteConfig.colors.burgundy,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            background: '#fff',
            border: '2px solid rgba(115,21,42,.18)',
            borderRadius: '10px',
            padding: '32px',
          }}
        >
          <p
            style={{
              margin: '0 0 8px',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '.14em',
              textTransform: 'uppercase',
              color: siteConfig.colors.cherry,
            }}
          >
            {siteConfig.brandName}
          </p>
          <h1 style={{ margin: '0 0 12px', fontSize: '26px', color: siteConfig.colors.cherry }}>
            Something went wrong
          </h1>
          <p style={{ margin: '0 0 20px', lineHeight: 1.6 }}>
            Please reload the page. If the problem continues, reach us directly by phone or email.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              className="btn"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <a className="btn o" href={`tel:${primaryPhone.e164}`}>
              Call {primaryPhone.display}
            </a>
            <a className="btn o" href={siteConfig.mailUrl}>
              Email us
            </a>
          </div>
        </div>
      </main>
    );
  }
}
