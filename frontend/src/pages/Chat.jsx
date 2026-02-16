import { useContext, useEffect, useMemo, useRef, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Badge, Alert } from "../components/ui";
import { AuthContext } from "../auth/AuthContext";
import { Link } from "react-router-dom";

function getAccessToken() {
  return (
    localStorage.getItem("access") ||
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    ""
  );
}

function wsBaseFromEnv() {
  const api = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
  return api.replace("https://", "wss://").replace("http://", "ws://");
}

function wsUrl(threadId) {
  const token = getAccessToken();
  return `${wsBaseFromEnv()}/ws/chat/${threadId}/?token=${encodeURIComponent(token)}`;
}

function AvatarSocial({ src, online, size = 40 }) {
  const s = `${size}px`;
  return (
    <div className="relative" style={{ width: s, height: s }}>
      <div className="overflow-hidden rounded-full border border-white/10 bg-white/5" style={{ width: s, height: s }}>
        {src ? <img src={src} alt="avatar" className="h-full w-full object-cover" /> : null}
      </div>
      <span
        className={[
          "absolute bottom-0 right-0 rounded-full border-2 border-zinc-950",
          online ? "bg-emerald-500" : "bg-zinc-500",
        ].join(" ")}
        style={{ width: "12px", height: "12px" }}
        title={online ? "Online" : "Offline"}
      />
    </div>
  );
}

export default function Chat() {
  const { user } = useContext(AuthContext);

  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);

  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");

  const [tab, setTab] = useState("threads");
  const [students, setStudents] = useState([]);

  const [otherTyping, setOtherTyping] = useState(false);
  const [imageFile, setImageFile] = useState(null);

  const wsRef = useRef(null);
  const typingTimerRef = useRef(null);
  const bottomRef = useRef(null);

  async function loadThreads() {
    const res = await http.get("/api/chat/threads/");
    setThreads(res.data);
    return res.data;
  }

  async function loadStudents() {
    if (user?.tipo_conta !== "PERSONAL") return;
    try {
      const res = await http.get("/api/training/personal-students/");
      setStudents(res.data);
    } catch {
      setStudents([]);
    }
  }

  async function ensureDefaultThread() {
    try {
      if (user?.tipo_conta === "ALUNO") {
        const link = await http.get("/api/training/my-link/");
        const personalId = link.data?.personal_id;
        if (!personalId) return;

        const created = await http.post("/api/chat/threads/", { other_user_id: personalId });
        setActive(created.data.id);
        await loadThreads();
        return;
      }

      const t = await loadThreads();
      if (t.length > 0) setActive(t[0].id);
      await loadStudents();
    } catch {
      await loadThreads();
      await loadStudents();
    }
  }

  async function loadMessages(threadId) {
    if (!threadId) return;
    const res = await http.get(`/api/chat/threads/${threadId}/messages/?limit=200`);
    setMessages(res.data);
  }

  async function markReadHTTP(threadId) {
    if (!threadId) return;
    await http.post(`/api/chat/threads/${threadId}/read/`).catch(() => {});
  }

  function connectWS(threadId) {
    if (!threadId) return;

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const url = wsUrl(threadId);
    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log("[WS] conectado:", url);
      ws.send(JSON.stringify({ type: "read" }));
    };

    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);

      if (data.type === "typing") {
        setOtherTyping(Boolean(data.typing));
        return;
      }

      if (data.type === "read") {
        setOtherTyping(false);
        loadThreads();
        return;
      }

      if (data.type === "message") {
        const m = data.message;
        setMessages((prev) => {
          if (prev.some((x) => x.id === m.id)) return prev;
          return [...prev, m];
        });
        loadThreads();
        return;
      }
    };

    ws.onclose = (e) => {
      console.log("[WS] fechado:", e.code, e.reason);
      wsRef.current = null;
      setOtherTyping(false);
    };

    ws.onerror = (e) => {
      console.log("[WS] erro:", e);
      // se der erro, a conversa ainda funciona por HTTP
    };

    wsRef.current = ws;
  }

  useEffect(() => {
    ensureDefaultThread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!active) return;

    loadMessages(active);
    markReadHTTP(active);
    connectWS(active);

    return () => {
      if (wsRef.current) wsRef.current.close();
      wsRef.current = null;
    };
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, otherTyping]);

  // digitando em tempo real (com debounce)
  useEffect(() => {
    if (!active || !wsRef.current) return;

    const typing = text.trim().length > 0;

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

    typingTimerRef.current = setTimeout(() => {
      if (wsRef.current && wsRef.current.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: "typing", typing }));
      }
    }, 200);

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [text, active]);

  const activeThread = useMemo(() => threads.find((t) => t.id === active), [threads, active]);
  const other = activeThread?.other_profile;
  const otherOnline = Boolean(other?.is_online);

  async function openStudentThread(studentId) {
    setMsg("");
    try {
      const created = await http.post("/api/chat/threads/", { other_user_id: studentId });
      setActive(created.data.id);
      setTab("threads");
      await loadThreads();
      await loadMessages(created.data.id);
      await markReadHTTP(created.data.id);
    } catch {
      setMsg("Não foi possível abrir a conversa com esse aluno.");
    }
  }

  function optimisticAdd(textValue) {
    const tempId = `tmp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      thread: active,
      sender_id: user?.id,
      sender_username: user?.username || "Você",
      text: textValue,
      image_url: null,
      created_at: new Date().toISOString(),
      _optimistic: true,
    };
    setMessages((prev) => [...prev, optimistic]);
  }

  async function send(e) {
    e.preventDefault();
    setMsg("");

    if (!active) return;

    const cleanText = text.trim();
    const hasText = cleanText.length > 0;
    const hasImage = Boolean(imageFile);

    if (!hasText && !hasImage) return;

    try {
      if (hasImage) {
        const fd = new FormData();
        fd.append("text", cleanText);
        fd.append("image", imageFile);

        await http.post(`/api/chat/threads/${active}/send/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        optimisticAdd(cleanText);

        if (wsRef.current && wsRef.current.readyState === 1) {
          wsRef.current.send(JSON.stringify({ type: "message", text: cleanText }));
        } else {
          await http.post(`/api/chat/threads/${active}/send/`, { text: cleanText });
        }
      }

      setText("");
      setImageFile(null);

      await markReadHTTP(active);

      if (wsRef.current && wsRef.current.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: "typing", typing: false }));
      }

      loadThreads();
    } catch {
      setMsg("Não foi possível enviar a mensagem.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Chat</h1>
          <p className="text-sm text-zinc-400 mt-1">Tempo real com WebSocket.</p>
        </div>
        <Badge>Mensagens</Badge>
      </div>

      {msg ? <Alert tone="danger">{msg}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader
            title="Conversas"
            subtitle={user?.tipo_conta === "PERSONAL" ? "Conversas e alunos vinculados." : "Selecione para abrir."}
            right={
              user?.tipo_conta === "PERSONAL" ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => setTab("threads")}
                    className={[
                      "rounded-xl border px-3 py-2 text-xs transition",
                      tab === "threads"
                        ? "border-blue-500/30 bg-blue-500/10"
                        : "border-white/10 bg-white/5 hover:bg-white/10",
                    ].join(" ")}
                  >
                    Conversas
                  </button>
                  <button
                    onClick={() => {
                      setTab("students");
                      loadStudents();
                    }}
                    className={[
                      "rounded-xl border px-3 py-2 text-xs transition",
                      tab === "students"
                        ? "border-blue-500/30 bg-blue-500/10"
                        : "border-white/10 bg-white/5 hover:bg-white/10",
                    ].join(" ")}
                  >
                    Meus alunos
                  </button>
                </div>
              ) : null
            }
          />
          <CardContent className="space-y-3">
            {tab === "students" && user?.tipo_conta === "PERSONAL" ? (
              students.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  Nenhum aluno vinculado ainda.
                </div>
              ) : (
                students.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => openStudentThread(s.id)}
                    className="w-full text-left rounded-2xl border border-white/10 bg-zinc-950/40 p-3 hover:bg-white/5 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{s.username}</div>
                        <div className="text-xs text-zinc-400 mt-1">Clique para abrir a conversa</div>
                      </div>
                      <Badge className="bg-white/5">Abrir</Badge>
                    </div>
                  </button>
                ))
              )
            ) : threads.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Nenhuma conversa ainda.
              </div>
            ) : (
              threads.map((t) => {
                const p = t.other_profile;
                const online = Boolean(p?.is_online);
                const unread = Number(t.unread_count || 0);

                return (
                  <button
                    key={t.id}
                    onClick={async () => {
                      setActive(t.id);
                      await markReadHTTP(t.id);
                      await loadThreads();
                    }}
                    className={[
                      "w-full text-left rounded-2xl border p-3 transition",
                      active === t.id
                        ? "border-blue-500/30 bg-blue-500/10"
                        : "border-white/10 bg-zinc-950/40 hover:bg-white/5",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <AvatarSocial src={p?.avatar_url} online={online} size={40} />
                        <div>
                          <div className="font-semibold flex items-center gap-2">
                            {p?.display_name || p?.username || "Usuário"}
                            {unread > 0 ? (
                              <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs text-blue-200 border border-blue-500/20">
                                {unread}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-xs text-zinc-400 mt-1">
                            {t.last_message?.has_image
                              ? "📷 imagem"
                              : (t.last_message?.text ? t.last_message.text.slice(0, 28) : "Sem mensagens")}
                          </div>
                        </div>
                      </div>
                      <Badge className={online ? "bg-emerald-500/10" : "bg-white/5"}>
                        {online ? "Online" : "Offline"}
                      </Badge>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title={other?.display_name || other?.username || "Conversa"}
            subtitle={otherTyping ? "digitando..." : (otherOnline ? "Online agora" : "Offline")}
            right={
              other ? (
                <div className="flex items-center gap-2">
                  <Link
                    to={`/users/${other.id}`}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10 transition"
                    title="Ver perfil"
                  >
                    Ver perfil
                  </Link>
                  {other?.cref ? <Badge className="bg-white/5">CREF: {other.cref}</Badge> : <Badge className="bg-white/5">Chat</Badge>}
                </div>
              ) : (
                <Badge className="bg-white/5">Chat</Badge>
              )
            }
          />
          <CardContent className="space-y-4">
            <div className="h-[420px] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950/40 p-4 space-y-3">
              {!active ? (
                <div className="text-sm text-zinc-300">Selecione uma conversa.</div>
              ) : messages.length === 0 ? (
                <div className="text-sm text-zinc-300">Sem mensagens ainda.</div>
              ) : (
                messages.map((m) => (
                  <MessageBubble key={m.id} m={m} myId={user?.id} />
                ))
              )}
              <div ref={bottomRef} />
            </div>

            {imageFile ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-zinc-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span>📷</span>
                  <span className="truncate">{imageFile.name}</span>
                </div>
                <button
                  onClick={() => setImageFile(null)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10 transition"
                >
                  Remover
                </button>
              </div>
            ) : null}

            <form onSubmit={send} className="flex gap-2 items-center">
              <label className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 transition cursor-pointer">
                📷
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  disabled={!active}
                />
              </label>

              <Input
                placeholder="Digite sua mensagem..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={!active}
              />
              <Button type="submit" disabled={!active}>Enviar</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MessageBubble({ m, myId }) {
  const mine = myId && m.sender_id === myId;
  const optimistic = Boolean(m._optimistic);

  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <div
        className={[
          "max-w-[85%] rounded-2xl border p-3",
          mine ? "border-blue-500/20 bg-blue-500/10" : "border-white/10 bg-white/5",
          optimistic ? "opacity-80" : "",
        ].join(" ")}
      >
        <div className="text-xs text-zinc-400 flex justify-between gap-4">
          <span>{mine ? "Você" : m.sender_username}</span>
          <span>{new Date(m.created_at).toLocaleString()}</span>
        </div>

        {m.image_url ? (
          <a href={m.image_url} target="_blank" rel="noreferrer" className="block mt-2">
            <img
              src={m.image_url}
              alt="imagem"
              className="max-h-[260px] rounded-xl border border-white/10 object-cover"
            />
          </a>
        ) : null}

        {m.text ? (
          <div className="text-sm text-zinc-100 mt-2 whitespace-pre-wrap">{m.text}</div>
        ) : null}
      </div>
    </div>
  );
}
