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
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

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
      setErr((e.message || 'Could not reach the server') + ' — you can still send via WhatsApp or email.');
    }
    setBusy(false);
  });

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="quote-dialog-title">
      <h2 id="quote-dialog-title" style={{ fontSize: 24 }}>
        Bulk quote
      </h2>
      {ok ? (
        <>
          <p>Thank you — your enquiry was received. We will contact you shortly.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setOk(false);
              onClose();
            }}
          >
            Close
          </button>
        </>
      ) : (
        <>
          <div className="bk">
            {items.length ? (
              items.map((i) => (
                <div key={i.id}>
                  <span>{i.p.name}</span>
                  <input
                    type="number"
                    min="1"
                    value={i.qty}
                    aria-label={'Quantity for ' + i.p.name}
                    onChange={(e) =>
                      setBasket(
                        basket.map((b) =>
                          b.id === i.id ? { ...b, qty: Math.max(1, +e.target.value || 1) } : b
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={'Remove ' + i.p.name}
                    onClick={() => setBasket(basket.filter((b) => b.id !== i.id))}
                  >
                    ✕
                  </button>
                </div>
              ))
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
            No payment is taken. Submit saves your enquiry with us, or send it yourself via WhatsApp / email.
          </p>
          <div className="ac">
            <button type="button" className="btn" disabled={busy} onClick={submit}>
              {busy ? 'Sending…' : 'Submit enquiry'}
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
            <button
              type="button"
              className="btn o"
              onClick={guard(() => {
                trackContact('email', 'quote_dialog');
                location.href = `mailto:${siteConfig.email}?subject=Bulk%20enquiry&body=${encodeURIComponent(text())}`;
              })}
            >
              Email
            </button>
            <button type="button" className="btn o" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
