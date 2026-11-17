import { useCallback, useEffect, useState } from "react";
import { store } from "./lib/format.js";
import { Icon, Modal, ModalCtx, Toaster } from "./lib/ui.jsx";
import { DataProvider } from "./lib/data.jsx";
import { SimProvider } from "./sim/state.jsx";
import Simulateur from "./sim/Simulateur.jsx";
import Flux from "./views/Flux.jsx";
import Crm, { DealModal } from "./views/Crm.jsx";
import Factures, { InvoiceModal, SocieteModal, XmlModal } from "./views/Factures.jsx";
import Regles from "./views/Regles.jsx";

const ROUTES = [
  { id: "simulateur", label: "Simulateur", court: "Simulateur", icon: "calc", View: Simulateur },
  { id: "flux", label: "Flux d'argent", court: "Flux", icon: "flow", View: Flux },
  { id: "crm", label: "CRM", court: "CRM", icon: "users", View: Crm },
  { id: "factures", label: "Factures", court: "Factures", icon: "file", View: Factures },
  { id: "regles", label: "Règles", court: "Règles", icon: "scale", View: Regles },
];
const MODALS = { deal: DealModal, invoice: InvoiceModal, societe: SocieteModal, xml: XmlModal };
const routeDuHash = () => { const h = location.hash.slice(1); return ROUTES.some((r) => r.id === h) ? h : "simulateur"; };

const sombreSysteme = () => !!window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;

function useTheme() {
  const [choix, setChoix] = useState(() => store.get("pilotage-theme", null));
  const [sys, setSys] = useState(sombreSysteme);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = matchMedia("(prefers-color-scheme: dark)"), f = () => setSys(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  useEffect(() => { if (choix) document.documentElement.dataset.theme = choix; }, [choix]);
  const sombre = choix ? choix === "dark" : sys;
  const basculer = () => { const n = sombre ? "light" : "dark"; store.set("pilotage-theme", n); setChoix(n); };
  return [sombre, basculer];
}

export default function App() {
  const [route, setRoute] = useState(routeDuHash);
  const [modal, setModal] = useState(null);
  const [sombre, basculer] = useTheme();

  useEffect(() => {
    const f = () => { setRoute(routeDuHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);

  const open = useCallback((kind, props) => setModal({ kind, props, key: Date.now() }), []);
  const close = useCallback(() => setModal(null), []);
  const { View } = ROUTES.find((r) => r.id === route);
  const M = modal && MODALS[modal.kind];

  return (
    <DataProvider>
      <SimProvider>
        <ModalCtx.Provider value={{ open, close }}>
          <div className="shell">
            <div className="main">
              <div className="top">
                <div className="brand"><span className="mark">N</span><span>Pilotage <small>Nexus · Tom &amp; Remi</small></span></div>
                <nav className="nav" aria-label="Sections">
                  {ROUTES.map((r) => <a key={r.id} href={"#" + r.id} className={r.id === route ? "on" : ""}>{r.label}</a>)}
                </nav>
                <div className="top-right">
                  <button className="ibtn" type="button" onClick={basculer} aria-label={sombre ? "Passer en clair" : "Passer en sombre"}><Icon n={sombre ? "sun" : "moon"} /></button>
                </div>
              </div>
              <div id="view"><View /></div>
            </div>
          </div>
          <nav className="tabbar" aria-label="Sections">
            {ROUTES.map((r) => <a key={r.id} href={"#" + r.id} className={r.id === route ? "on" : ""} aria-current={r.id === route ? "page" : undefined}><Icon n={r.icon} />{r.court}</a>)}
          </nav>
          {M ? <Modal key={modal.key} onClose={close}><M {...modal.props} onClose={close} /></Modal> : null}
          <Toaster />
        </ModalCtx.Provider>
      </SimProvider>
    </DataProvider>
  );
}
