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
    const d = new Date(iso);
    return d.toLocaleDateString();
  } catch {
    return iso;
  }
}

function weekdayLabel(w) {
  const map = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  if (w === null || w === undefined) return "-";
  return map[w] ?? String(w);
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

function trendBadge(delta) {
  if (delta === null) return <Badge>-</Badge>;
  if (delta > 0) return <Badge className="bg-emerald-500/10">↑ +{delta} kg</Badge>;
  if (delta < 0) return <Badge className="bg-amber-500/10">↓ {delta} kg</Badge>;
  return <Badge className="bg-white/5">= 0 kg</Badge>;
}

export default function PersonalStudentLogs() {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [limit, setLimit] = useState(100);

  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState("");

  const [exerciseFilter, setExerciseFilter] = useState("");
  const [daysWindow, setDaysWindow] = useState(60);

  const selectedStudent = useMemo(() => {
    if (!studentId) return null;
    return students.find((x) => String(x.aluno) === String(studentId)) || null;
  }, [students, studentId]);

  async function loadStudents() {
    const res = await http.get("/api/network/my-students/");
    setStudents(res.data);
  }

  async function loadLogs(id, lim) {
    if (!id) return;
    setMsg("");
    try {
      const res = await http.get(`/api/training/students/${id}/logs/?limit=${lim}`);
      setLogs(res.data);
      if (res.data.length === 0) setMsg("Ainda não há registros para esse aluno.");
    } catch {
      setMsg("Não foi possível carregar os registros.");
      setLogs([]);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (studentId) loadLogs(studentId, limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  async function refresh() {
    await loadLogs(studentId, limit);
  }

  const analytics = useMemo(() => {
    const total = logs.length;
    const doneCount = logs.filter((l) => l.done).length;
    const last7 = logs.filter((l) => daysAgo(l.created_at) <= 7);
    const last7Done = last7.filter((l) => l.done).length;

    const byExercise = new Map();
    for (const l of logs) {
      const name = l.exercise_name || "Exercício";
      if (!byExercise.has(name)) byExercise.set(name, []);
      byExercise.get(name).push(l);
    }

    const uniqueExercises = byExercise.size;

    const topExercises = [...byExercise.entries()]
      .map(([name, arr]) => ({ name, count: arr.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const evolution = [...byExercise.entries()]
      .map(([name, arr]) => {
        const sorted = [...arr].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        const last = sorted[0];
        const lastWeight = last?.weight ?? null;

        let prevWeight = null;
        if (lastWeight !== null) {
          for (let i = 1; i < sorted.length; i++) {
            if (sorted[i].weight !== null && sorted[i].weight !== undefined) {
              prevWeight = sorted[i].weight;
              break;
            }
          }
        }

        const delta =
          lastWeight === null || prevWeight === null ? null : Number(lastWeight) - Number(prevWeight);

        const done = sorted.filter((x) => x.done).length;
        const rate = pct(done, sorted.length);

        return {
          name,
          count: sorted.length,
          doneRate: rate,
          lastAt: last?.created_at ?? null,
          lastWeekday: last?.session_weekday ?? null,
          lastWeight,
          prevWeight,
          delta,
          lastReps: last?.reps_done || "-",
        };
      })
      .sort((a, b) => {
        const aHas = a.lastWeight !== null ? 1 : 0;
        const bHas = b.lastWeight !== null ? 1 : 0;
        if (bHas !== aHas) return bHas - aHas;
        const aDelta = a.delta ?? -999999;
        const bDelta = b.delta ?? -999999;
        if (bDelta !== aDelta) return bDelta - aDelta;
        return new Date(b.lastAt || 0) - new Date(a.lastAt || 0);
      });

    const lastRecord = logs[0]?.created_at ? formatDateTime(logs[0].created_at) : "-";

    return {
      total,
      doneCount,
      donePct: pct(doneCount, total),
      last7Count: last7.length,
      last7Done,
      uniqueExercises,
      lastRecord,
      topExercises,
      evolution,
    };
  }, [logs]);

  // opções de exercício para o gráfico
  const exerciseOptions = useMemo(() => {
    const set = new Set(logs.map((l) => l.exercise_name).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [logs]);

  // dados do gráfico (peso no tempo)
  const chartData = useMemo(() => {
    if (!exerciseFilter) return [];
    const filtered = logs
      .filter((l) => l.exercise_name === exerciseFilter)
      .filter((l) => daysAgo(l.created_at) <= daysWindow)
      .filter((l) => l.weight !== null && l.weight !== undefined);

    // ordenar do mais antigo pro mais novo
    const ordered = [...filtered].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    return ordered.map((l) => ({
      date: formatShort(l.created_at),
      weight: Number(l.weight),
      reps: l.reps_done || "",
      at: l.created_at,
    }));
  }, [logs, exerciseFilter, daysWindow]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Acompanhamento</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Métricas, evolução e gráfico por exercício.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Filtros"
          subtitle="Escolha um aluno e a quantidade de registros exibidos."
          right={
            <Button variant="ghost" onClick={refresh} disabled={!studentId}>
              Atualizar
            </Button>
          }
        />
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Select
            label="Aluno"
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value);
              setLogs([]);
              setMsg("");
              setExerciseFilter("");
            }}
          >
            <option value="">Selecione um aluno</option>
            {students.map((s) => (
              <option key={s.id} value={s.aluno}>
                {s.aluno_username}
              </option>
            ))}
          </Select>

          <Select
            label="Quantidade de logs"
            value={limit}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLimit(v);
              if (studentId) loadLogs(studentId, v);
            }}
          >
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
          </Select>

          <div className="flex items-end">
            {selectedStudent ? (
              <Badge>Selecionado: {selectedStudent.aluno_username}</Badge>
            ) : (
              <Badge>Nenhum aluno</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {msg ? <Alert tone={msg.includes("Não foi possível") ? "danger" : "info"}>{msg}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Registros</p>
            <p className="text-2xl font-semibold">{analytics.total}</p>
            <p className="text-xs text-zinc-500 mt-2">Último: {analytics.lastRecord}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Concluídos</p>
            <p className="text-2xl font-semibold">{analytics.doneCount}</p>
            <p className="text-xs text-zinc-500 mt-2">Taxa: {analytics.donePct}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Últimos 7 dias</p>
            <p className="text-2xl font-semibold">{analytics.last7Done}</p>
            <p className="text-xs text-zinc-500 mt-2">Registros: {analytics.last7Count}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Exercícios ativos</p>
            <p className="text-2xl font-semibold">{analytics.uniqueExercises}</p>
            <p className="text-xs text-zinc-500 mt-2">Únicos no histórico</p>
          </CardContent>
        </Card>
      </div>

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
              Dica: o gráfico usa apenas registros que tenham carga preenchida.
            </div>
          </div>

          <div className="md:col-span-3">
            {!exerciseFilter ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Selecione um exercício para visualizar o gráfico.
              </div>
            ) : chartData.length < 2 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Poucos dados para o gráfico. Registre mais sessões com carga.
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
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      strokeWidth={3}
                      dot={{ r: 3 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Evolução por exercício */}
      <Card>
        <CardHeader
          title="Evolução por exercício"
          subtitle="Última carga e variação em relação ao registro anterior."
        />
        <CardContent>
          {!studentId ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Selecione um aluno para ver a evolução.
            </div>
          ) : analytics.evolution.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Sem registros ainda.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="min-w-full text-sm">
                <thead className="bg-white/5">
                  <tr className="text-left">
                    <th className="px-4 py-3 text-zinc-300">Exercício</th>
                    <th className="px-4 py-3 text-zinc-300">Última carga</th>
                    <th className="px-4 py-3 text-zinc-300">Variação</th>
                    <th className="px-4 py-3 text-zinc-300">Reps</th>
                    <th className="px-4 py-3 text-zinc-300">Dia</th>
                    <th className="px-4 py-3 text-zinc-300">Último registro</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.evolution.map((evo) => (
                    <tr key={evo.name} className="border-t border-white/10">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-100">{evo.name}</div>
                        <div className="text-xs text-zinc-400 mt-1">
                          {evo.count} registro(s) • taxa: {evo.doneRate}%
                        </div>
                      </td>
                      <td className="px-4 py-3 text-zinc-200">
                        {evo.lastWeight === null || evo.lastWeight === undefined ? "-" : `${evo.lastWeight} kg`}
                      </td>
                      <td className="px-4 py-3">{trendBadge(evo.delta)}</td>
                      <td className="px-4 py-3 text-zinc-200">{evo.lastReps}</td>
                      <td className="px-4 py-3 text-zinc-200">{weekdayLabel(evo.lastWeekday)}</td>
                      <td className="px-4 py-3 text-zinc-200 whitespace-nowrap">
                        {evo.lastAt ? formatDateTime(evo.lastAt) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Logs */}
      <Card>
        <CardHeader title="Registros" subtitle="Lista completa para detalhes." />
        <CardContent>
          {!studentId ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Selecione um aluno para visualizar os registros.
            </div>
          ) : logs.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Nenhum registro encontrado ainda.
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
                    <th className="px-4 py-3 text-zinc-300">Obs</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} className="border-t border-white/10">
                      <td className="px-4 py-3 text-zinc-200 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-100">{l.exercise_name}</div>
                      </td>
                      <td className="px-4 py-3 text-zinc-200">{weekdayLabel(l.session_weekday)}</td>
                      <td className="px-4 py-3">{l.done ? <Badge className="bg-emerald-500/10">Sim</Badge> : <Badge className="bg-red-500/10">Não</Badge>}</td>
                      <td className="px-4 py-3 text-zinc-200">{l.weight === null || l.weight === undefined ? "-" : `${l.weight} kg`}</td>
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
