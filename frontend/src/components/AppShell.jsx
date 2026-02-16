import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../auth/AuthContext";
import { startHeartbeat } from "../api/presence";
import http from "../api/http";

function NavLink({ to, children }) {
  return (
    <Link
      to={to}
      className="text-sm text-zinc-200 hover:text-white transition-colors"
    >
      {children}
    </Link>
  );
}

function ChatLink({ count }) {
  return (
    <Link to="/chat" className="text-sm text-zinc-200 hover:text-white transition-colors flex items-center gap-2">
      <span>Chat</span>
      {count > 0 ? (
        <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs text-blue-200 border border-blue-500/20">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const stop = startHeartbeat();
    return () => stop();
  }, []);

  useEffect(() => {
    let alive = true;

    async function loadUnread() {
      try {
        const res = await http.get("/api/chat/unread/");
        if (alive) setUnread(Number(res.data?.total_unread || 0));
      } catch {
        if (alive) setUnread(0);
      }
    }

    loadUnread();
    const id = setInterval(loadUnread, 5000);

    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  function onLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute top-40 -right-40 h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-3xl" />
      </div>

      <header className="relative z-10 border-b border-white/10 bg-zinc-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/10" />
            <div>
              <p className="text-base font-semibold leading-none">OnCoach</p>
              <p className="text-xs text-zinc-400 leading-none mt-1">
                Painel {user?.tipo_conta === "PERSONAL" ? "do Personal" : "do Aluno"}
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5">
            <NavLink to="/">Dashboard</NavLink>
            <ChatLink count={unread} />
            <NavLink to="/profile">Perfil</NavLink>

            {user?.tipo_conta === "PERSONAL" ? (
              <>
                <NavLink to="/exercises">Exercícios</NavLink>
                <NavLink to="/personal-training">Treinos por aluno</NavLink>
                <NavLink to="/personal-logs">Acompanhamento</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/student-exercises">Exercícios</NavLink>
                <NavLink to="/my-training">Treino de hoje</NavLink>
                <NavLink to="/my-week">Planejamento semanal</NavLink>
                <NavLink to="/my-logs">Meus registros</NavLink>
                <NavLink to="/my-progress">Progresso</NavLink>
              </>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium leading-none">{user?.username}</p>
              <p className="text-xs text-zinc-400 mt-1">{user?.tipo_conta}</p>
            </div>

            <button
              onClick={onLogout}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 transition"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-10">
        <div className="border-t border-white/10 pt-6 text-xs text-zinc-500">
          OnCoach • Desenvolvido por Luan Scolfaro
        </div>
      </footer>
    </div>
  );
}
