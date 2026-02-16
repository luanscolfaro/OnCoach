import { useEffect, useMemo, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Select, Button, Badge, Alert } from "../components/ui";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function formatShort(iso) {
  try {
    return new Date(iso).toLocaleDateString();
  } catch {
    return iso;
  }
}

function daysAgo(dateIso) {
  try {
    const ms = Date.now() - new Date(dateIso).getTime();
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  } catch {
    return 9999;
  }
}

function pct(n, d) {
  if (!d) return 0;
  return Math.round((n / d) * 100);
}

function weekdayLabel(w) {
  const map = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  if (w === null || w === undefined) return "-";
  return map[w] ?? String(w);
}

export default function StudentMyLogs() {
  const [limit, setLimit] = useState(100);
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState("");

  const [exerciseFilter, setExerciseFilter] = useState("");
  const [daysWindow, setDaysWindow] = useState(60);

  async function load(lim = limit) {
    setMsg("");
    try {
      const res = await http.get(`/api/training/my-logs/?limit=${lim}`);
      setLogs(res.data);
      if (res.data.length === 0) setMsg("Você ainda não registrou execuções.");
    } catch {
      setMsg("Não foi possível carregar seus registros.");
      setLogs([]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const total = logs.length;
    const done = logs.filter((l) => l.done).length;
    const last = logs[0]?.created_at ? formatDateTime(logs[0].created_at) : "-";
    const last7 = logs.filter((l) => daysAgo(l.created_at) <= 7);
    const last7Done = last7.filter((l) => l.done).length;

    const uniqueExercises = new Set(logs.map((l) => l.exercise_name).filter(Boolean)).size;

    return {
      total,
      done,
      donePct: pct(done, total),
      last,
      last7Done,
      uniqueExercises,
    };
  }, [logs]);

  const exerciseOptions = useMemo(() => {
    const set = new Set(logs.map((l) => l.exercise_name).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [logs]);

  const chartData = useMemo(() => {
    if (!exerciseFilter) return [];

    const filtered = logs
      .filter((l) => l.exercise_name === exerciseFilter)
      .filter((l) => daysAgo(l.created_at) <= daysWindow)
      .filter((l) => l.weight !== null && l.weight !== undefined);

    const ordered = [...filtered].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    return ordered.map((l) => ({
      date: formatShort(l.created_at),
      weight: Number(l.weight),
      reps: l.reps_done || "",
      day: weekdayLabel(l.session_weekday),
      at: l.created_at,
    }));
  }, [logs, exerciseFilter, daysWindow]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Meus registros</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Acompanhe sua evolução e veja o gráfico por exercício.
          </p>
        </div>
        <Badge>Aluno</Badge>
      </div>

      {msg ? (
        <Alert tone={msg.includes("Não foi possível") ? "danger" : "info"}>{msg}</Alert>
      ) : null}

      {/* Cards */}
      <div className="grid gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Registros</p>
            <p className="text-2xl font-semibold">{stats.total}</p>
            <p className="text-xs text-zinc-500 mt-2">Último: {stats.last}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Concluídos</p>
            <p className="text-2xl font-semibold">{stats.done}</p>
            <p className="text-xs text-zinc-500 mt-2">Taxa: {stats.donePct}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Últimos 7 dias</p>
            <p className="text-2xl font-semibold">{stats.last7Done}</p>
            <p className="text-xs text-zinc-500 mt-2">Concluídos</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Exercícios</p>
            <p className="text-2xl font-semibold">{stats.uniqueExercises}</p>
            <p className="text-xs text-zinc-500 mt-2">Únicos com registro</p>
          </CardContent>
        </Card>
      </div>

      {/* Controles */}
      <Card>
        <CardHeader
          title="Controles"
          subtitle="Ajuste quantidade e atualize quando quiser."
          right={
            <Button variant="ghost" onClick={() => load(limit)}>
              Atualizar
            </Button>
          }
        />
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Select
            label="Quantidade"
            value={limit}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLimit(v);
              load(v);
            }}
          >
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
          </Select>

          <div className="flex items-end">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 w-full">
              Dica: se você registrar carga sempre, o gráfico fica bem fiel.
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gráfico */}
      <Card>
        <CardHeader
          title="Gráfico por exercício"
          subtitle="Evolução de carga (kg) ao longo do tempo."
        />
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Select
            label="Exercício"
            value={exerciseFilter}
            onChange={(e) => setExerciseFilter(e.target.value)}
          >
            <option value="">Selecione um exercício</option>
            {exerciseOptions.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>

          <Select
            label="Janela"
            value={daysWindow}
            onChange={(e) => setDaysWindow(Number(e.target.value))}
          >
            <option value={30}>Últimos 30 dias</option>
            <option value={60}>Últimos 60 dias</option>
            <option value={120}>Últimos 120 dias</option>
          </Select>

          <div className="flex items-end">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 w-full">
              O gráfico usa apenas registros com carga preenchida.
            </div>
          </div>

          <div className="md:col-span-3">
            {!exerciseFilter ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Selecione um exercício para ver a evolução.
              </div>
            ) : chartData.length < 2 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Poucos dados. Registre mais treinos com carga para formar o gráfico.
              </div>
            ) : (
              <div className="h-[320px] rounded-2xl border border-white/10 bg-zinc-950/40 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#a1a1aa", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(9,9,11,0.92)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: 12,
                        color: "#e4e4e7",
                      }}
                      labelStyle={{ color: "#e4e4e7" }}
                      formatter={(value, name, props) => {
                        if (name === "weight") return [`${value} kg`, "Carga"];
                        return [value, name];
                      }}
                      labelFormatter={(label, payload) => {
                        const p = payload?.[0]?.payload;
                        if (!p) return label;
                        return `${label} • ${p.day}`;
                      }}
                    />
                    <Line type="monotone" dataKey="weight" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabela de registros */}
      <Card>
        <CardHeader title="Histórico" subtitle="Seus últimos registros aparecem aqui." />
        <CardContent>
          {logs.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Nenhum registro encontrado.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="min-w-full text-sm">
                <thead className="bg-white/5">
                  <tr className="text-left">
                    <th className="px-4 py-3 text-zinc-300">Data</th>
                    <th className="px-4 py-3 text-zinc-300">Exercício</th>
                    <th className="px-4 py-3 text-zinc-300">Dia</th>
                    <th className="px-4 py-3 text-zinc-300">Feito</th>
                    <th className="px-4 py-3 text-zinc-300">Carga</th>
                    <th className="px-4 py-3 text-zinc-300">Reps</th>
                    <th className="px-4 py-3 text-zinc-300">Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} className="border-t border-white/10">
                      <td className="px-4 py-3 text-zinc-200 whitespace-nowrap">
                        {formatDateTime(l.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-100">{l.exercise_name}</div>
                      </td>
                      <td className="px-4 py-3 text-zinc-200">{weekdayLabel(l.session_weekday)}</td>
                      <td className="px-4 py-3">
                        {l.done ? (
                          <Badge className="bg-emerald-500/10">Sim</Badge>
                        ) : (
                          <Badge className="bg-red-500/10">Não</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-200">
                        {l.weight === null || l.weight === undefined ? "-" : `${l.weight} kg`}
                      </td>
                      <td className="px-4 py-3 text-zinc-200">{l.reps_done ? l.reps_done : "-"}</td>
                      <td className="px-4 py-3 text-zinc-300">{l.student_notes ? l.student_notes : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
