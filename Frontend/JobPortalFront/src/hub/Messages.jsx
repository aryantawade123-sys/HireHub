import { useEffect, useRef, useState, useContext } from "react";
import { Link, Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { Bell, MessageSquare } from "lucide-react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { Client } from "@stomp/stompjs";
import api from "../api/client";
import url from "../api/config";
import { toast } from "react-toastify";
function useFeed(path) {
  const [data, setData] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true,
      version = 0;
    async function load() {
      if (!path) return;
      const seq = ++version;
      try {
        const r = await api.get(path);
        if (active && seq === version) {
          setData(r.data);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      }
    }
    load();
    window.addEventListener("hub-update", load);
    if (path?.startsWith("/api/chat/")) window.addEventListener("chat-update", load);
    const timer = path?.startsWith("/api/chat/") ? setInterval(load, 20000) : null;
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("hub-update", load);
      window.removeEventListener("chat-update", load);
    };
  }, [path]);
  return [data, error];
}
const refresh = () => window.dispatchEvent(new Event("hub-update"));
export function Inbox() {
  const [open, toggle] = useState(false);
  const [items, error] = useFeed("/api/notifications");
  const count = items.filter((n) => !n.seen).length;
  const ref = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    let delay = 1000;
    let lastId;
    fetchEventSource(url + "/api/notifications/stream", {
      signal: controller.signal,
      openWhenHidden: true,
      fetch: (path, options) => {
        const headers = new Headers(options.headers);
        headers.set("Authorization", "Bearer " + localStorage.getItem("token"));
        return fetch(path, { ...options, headers });
      },
      async onopen(response) {
        if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream")) {
          if (response.status === 401) refresh();
          throw new Error("Notification stream unavailable");
        }
        delay = 1000;
      },
      onmessage(event) {
        if (event.event === "ready") return refresh();
        if (event.event !== "notification" || lastId === event.id) return;
        const item = JSON.parse(event.data);
        lastId = event.id;
        toast.info(item.message, { toastId: "alert-" + item.id });
        window.dispatchEvent(new CustomEvent("hirehub-notification", { detail: item }));
        refresh();
      },
      onclose() { throw new Error("Reconnect"); },
      onerror() {
        const retry = delay;
        delay = Math.min(30000, delay * 2);
        return retry;
      },
    });
    const client = new Client({
      webSocketFactory: () =>
        new WebSocket(url.replace(/^http/, "ws") + "/ws-chat", [
          "v12.stomp",
          "jwt." + localStorage.getItem("token"),
        ]),
      reconnectDelay: 10000,
      onConnect: () => client.subscribe("/user/queue/events", () => window.dispatchEvent(new Event("chat-update"))),
    });
    client.activate();
    function close(e) {
      if (e.key === "Escape" || (e.type === "pointerdown" && !ref.current.contains(e.target)))
        toggle(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      controller.abort();
      client.deactivate();
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  async function mark(path) {
    try {
      await api.patch("/api/notifications/" + path);
      refresh();
    } catch {
      toast.error("Could not update notifications");
    }
  }
  return (
    <>
      <Link
        className="p-2 hover:bg-blue-50 rounded-lg"
        title="Messages"
        aria-label="Messages"
        to="/messages"
      >
        <MessageSquare size={20} />
      </Link>
      <div ref={ref} className="relative">
        <button
          className="relative p-2 cursor-pointer"
          aria-expanded={open}
          aria-label="Notifications"
          onClick={() => toggle(!open)}
        >
          <Bell size={20} />
          {count > 0 && (
            <b className="absolute top-0 right-0 rounded-full text-white bg-blue-600 px-1 text-xs">
              {count}
            </b>
          )}
        </button>
        {open && (
          <div className="hh panel stack absolute -right-14 top-full z-50 w-[min(86vw,340px)] max-h-[70vh] overflow-auto">
            <h2>Notifications</h2>
            {error ? (
              <button onClick={refresh}>Retry</button>
            ) : !items.length ? (
              <small>You're all caught up.</small>
            ) : (
              <>
                <button onClick={() => mark("read-all")}>Mark all read</button>
                {items.map((n) =>
                  n.seen ? (
                    <p key={n.id}>{n.message}</p>
                  ) : (
                    <button key={n.id} onClick={() => mark(n.id + "/read")}>
                      {n.message}
                    </button>
                  ),
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
function Thread({ room }) {
  const path = "/api/chat/rooms/" + room.id + "/messages";
  const [messages, error] = useFeed(path);
  const [text, setText] = useState("");
  const [busy, wait] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages.length]);
  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    wait(true);
    try {
      await api.post(path, { content: text });
      setText("");
      refresh();
    } catch {
      toast.error("Message could not be sent. Check application status.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel stack">
      <h2>{room.label}</h2>
      <div ref={ref} className="stream">
        {error
          ? "Conversation unavailable"
          : !messages.length
            ? "Introduce yourself to start the conversation."
            : messages.map((m) => (
                <div key={m.id} className={"bubble " + (m.mine ? "mine" : "")}>
                  {m.content}
                  <div className="text-xs opacity-80">
                    {new Date(m.sentAt).toLocaleString()} {m.mine && m.isRead ? "· Read" : ""}
                  </div>
                </div>
              ))}
      </div>
      <form onSubmit={send} className="row">
        <input
          className="flex-1"
          aria-label="Message"
          placeholder="Type a message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          required
        />
        <button className="primary" disabled={busy}>
          Send
        </button>
      </form>
    </section>
  );
}
export default function Messages() {
  const { user, initializing } = useContext(AuthContext);
  const [rooms, error] = useFeed(user ? "/api/chat/rooms" : null);
  const [id, select] = useState(null);
  const room = rooms.find((r) => r.id === id) || rooms[0];
  if (initializing) return null;
  if (!user) return <Navigate to="/" />;
  return (
    <main className="hh frame stack">
      <h1>Messages</h1>
      {error ? (
        <button onClick={refresh}>Retry loading conversations</button>
      ) : room ? (
        <div className="split">
          <aside className="panel stack">
            {rooms.map((r) => (
              <button
                className={room.id === r.id ? "primary" : ""}
                key={r.id}
                onClick={() => select(r.id)}
              >
                {r.label}
              </button>
            ))}
          </aside>
          <Thread key={room.id} room={room} />
        </div>
      ) : (
        <p className="panel">
          Conversations open when an application reaches Reviewed, Interview or Offered.
        </p>
      )}
    </main>
  );
}
