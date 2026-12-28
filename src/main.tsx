import { lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "motion/react";
import "@fontsource-variable/inter-tight";
import "./app.css";
import { City, controls } from "./Map";
import {
  clock,
  code,
  deliveries,
  drivers,
  hubs,
  load,
  pad,
  ref,
  routes,
  type Delivery,
} from "./data";
import {
  delivery,
  matches,
  reset,
  score,
  set,
  useSim,
  vehicle,
  type Filter,
  type State,
} from "./simulation";
import {
  byRoute,
  delay,
  district,
  facts,
  group,
  mobile,
  selected,
} from "./geo";
import { GlassButton, GlassPanel, Icon, type Glyph } from "./Glass";
import { Mini, Vehicle } from "./Vehicle";
const Chart = lazy(() => import("./Chart"));
const nav = ["Carte", "Flotte", "Tournées", "Analyse IA", "Alertes"];
const symbols: Glyph[] = ["map", "truck", "route", "ai", "bell"];
const fmt = (n: number) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function rate(ds: Delivery[], s: State) {
  return ds.length
    ? (100 * ds.filter((d) => score(d, s) < 82).length) / ds.length
    : 0;
}
function stats(s: State) {
  const done = deliveries.filter((d) => d.eta <= s.time);
  const risks = deliveries
    .filter((d) => d.eta > s.time && score(d, s) >= 50)
    .sort((a, b) => score(b, s) - score(a, s));
  const times = Array.from({ length: 40 }, (_, i) =>
    Math.round((i * s.time) / 39),
  );
  const delays = routes.map((r) => {
    const d = byRoute(r.id).find((d) => d.eta > s.time);
    return d ? delay(d, s) : 0;
  });
  const volumes = times.map(
    (t) => done.filter((d) => d.eta > t - 300 && d.eta <= t).length,
  );
  return {
    done,
    risks,
    delays,
    volumes,
    success: rate(done, s),
    history: times.map((t) => {
      const cohort = deliveries.filter((d) => d.eta > t && d.eta <= t + 210);
      return cohort.length
        ? 100 - cohort.reduce((v, d) => v + score(d, s), 0) / cohort.length
        : rate(done, s);
    }),
  };
}
function Info({ s, d, id }: { s: State; d?: Delivery; id: number }) {
  const f = d && facts(d, s),
    risk = d ? score(d, s) : 0,
    applied = d && s.ai && s.applied.includes(d.id);
  return (
    <GlassPanel className="info">
      <div className="between">
        <h2>
          {code(id)} · {drivers[id]}
        </h2>
        <button title="Fermer" onClick={() => vehicle(-1)}>
          <Icon name="close" />
        </button>
      </div>
      <small>
        Centre {hubs[id % 3]} · {group(id)} · GPS actif
      </small>
      {d && f ? (
        <>
          <div className="between dest">
            <span>
              {ref(d.id)} · {district(d.point)}
            </span>
            <span>
              {d.eta <= s.time ? "Arrêt" : "Arrivée"} à {clock(d.eta)}
            </span>
          </div>
          <div className="between">
            <span>Risque d’échec</span>
            <strong
              className={risk >= 75 ? "red" : risk >= 50 ? "orange" : "green"}
            >
              {risk} %
            </strong>
          </div>
          <h3>Facteurs de risque</h3>
          <ul>
            <li>Client {f.confirmed ? "confirmé" : "non confirmé"}</li>
            <li>Adresse {f.address ? "complète" : "incomplète"}</li>
            <li>
              Retard estimé de {delay(d, s)} min · Trafic{" "}
              {f.traffic.toLowerCase()}
            </li>
          </ul>
          {d.eta > s.time && (
            <>
              <h3>Recommandation IA</h3>
              <p>
                {applied
                  ? "Disponibilité confirmée et créneau mis à jour."
                  : risk >= 50
                    ? "Confirmer la disponibilité du client et reprogrammer la livraison."
                    : "Maintenir le créneau prévu."}
              </p>
              {risk >= 50 && (
                <button
                  className="primary"
                  onClick={() =>
                    set({
                      ai: true,
                      applied: [...new Set([...s.applied, d.id])],
                    })
                  }
                >
                  {s.ai
                    ? "Simuler la recommandation"
                    : "Activer l’IA et simuler"}
                </button>
              )}
            </>
          )}
          {s.delivery >= 0 && (
            <button className="follow" onClick={() => vehicle(id)}>
              Suivre le véhicule <Icon name="route" />
            </button>
          )}
        </>
      ) : (
        <p>Tournée terminée</p>
      )}
    </GlassPanel>
  );
}
function Timeline({ s, restart }: { s: State; restart: () => void }) {
  return (
    <GlassPanel className="timeline">
      <button
        className="play"
        title={s.playing ? "Pause" : "Lecture"}
        onClick={() =>
          set({ playing: !s.playing, time: s.time === 3600 ? 0 : s.time })
        }
      >
        <Icon name={s.playing ? "pause" : "play"} />
      </button>
      <span>
        {clock(s.time)}:{pad(s.time % 60)}
      </span>
      <input
        aria-label="Heure de simulation"
        type="range"
        min="0"
        max="3600"
        value={s.time}
        onChange={(e) => set({ time: +e.target.value, playing: false })}
        style={{
          background:
            "linear-gradient(to right,#eee " + s.time / 36 + "%,#ffffff33 0)",
        }}
      />
      <select
        aria-label="Vitesse"
        value={s.speed}
        onChange={(e) => set({ speed: +e.target.value })}
      >
        {[1, 2, 4, 8].map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
      <button title="Réinitialiser la démonstration" onClick={restart}>
        <Icon name="reset" />
      </button>
      <button
        className="scenario"
        aria-pressed={s.ai}
        onClick={() => set({ ai: !s.ai })}
      >
        <Icon name="ai" size={15} />
        {s.ai ? "Assistée par IA" : "Standard"}
      </button>
    </GlassPanel>
  );
}
function App() {
  const s = useSim(),
    a = stats(s);
  const [tab, T] = useState(0),
    [cat, C] = useState("Tous"),
    [query, Q] = useState(""),
    [find, F] = useState(false),
    [layers, B] = useState(false),
    [mini, M] = useState([mobile(), mobile()]),
    [hide, H] = useState(false);
  const id = selected(s),
    d = deliveries[s.delivery] ?? byRoute(id).find((x) => x.eta > s.time);
  const list = routes.filter(
    (r) =>
      (cat === "Tous" || group(r.id) === cat) &&
      (drivers[r.id] + code(r.id) + group(r.id))
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      byRoute(r.id).some((d) => matches(d, s)),
  );
  const active = list.filter((r) => r.times.at(-1)! > s.time).length;
  function home() {
    vehicle(-1);
    controls.current?.home();
    T(0);
    F(false);
    Q("");
    B(false);
  }
  function choose(i: number) {
    if (i < 0) home();
    vehicle(i);
    T(0);
    F(false);
    Q("");
    B(false);
  }
  function navigate(i: number) {
    if (!i) {
      home();
      return;
    }
    T(i);
    H(false);
    B(false);
    vehicle(-1);
    F(false);
    Q("");
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") home();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const trend =
    a.volumes.at(-1)! -
    a.done.filter((d) => d.eta > s.time - 600 && d.eta <= s.time - 300).length;
  return (
    <MotionConfig reducedMotion="user">
      <main className={hide ? "hiddenFleet" : ""}>
        <City />
        <header>
          <button className="brand" onClick={home}>
            <img width="34" src="/vector.svg" />
            VECTOR
          </button>
          <nav>
            {nav.map((name, i) => (
              <button
                key={name}
                aria-pressed={tab === i}
                onClick={() => navigate(i)}
              >
                <Icon name={symbols[i]} />
                {name}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button
              title="Rechercher"
              onClick={() => {
                navigate(1);
                C("Tous");
                F(true);
              }}
            >
              <Icon name="search" size={21} />
            </button>
            <button title="Notifications" onClick={() => navigate(4)}>
              <Icon name="bell" size={21} />
              {a.risks.length > 0 && <i />}
            </button>
            <span>
              <i className={s.playing ? "green" : "orange"} />
              {s.playing ? "Simulation" : "En pause"}
            </span>
          </div>
        </header>
        <aside className={tab ? "shown" : ""}>
          <button className="closeSheet" onClick={home}>
            <Icon name="close" />
          </button>
          {tab <= 1 ? (
            <>
              {(find || tab === 1) && (
                <input
                  className="search"
                  placeholder="Véhicule ou conducteur"
                  autoFocus
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              )}
              <div className="categories">
                {["Tous", "Fourgons", "Camions", "Motos"].map((c) => (
                  <button key={c} aria-pressed={c === cat} onClick={() => C(c)}>
                    {c} <small>{c === "Tous" ? 30 : 10}</small>
                  </button>
                ))}
              </div>
              <div className="summary">
                <div>
                  <span>
                    <i className="green" />
                    Actifs
                  </span>
                  <strong>{active}</strong>
                </div>
                <div>
                  <span>
                    <i className="red" />
                    Inactifs
                  </span>
                  <strong>{list.length - active}</strong>
                </div>
              </div>
              <div className="success">
                <div className="between">
                  <span>Réussite au premier passage</span>
                  <button title="Analyse IA" onClick={() => navigate(3)}>
                    <Icon name="expand" />
                  </button>
                </div>
                <strong>
                  {a.done.length ? fmt(a.success) : "—"} <small>%</small>
                </strong>
                <small className="trendLabel">Prévision glissante</small>
                <Suspense>
                  <Chart data={a.history.join()} />
                </Suspense>
                <div className="between">
                  <small>09:00</small>
                  <small>{clock(s.time / 2)}</small>
                  <small>{clock(s.time)}</small>
                </div>
              </div>
              <div className="between listTitle">
                Véhicules · {list.length}
                <select
                  value={s.filter}
                  aria-label="Filtrer les livraisons"
                  onChange={(e) => set({ filter: e.target.value as Filter })}
                >
                  {["Toutes", "À risque", "Critiques", "Livrées"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="cards scroll">
                {list.map((r) => {
                  const all = byRoute(r.id),
                    next = all.filter((d) => d.eta > s.time),
                    on = next[0];
                  return (
                    <button
                      key={r.id}
                      className={"card " + (id === r.id ? "chosen glass" : "")}
                      onClick={() => choose(r.id)}
                    >
                      <div className="between">
                        {code(r.id)}
                        <Icon name="expand" size={16} />
                      </div>
                      <small>
                        {on ? "Arrivée à " + clock(on.eta) : "Terminée"}
                      </small>
                      <Vehicle id={r.id} />
                      <div className="between">
                        <span className={on ? "green" : ""}>
                          <i />
                          {on ? "Actif" : "Inactif"}
                        </span>
                        <small>
                          <Icon name="wifi" size={13} /> GPS
                        </small>
                      </div>
                      <Mini id={r.id} />
                      <small>
                        {all.length - next.length} / {all.length} livraisons
                      </small>
                    </button>
                  );
                })}
                {!list.length && <p>Aucun résultat</p>}
              </div>
            </>
          ) : (
            <>
              <h2>{nav[tab]}</h2>
              {tab === 2 ? (
                <div className="scroll">
                  {routes.map((r) => (
                    <button
                      className="line"
                      key={r.id}
                      onClick={() => choose(r.id)}
                    >
                      {code(r.id)} · {hubs[r.id % 3]}
                      <small>
                        {fmt(r.length / 1000)} km · {r.stops.length} arrêts
                      </small>
                      <Icon name="expand" />
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  {tab === 3 && (
                    <div className="analysis">
                      <strong>{a.risks.length}</strong> livraisons à risque
                      <p>
                        Scores simulés à partir de 50 %. Sélectionnez une
                        livraison pour examiner les facteurs et simuler une
                        intervention.
                      </p>
                      <button
                        className="primary"
                        onClick={() => set({ heat: !s.heat })}
                      >
                        {s.heat ? "Masquer" : "Afficher"} les zones à risque
                      </button>
                    </div>
                  )}
                  <div className="scroll">
                    {a.risks.map((d) => (
                      <button
                        className="line"
                        key={d.id}
                        onClick={() => {
                          delivery(d.id);
                          T(0);
                        }}
                      >
                        <span>
                          {ref(d.id)} · {district(d.point)}
                          <small>
                            {code(d.vehicle)} · {clock(d.eta)}
                          </small>
                        </span>
                        <span className={d.risk >= 75 ? "red" : "orange"}>
                          {d.risk} %
                        </span>
                        <Icon name="expand" />
                      </button>
                    ))}
                    {!a.risks.length && <p>Aucune alerte en cours.</p>}
                  </div>
                </>
              )}
            </>
          )}
        </aside>
        <div className="heading">
          <h1>Gestion des livraisons</h1>
          <div className="flex gap-2">
            <label className="glass">
              <Icon name="truck" />
              <select
                aria-label="Sélectionner un véhicule"
                value={id}
                onChange={(e) => choose(+e.target.value)}
              >
                <option value={-1}>Toute la flotte</option>
                {routes.map((r) => (
                  <option value={r.id} key={r.id}>
                    {code(r.id)}
                  </option>
                ))}
              </select>
              <Icon name="down" size={14} />
            </label>
            <label className="glass">
              <Icon name="map" />
              <select
                aria-label="Fond de carte"
                value={+s.satellite}
                onChange={(e) => set({ satellite: !!+e.target.value })}
              >
                <option value={1}>Satellite</option>
                <option value={0}>Réseau routier</option>
              </select>
              <Icon name="down" size={14} />
            </label>
          </div>
        </div>
        <div className="tools">
          {(["layers", "plus", "target", "minus", "filter"] as const).map(
            (name, i) => (
              <GlassButton
                key={name}
                title={
                  [
                    "Calques",
                    "Zoom avant",
                    "Recentrer",
                    "Zoom arrière",
                    "Afficher ou masquer la flotte",
                  ][i]
                }
                onClick={() =>
                  [
                    () => B(!layers),
                    () => controls.current?.zoom(1),
                    home,
                    () => controls.current?.zoom(-1),
                    () => H(!hide),
                  ][i]()
                }
              >
                <Icon name={name} />
              </GlassButton>
            ),
          )}
        </div>
        {layers && (
          <GlassPanel className="layers">
            {(["heat", "traffic", "buildings"] as const).map((k, i) =>
              k === "buildings" &&
              document.querySelector(".atlas")?.getAttribute("data-engine") !==
                "webgl" ? null : (
                <button key={k} onClick={() => set({ [k]: !s[k] })}>
                  {["Zones à risque", "Trafic simulé", "Bâtiments 3D"][i]}
                  {s[k] && <Icon name="tick" />}
                </button>
              ),
            )}
          </GlassPanel>
        )}
        {id >= 0 && !layers && <Info id={id} d={d} s={s} />}
        <div className="analytics">
          {["Retard moyen", "Volume de livraisons"].map((title, i) => (
            <motion.section
              layout
              key={title}
              className={"metric glass " + (mini[i] ? "folded" : "")}
            >
              <button
                className="between"
                aria-expanded={!mini[i]}
                onClick={() =>
                  M(mini.map((v, k) => (k === i ? !v : mobile() ? true : v)))
                }
              >
                {title}
                <Icon name={mini[i] ? "plus" : "minus"} size={16} />
              </button>
              {!mini[i] && (
                <>
                  <div className="between">
                    <strong>
                      {i
                        ? a.done.length
                        : fmt(
                            a.delays.reduce((x, y) => x + y, 0) /
                              (a.delays.filter(Boolean).length || 1),
                          )}
                      <small>{i ? " / 200" : " min"}</small>
                    </strong>
                    <small
                      className={i ? (trend < 0 ? "orange" : "green") : ""}
                    >
                      {i
                        ? (trend >= 0 ? "+" : "") + trend + " sur 5 min"
                        : "Par tournée"}
                    </small>
                  </div>
                  <Suspense>
                    <Chart bars={!i} data={(i ? a.volumes : a.delays).join()} />
                  </Suspense>
                </>
              )}
            </motion.section>
          ))}
        </div>
        <Timeline
          s={s}
          restart={() => {
            reset();
            home();
            C("Tous");
            H(false);
            M([mobile(), mobile()]);
          }}
        />
        <div className="note">Démo PFE indépendante · Données synthétiques</div>
      </main>
    </MotionConfig>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then(() => root.render(<App />))
  .catch(() => root.render(<p>Chargement des tournées impossible.</p>));
