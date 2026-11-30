
"use client";

import { useEffect, useState } from "react";
import {
  Bot, Plus, Play, Square, RotateCw, Trash2,
  Terminal, RefreshCw, UploadCloud
} from "lucide-react";

type BotItem = {
  id: string;
  name: string;
  type: string;
  status: string;
};

export default function Home() {
  const [bots, setBots] = useState<BotItem[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("discord");
  const [file, setFile] = useState<File | null>(null);
  const [requirements, setRequirements] = useState<File | null>(null);
  const [logs, setLogs] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadBots() {
    try {
      const response = await fetch("/api/bots");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setBots(data.bots || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Connection failed");
    }
  }

  useEffect(() => {
    loadBots();
    const timer = setInterval(loadBots, 10000);
    return () => clearInterval(timer);
  }, []);

  async function uploadBot(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setMessage("Choose a Python file first.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const form = new FormData();
      form.append("name", name || file.name.replace(".py", ""));
      form.append("type", type);
      form.append("file", file);
      if (requirements) form.append("requirements", requirements);

      const response = await fetch("/api/bots", {
        method: "POST",
        body: form
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setName("");
      setFile(null);
      setRequirements(null);
      setMessage("Bot uploaded successfully.");
      await loadBots();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function action(id: string, actionName: string) {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/bots/${id}/${actionName}`,
        { method: "POST" }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      if (actionName === "logs") {
        setSelected(id);
        setLogs(data.logs || "No logs available.");
      } else {
        setMessage(data.message || "Action completed.");
      }
      await loadBots();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  const running = bots.filter(b => b.status === "running").length;

  return (
    <main className="dashboard">
      <header className="header">
        <div className="logo">VANTREX<span> BOT HOST</span></div>
        <div className="status">● Runtime dashboard</div>
      </header>

      <section className="hero">
        <p className="muted">CONTROL CENTER / BOT MANAGEMENT</p>
        <h1>Manage your bots.</h1>
        <p className="muted">Upload, deploy and manage your Python bots.</p>
      </section>

      <section className="stats">
        <div className="stat">
          <span className="muted">Total bots</span>
          <strong>{bots.length}</strong>
        </div>
        <div className="stat">
          <span className="muted">Running</span>
          <strong>{running}</strong>
        </div>
        <div className="stat">
          <span className="muted">Stopped / other</span>
          <strong>{bots.length - running}</strong>
        </div>
      </section>

      <section className="panel upload-panel">
        <div className="toolbar">
          <h2><UploadCloud size={20} /> Upload a bot</h2>
        </div>

        <form onSubmit={uploadBot}>
          <label>Bot name</label>
          <input
            placeholder="My Discord Bot"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <label>Bot platform</label>
          <select value={type} onChange={e => setType(e.target.value)}>
            <option value="discord">Discord</option>
            <option value="telegram">Telegram</option>
          </select>

          <label>Python file (.py)</label>
          <input
            type="file"
            accept=".py"
            onChange={e => setFile(e.target.files?.[0] || null)}
          />

          <label>requirements.txt (optional)</label>
          <input
            type="file"
            accept=".txt"
            onChange={e => setRequirements(e.target.files?.[0] || null)}
          />

          <button className="primary" disabled={busy}>
            <Plus size={17} /> Upload bot
          </button>
        </form>
        {message && <p className="muted">{message}</p>}
      </section>

      <section>
        <div className="toolbar">
          <h2><Bot size={21} /> Your bots</h2>
          <button className="secondary" onClick={loadBots}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="bot-list">
          {bots.length === 0 && (
            <div className="panel muted">No bots uploaded yet.</div>
          )}

          {bots.map(bot => (
            <article className="panel bot" key={bot.id}>
              <div>
                <h3>{bot.name}</h3>
                <span className="muted">
                  {bot.type.toUpperCase()} · {bot.status}
                </span>
              </div>

              <div className="bot-actions">
                <button className="secondary" disabled={busy}
                  onClick={() => action(bot.id, "start")}>
                  <Play size={15} /> Start
                </button>
                <button className="secondary" disabled={busy}
                  onClick={() => action(bot.id, "stop")}>
                  <Square size={15} /> Stop
                </button>
                <button className="secondary" disabled={busy}
                  onClick={() => action(bot.id, "restart")}>
                  <RotateCw size={15} /> Restart
                </button>
                <button className="secondary" disabled={busy}
                  onClick={() => action(bot.id, "logs")}>
                  <Terminal size={15} /> Logs
                </button>
                <button className="secondary" disabled={busy}
                  onClick={() => {
                    if (confirm(`Delete ${bot.name}?`)) action(bot.id, "delete");
                  }}>
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selected && (
        <section className="panel logs-panel">
          <div className="toolbar">
            <h2>Bot logs</h2>
            <button className="secondary" onClick={() => setSelected("")}>
              Close
            </button>
          </div>
          <pre>{logs}</pre>
        </section>
      )}
    </main>
  );
}
