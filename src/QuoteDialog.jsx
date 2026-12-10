import { useEffect, useRef, useState } from 'react';
import products from './data/products.json';
import { siteConfig } from './siteConfig';
import { trackLead, trackContact } from './analytics';

export default function QuoteDialog({ open, onClose, basket, setBasket }) {
  const ref = useRef(null);
  const [f, setF] = useState({ name: '', organisation: '', contact: '', requirements: '' });
  const [hp, setHp] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setErr('');
      d.showModal();
    } else if (!open && d.open) {
      d.close();
      setOk(false);
    }
  }, [open]);

  const handleClose = () => {
    setOk(false);
    setErr('');
    onClose();
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const items = basket.map((b) => ({ ...b, p: products.find((p) => p.id === b.id) })).filter((i) => i.p);

  const validate = () => {
    const c = f.contact.trim();
    if (!f.name.trim() || !c || !(basket.length || f.requirements.trim())) {
      return 'Enter your name, a phone/email, and at least one item or requirement.';
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c) && c.replace(/\D/g, '').length < 10) {
      return 'Enter a valid email or 10-digit phone number.';
    }
    return '';
  };

  const text = () =>
    `Bulk enquiry — ${siteConfig.brandName}\nName: ${f.name}\nOrganisation: ${f.organisation}\nContact: ${f.contact}\n` +
    items.map((i) => `- ${i.p.name} × ${i.qty}`).join('\n') +
    `\nRequirements: ${f.requirements}`;

  const guard = (fn) => () => {
    const m = validate();
    setErr(m);
    if (!m) fn();
  };

  const submit = guard(async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, items: basket, website: hp }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Server error');
      const count = basket.length;
      setOk(true);
      setBasket([]);
      trackLead(j.id, count);
    } catch (e) {
      setErr((e.message || 'Could not reach the server') + ' — you can still send via WhatsApp.');
    }
    setBusy(false);
  });

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      onClick={(e) => {
        if (e.target === ref.current) handleClose();
      }}
      aria-labelledby="quote-dialog-title"
    >
      <div className="dlg-hd">
        <h2 id="quote-dialog-title" style={{ fontSize: 24 }}>
          Bulk quote
        </h2>
        <button type="button" className="dlg-x" aria-label="Close bulk quote dialog" onClick={handleClose}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {ok ? (
        <p style={{ marginTop: 12 }}>Thank you — your enquiry was received. We will contact you shortly.</p>
      ) : (
        <>
          <div className="bk">
            {items.length ? (
              items.map((i) => {
                const unitVal = i.unitDraft !== undefined ? i.unitDraft : (i.unit ?? i.qty);
                const multVal = i.multDraft !== undefined ? i.multDraft : (i.mult ?? 1);
                const safeUnit = Math.max(1, parseInt(unitVal, 10) || 1);
                const safeMult = Math.max(1, parseInt(multVal, 10) || 1);
                const total = safeUnit * safeMult;

                const patchItem = (patch) =>
                  setBasket(
                    basket.map((b) => {
                      if (b.id !== i.id) return b;
                      const next = { ...b, ...patch };
                      const u = Math.max(1, parseInt(next.unit ?? next.qty, 10) || 1);
                      const m = Math.max(1, parseInt(next.mult ?? 1, 10) || 1);
                      return { ...next, unit: u, mult: m, qty: u * m };
                    })
                  );

                return (
                  <div className="bk-item" key={i.id}>
                    <div className="bk-info">
                      <strong>{i.p.name}</strong>
                      {i.p.cat && <span>{i.p.cat}</span>}
                    </div>
                    <div className="bk-ctrl">
                      <input
                        type="number"
                        min="1"
                        className="bk-num"
                        value={unitVal}
                        aria-label={'Quantity per pack for ' + i.p.name}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = parseInt(raw, 10);
                          patchItem({
                            unitDraft: raw,
                            unit: parsed >= 1 ? parsed : (i.unit ?? i.qty),
                          });
                        }}
                        onBlur={() => patchItem({ unitDraft: undefined, unit: safeUnit })}
                      />
                      <span className="bk-times" aria-hidden="true">×</span>
                      <input
                        type="number"
                        min="1"
                        className="bk-num bk-num-sm"
                        value={multVal}
                        aria-label={'Multiplier for ' + i.p.name}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = parseInt(raw, 10);
                          patchItem({
                            multDraft: raw,
                            mult: parsed >= 1 ? parsed : (i.mult ?? 1),
                          });
                        }}
                        onBlur={() => patchItem({ multDraft: undefined, mult: safeMult })}
                      />
                      <span className="bk-total" aria-label="Total quantity">= {total}</span>
                      <button
                        type="button"
                        className="bk-rm"
                        title="Remove item"
                        aria-label={'Remove ' + i.p.name}
                        onClick={() => setBasket(basket.filter((b) => b.id !== i.id))}
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                          <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p>Your basket is empty. Add products from the catalogue, or describe your needs below.</p>
            )}
          </div>
          <input
            type="text"
            name="website"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            className="sr-only"
          />
          <label>
            Name
            <input value={f.name} onChange={set('name')} autoComplete="name" />
          </label>
          <label>
            Organisation
            <input value={f.organisation} onChange={set('organisation')} autoComplete="organization" />
          </label>
          <label>
            Phone or email
            <input value={f.contact} onChange={set('contact')} />
          </label>
          <label>
            Requirements
            <textarea rows="3" value={f.requirements} onChange={set('requirements')} />
          </label>
          <p className="err" role="alert">
            {err}
          </p>
          <p className="note">
            No payment is taken. Send query saves your enquiry with us, or send it directly via WhatsApp.
          </p>
          <div className="ac">
            <button type="button" className="btn" disabled={busy} onClick={submit}>
              {busy ? 'Sending…' : 'Send query'}
            </button>
            <button
              type="button"
              className="btn o"
              onClick={guard(() => {
                trackContact('whatsapp', 'quote_dialog');
                window.open(
                  `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text())}`,
                  '_blank',
                  'noopener,noreferrer'
                );
              })}
            >
              WhatsApp
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
