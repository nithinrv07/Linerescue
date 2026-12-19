import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import Logo from "../shared/Logo.jsx";
import { useEngine, start, show, VIEWS } from "./engine.js";
import Breakdown from "./Breakdown.jsx";
import { Dealer, Stock, Cluster, Accuracy } from "./Views.jsx";

const LABEL = { breakdown: "Breakdown search", dealer: "Dealer phone", stock: "Add stock", cluster: "Cluster dashboard", accuracy: "Accuracy test" };
const VIEW = { breakdown: Breakdown, dealer: Dealer, stock: Stock, cluster: Cluster, accuracy: Accuracy };

export default function App() {
  const E = useEngine();
  useEffect(() => { start(); }, []);
  useEffect(() => { document.title = `${LABEL[E.view]} · LineRescue`; }, [E.view]);
  const View = VIEW[E.view];
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">Skip to content</a>
      <header className="band appbar">
        <div className="wrap">
          <div>
            <div className="brandrow">
              <a className="brand" href="/" aria-label="LineRescue home"><Logo className="" /><h1>LineRescue</h1></a>
              <span className="proto">Live prototype</span>
            </div>
            <div className="caps">
              <span className={E.caps.aiOn ? "on" : ""}>{E.caps.ai}</span>
              <span className={E.caps.roomOn ? "on" : ""}>{E.caps.room}</span>
              <span className={E.caps.dbOn ? "on" : ""}>{E.caps.db}</span>
            </div>
          </div>
          <nav aria-label="Views">
            {VIEWS.map((v) => (
              <button key={v} aria-current={E.view === v ? "page" : "false"} onClick={() => show(v)}>{LABEL[v]}</button>
            ))}
          </nav>
        </div>
      </header>
      <main id="main"><View key={E.view} /></main>
    </MotionConfig>
  );
}
