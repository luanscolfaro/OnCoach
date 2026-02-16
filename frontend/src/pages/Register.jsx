import { useState } from "react";
import http from "../api/http";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [tipoConta, setTipoConta] = useState("ALUNO");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    try {
      await http.post("/api/register/", {
        username,
        email,
        password,
        tipo_conta: tipoConta,
      });
      navigate("/login");
    } catch {
      setErr("Não foi possível cadastrar. Verifique os dados.");
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/10" />
          <h1 className="mt-4 text-2xl font-semibold">Criar conta</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Cadastre-se como Personal ou Aluno.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-sm text-zinc-300">Usuário</label>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm outline-none focus:border-blue-500/60"
                placeholder="Seu usuário"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">E-mail</label>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm outline-none focus:border-blue-500/60"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Tipo de conta</label>
              <select
                className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm outline-none focus:border-blue-500/60"
                value={tipoConta}
                onChange={(e) => setTipoConta(e.target.value)}
              >
                <option value="PERSONAL">Personal</option>
                <option value="ALUNO">Aluno</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-zinc-300">Senha</label>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm outline-none focus:border-blue-500/60"
                placeholder="Crie uma senha"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {err ? (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {err}
              </div>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-3 text-sm font-semibold hover:opacity-95 transition"
            >
              Cadastrar
            </button>
          </form>

          <p className="mt-4 text-sm text-zinc-400">
            Já tem conta?{" "}
            <Link className="text-blue-300 hover:text-blue-200" to="/login">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
