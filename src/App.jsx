import { useEffect, useMemo, useState } from "react";
import config from "../config.json";
import { mockCollections } from "./data/mockCollections";

const colorBand = ["#d2a93a", "#1a6a46", "#2f3e60", "#6a5330"];

export default function App() {
  const configuredConnections = Array.isArray(config.mongo)
    ? config.mongo
    : config.mongo
    ? [config.mongo]
    : [];
  const defaultConnection = {
    name: "local",
    label: "Localhost",
    url: "mongodb://root:examplepassword@127.0.0.1:27017",
    user: "root",
    password: "examplepassword",
    database: "admin"
  };
  const connectionOptions = configuredConnections.length ? configuredConnections : [defaultConnection];
  const fallbackConnection = connectionOptions[0];
  const fallbackCollection = mockCollections[0];
  const [selectedName, setSelectedName] = useState(fallbackCollection.name);
  const [activeConnectionName, setActiveConnectionName] = useState(fallbackConnection.name);
  const [connectionState, setConnectionState] = useState("idle"); // idle | saving | saved | error
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [useMock, setUseMock] = useState(false);
  const [collections, setCollections] = useState(mockCollections);
  const [items, setItems] = useState(fallbackCollection.items);
  const [fields, setFields] = useState(fallbackCollection.fields);
  const [loadState, setLoadState] = useState("idle"); // idle | loading | error
  const [lastError, setLastError] = useState(null);
  const [commandText, setCommandText] = useState('{\n  "ping": 1\n}');
  const [commandResult, setCommandResult] = useState(null);
  const [commandState, setCommandState] = useState("idle"); // idle | running | error | done
  const [cart, setCart] = useState([]);
  const [cartAction, setCartAction] = useState("view"); // view | delete
  const [cartResult, setCartResult] = useState(null);
  const [cartState, setCartState] = useState("idle"); // idle | running | error | done
  const [debugOpen, setDebugOpen] = useState(false);
  const activeConnection = useMemo(() => {
    return (
      connectionOptions.find((entry) => entry.name === activeConnectionName) ||
      connectionOptions[0] ||
      fallbackConnection
    );
  }, [activeConnectionName, connectionOptions, fallbackConnection]);
  const limit = config.ui?.defaultLimit ?? 10;

  const selectedCollection = useMemo(() => {
    return (
      collections.find((collection) => collection.name === selectedName) ||
      collections[0] ||
      fallbackCollection
    );
  }, [selectedName, collections]);

  useEffect(() => {
    setCart([]);
    setCartResult(null);
    setCartState("idle");
  }, [selectedName, useMock]);

  const handleSelectConnection = async (name) => {
    setConnectionState("saving");
    try {
      const res = await fetch("/api/connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setConnectionState("saved");
      setActiveConnectionName(name);
      setUseMock(false);
      setConnectionOpen(false);
      fetchCollections();
      setLastError(null);
      setTimeout(() => setConnectionState("idle"), 1400);
    } catch (err) {
      console.error(err);
      setConnectionState("error");
      setLastError(err.message);
      setTimeout(() => setConnectionState("idle"), 1800);
    }
  };

  const fetchCollections = async () => {
    setLoadState("loading");
    try {
      const res = await fetch("/api/collections");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const mapped = (payload.collections || []).map((name, index) => ({
        name,
        label: name,
        accent: colorBand[index % colorBand.length],
        fields: [],
        items: []
      }));
      if (!mapped.length) throw new Error("No collections");
      setCollections(mapped);
      setSelectedName(mapped[0].name);
      setUseMock(false);
      setLoadState("idle");
      setLastError(null);
    } catch (err) {
      console.error("Falling back to mock", err);
      setLastError(err.message);
      setCollections(mockCollections);
      setSelectedName(mockCollections[0].name);
      setUseMock(true);
      setLoadState("error");
      setFields(mockCollections[0].fields);
      setItems(mockCollections[0].items.slice(0, limit));
    }
  };

  const fetchCollectionItems = async (name) => {
    if (useMock) {
      const local = mockCollections.find((c) => c.name === name) || mockCollections[0];
      setFields(local.fields);
      setItems(local.items.slice(0, limit));
      return;
    }
    setLoadState("loading");
    try {
      const res = await fetch(`/api/collections/${encodeURIComponent(name)}?limit=${limit}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      setFields(payload.fields || []);
      setItems(payload.items || []);
      setLoadState("idle");
      setLastError(null);
    } catch (err) {
      console.error(err);
      setLastError(err.message);
      setLoadState("error");
    }
  };

  const runCommand = async () => {
    let parsed;
    try {
      parsed = JSON.parse(commandText);
    } catch (err) {
      setCommandState("error");
      setCommandResult({ error: "Invalid JSON" });
      return;
    }
    setCommandState("running");
    try {
      const res = await fetch("/api/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: parsed })
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }
      setCommandResult(payload.result);
      setCommandState("done");
    } catch (err) {
      console.error(err);
      setCommandResult({ error: err.message });
      setCommandState("error");
    }
  };

  useEffect(() => {
    if (useMock) {
      setCollections(mockCollections);
      setSelectedName(mockCollections[0].name);
      setFields(mockCollections[0].fields);
      setItems(mockCollections[0].items.slice(0, limit));
      return;
    }
    fetchCollections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConnectionName, useMock]);

  useEffect(() => {
    fetchCollectionItems(selectedCollection.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCollection.name, useMock]);

  const toggleCartItem = (id) => {
    setCart((prev) => {
      if (prev.includes(id)) {
        return prev.filter((itemId) => itemId !== id);
      }
      return [...prev, id];
    });
  };

  const runCartAction = async () => {
    if (!cart.length) {
      setCartResult({ error: "Cart is empty" });
      setCartState("error");
      return;
    }
    if (useMock) {
      const local =
        mockCollections.find((c) => c.name === selectedCollection.name) || mockCollections[0];
      if (cartAction === "delete") {
        setCartResult({ ok: true, deletedCount: cart.length, mode: "mock" });
      } else {
        const filtered = (local.items || []).filter((item) => cart.includes(item._id));
        setCartResult({ ok: true, items: filtered, mode: "mock" });
      }
      setCartState("done");
      return;
    }
    setCartState("running");
    try {
      const res = await fetch(`/api/collections/${encodeURIComponent(selectedCollection.name)}/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: cart, action: cartAction })
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }
      setCartResult(payload);
      setCartState("done");
      if (cartAction === "delete") {
        fetchCollectionItems(selectedCollection.name);
      }
    } catch (err) {
      console.error(err);
      setCartResult({ error: err.message });
      setCartState("error");
    }
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-block">
          <div className="orb" />
          <div>
            <div className="eyebrow">db-flows</div>
            <div className="title">Mongo switcher</div>
          </div>
        </div>
        <div className="connection-toolbar">
          <button
            type="button"
            className="toolbar-pill"
            onClick={() => setConnectionOpen((prev) => !prev)}
            aria-expanded={connectionOpen}
          >
            <span className="pill mini muted">{connectionState}</span>
            <span className="pill mini">{useMock ? "Mock" : "Live"}</span>
            <span className="pill mini">
              Active: <strong>{activeConnection.label || activeConnection.name}</strong>
            </span>
            <span className="chevron">{connectionOpen ? "▴" : "▾"}</span>
          </button>
          {connectionOpen && (
            <div className="connection-panel floating">
              <div className="connection-panel__header">
                <div className="eyebrow">Connections</div>
                <div className="connection-state">
                  Active: <strong>{activeConnection.label || activeConnection.name}</strong>
                  <span className="pill mini muted">State: {connectionState}</span>
                </div>
              </div>
              <div className="connection-options">
                {connectionOptions.map((entry) => (
                  <label
                    key={entry.name}
                    className={`connection-card ${
                      activeConnection.name === entry.name ? "active" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="connection"
                      value={entry.name}
                      checked={activeConnection.name === entry.name}
                      onChange={() => handleSelectConnection(entry.name)}
                    />
                    <div className="connection-card__title">{entry.label || entry.name}</div>
                    <div className="connection-card__meta mono">{entry.url}</div>
                    <div className="connection-card__meta">
                      user <strong>{entry.user || "root"}</strong> · db{" "}
                      <strong>{entry.database || "admin"}</strong>
                    </div>
                  </label>
                ))}
              </div>
              <div className="connection-actions">
                <button
                  type="button"
                  className={`save-btn ${useMock ? "ghost" : ""}`}
                  onClick={() => setUseMock((prev) => !prev)}
                >
                  {useMock ? "Using mock" : "Use mock"}
                </button>
                <button type="button" className="save-btn ghost" onClick={() => setConnectionOpen(false)}>
                  Collapse
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="debug-toolbar">
          <button
            type="button"
            className="toolbar-pill"
            onClick={() => setDebugOpen((prev) => !prev)}
            aria-expanded={debugOpen}
          >
            <span className="pill mini muted">Debug</span>
            <span className="pill mini">
              {useMock ? "mock" : "live"} · load {loadState} · sel {selectedCollection.name} · coll{" "}
              {collections.length} · items {items.length}
            </span>
            <span className="chevron">{debugOpen ? "▴" : "▾"}</span>
          </button>
          {debugOpen && (
            <div className="debug-panel floating">
              <div className="debug-grid">
                <div className="debug-row">
                  <span className="debug-key">Mode</span>
                  <span className="debug-value">{useMock ? "mock" : "live"}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Load state</span>
                  <span className="debug-value">{loadState}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Collections</span>
                  <span className="debug-value">{collections.length}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Selected</span>
                  <span className="debug-value">{selectedCollection.name}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Items shown</span>
                  <span className="debug-value">{items.length}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Connection</span>
                  <span className="debug-value">{activeConnection.name}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">URL</span>
                  <span className="debug-value mono">{activeConnection.url}</span>
                </div>
                <div className="debug-row">
                  <span className="debug-key">Last error</span>
                  <span className="debug-value mono">{lastError || "none"}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="eyebrow">Collections</div>
            <div className="sidebar-title">
              Tables {useMock ? "(mock)" : "(live)"}
              {loadState === "loading" && " · loading"}
            </div>
          </div>
          <div className="sidebar-list">
            {collections.map((collection, index) => (
              <button
                key={collection.name}
                type="button"
                className={`sidebar-card ${
                  selectedCollection.name === collection.name ? "active" : ""
                }`}
                style={{
                  background: `linear-gradient(145deg, ${
                    colorBand[index % colorBand.length]
                  } 0%, rgba(18, 23, 33, 0.6) 80%)`
                }}
                onClick={() => setSelectedName(collection.name)}
              >
                <div className="sidebar-card__title">{collection.label}</div>
                <div className="sidebar-card__meta">{collection.name}</div>
              </button>
            ))}
          </div>
        </aside>

        <section className="panel items-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Items</div>
              <div className="panel-title">
                Showing first {Math.min(limit, items.length)} of {items.length}
              </div>
            </div>
          </div>
          <div className="items-grid">
            {items.slice(0, limit).map((item) => (
              <article
                className="item-card"
                key={(item._id || item.id || Math.random()).toString()}
              >
                {(() => {
                  const itemId = item._id || item.id || "unknown";
                  const inCart = cart.includes(itemId);
                  return (
                    <div className="item-card__header">
                      <div className="item-id">
                        {String(itemId).slice(0, 8)}
                        <span className="item-id-tail">{String(itemId).slice(8, 16)}</span>
                      </div>
                      <button
                        type="button"
                        className={`pill mini ${inCart ? "active" : ""}`}
                        onClick={() => toggleCartItem(itemId)}
                      >
                        {inCart ? "Remove" : "Add"}
                      </button>
                    </div>
                  );
                })()}
                {Object.entries(item).map(([key, value]) => (
                  <div className="item-row" key={key}>
                    <div className="item-key">{key}</div>
                    <div className="item-value">
                      {typeof value === "string" ? value : JSON.stringify(value)}
                    </div>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </section>

        <section className="panel fields-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Fields</div>
              <div className="panel-title">{selectedCollection.label}</div>
            </div>
            <div className="badge">{fields.length}</div>
          </div>
          <div className="fields-list">
            {fields.map((field) => (
              <div className="field-row" key={field.name}>
                <div className="field-name">{field.name}</div>
                <div className="field-type">{field.type}</div>
                <div className="field-notes">{field.notes}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel cart-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Cart</div>
              <div className="panel-title">Selected items</div>
            </div>
            <div className="badge">{cart.length}</div>
          </div>
          <div className="cart-list">
            {cart.length === 0 && <div className="helper-text">Tap “Add” on items to collect IDs.</div>}
            {cart.map((id) => (
              <div className="cart-row" key={id}>
                <span className="mono">{String(id)}</span>
                <button type="button" className="pill mini" onClick={() => toggleCartItem(id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="cart-actions">
            <label className="pill mini toggle">
              <input
                type="radio"
                name="cart-action"
                value="view"
                checked={cartAction === "view"}
                onChange={() => setCartAction("view")}
              />
              View
            </label>
            <label className="pill mini toggle">
              <input
                type="radio"
                name="cart-action"
                value="delete"
                checked={cartAction === "delete"}
                onChange={() => setCartAction("delete")}
              />
              Delete
            </label>
            <button
              type="button"
              className="save-btn"
              onClick={runCartAction}
              disabled={cartState === "running"}
            >
              {cartState === "running" ? "Running..." : "Run action"}
            </button>
            <div className="cart-status">
              Status: {cartState} {cartResult?.error ? `· ${cartResult.error}` : ""}
            </div>
          </div>
          <div className="cart-result">
            <div className="eyebrow">Result</div>
            <pre>{cartResult ? JSON.stringify(cartResult, null, 2) : "No result yet."}</pre>
          </div>
        </section>

        <section className="panel command-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">Commands</div>
              <div className="panel-title">Send Mongo commands</div>
              <div className="helper-text">
                Enter a Mongo command document (JSON). Examples: {"{"}"ping":1{"}"} or {"{"}"delete":"collection","deletes":[{"{"}"q":{"{"}"_id":"..."}{"}"},"limit":1{"}"}]{"}"}.
              </div>
            </div>
          </div>
          <div className="command-grid">
            <textarea
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              spellCheck={false}
            />
            <div className="command-actions">
              <button
                type="button"
                className="save-btn"
                onClick={runCommand}
                disabled={commandState === "running"}
              >
                {commandState === "running"
                  ? "Running..."
                  : commandState === "done"
                  ? "Run again"
                  : "Run"}
              </button>
              <div className="command-status">
                Status: {commandState}{" "}
                {commandResult?.error ? `· ${commandResult.error}` : ""}
              </div>
            </div>
            <div className="command-result">
              <div className="eyebrow">Result</div>
              <pre>{commandResult ? JSON.stringify(commandResult, null, 2) : "No result yet."}</pre>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
