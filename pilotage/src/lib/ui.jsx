import { createContext, useContext, useEffect, useRef, useState } from "react";
import { eur, reduceMotion } from "./format.js";

const I = {
  calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2"/>',
  flow: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 8l3.3 7.6M16.5 8l-3.3 7.6"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 14.6c2.3.1 4 1.5 4.6 4.4"/>',
  file: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
  scale: '<path d="M12 4v16M6 20h12M5 7h14M7 7l-3 6a3 3 0 0 0 6 0zM17 7l-3 6a3 3 0 0 0 6 0z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  car: '<path d="M5 16V12l2-5h10l2 5v4M5 16h14M5 16v2.5M19 16v2.5"/><circle cx="8" cy="13.5" r=".8"/><circle cx="16" cy="13.5" r=".8"/>',
  fork: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-1.7 1.5-2.5 4-2.5 6.5V13H16v8"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2.5 19h19"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4"/><rect x="4" y="7" width="16" height="12" rx="2"/><path d="M15.5 13h2"/>',
  home: '<path d="M4 11l8-6.5 8 6.5M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  piggy: '<path d="M5 11a7 6 0 0 1 12-2.5l2.5-1v4l1 .5v3l-2 .5A7 6 0 0 1 14 18v2h-2.5v-1.5h-2V20H7v-2.5A6.5 6 0 0 1 5 11z"/><path d="M10 7.5h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  desk: '<path d="M3 9h18M5 9v10M19 9v10M8 9V5h8v4"/>',
  wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0"/><circle cx="12" cy="19.2" r=".9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
};

// Les tracés sont des constantes du code, pas des données : l'injection est sans risque.
export function Icon({ n }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: I[n] || "" }} />;
}

// Montant animé : le texte est géré par l'effet (React ne touche pas aux enfants), il glisse vers la nouvelle valeur.
export function Out({ v, cls }) {
  const ref = useRef(null);
  const shown = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (v == null || !isFinite(v)) { el.textContent = "—"; shown.current = null; return; }
    const from = shown.current;
    if (from == null || reduceMotion || Math.abs(v - from) < 1) { el.textContent = eur(v); shown.current = v; return; }
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    const t0 = performance.now(), d = 380;
    let raf;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      shown.current = from + (v - from) * e;
      el.textContent = eur(shown.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <b ref={ref} className={cls} />;
}

// ---------- toast ----------
let pushToast = null;
export const toast = (m) => { if (pushToast) pushToast(m); };
export function Toaster() {
  const [t, setT] = useState(null);
  useEffect(() => { pushToast = (m) => setT({ m, k: Date.now() }); return () => { pushToast = null; }; }, []);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 2600); return () => clearTimeout(id); }, [t]);
  return t ? <div className="toast" key={t.k} role="status">{t.m}</div> : null;
}

// ---------- fenêtre modale ----------
export const ModalCtx = createContext({ open() {}, close() {} });
export const useModal = () => useContext(ModalCtx);

export function Modal({ onClose, children }) {
  const box = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    const first = box.current && box.current.querySelector("input:not([disabled]), select:not([disabled]), textarea");
    if (first) first.focus();
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" ref={box}>{children}</div>
    </div>
  );
}

// Champ texte des fenêtres (client, facture, société)
export function Field({ id, label, value, onChange, type = "text", wide, disabled, placeholder }) {
  return (
    <div className={"f" + (wide ? " wide" : "")}>
      <label htmlFor={id}>{label}</label>
      <input className="tin" id={id} type={type} value={value == null ? "" : value} placeholder={placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
