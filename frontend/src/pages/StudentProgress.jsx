import { useEffect, useMemo, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Badge, Alert } from "../components/ui";

function ymd(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseDateOnly(iso) {
  try {
    return ymd(new Date(iso));
  } catch {
    return null;
  }
}

function startOfWeekMonday(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0 domingo
  const diff = (day === 0 ? -6 : 1 - day); // segunda como início
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export default function StudentProgress() {
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState("");

  const [goal, setGoal] = useState(() => {
    const saved = localStorage.getItem("oncoach_weekly_goal");
    return saved ? Number(saved) : 4;
  });

  async function load() {
    setMsg("");
    try {
      const res = await http.get("/api/training/my-logs/?limit=500");
      setLogs(res.data);
      if (res.data.length === 0) setMsg("Você ainda não tem registros para calcular sua evolução.");
    } catch {
      setMsg("Não foi possível carregar seus dados.");
      setLogs([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function saveGoal() {
    const g = Number(goal);
    if (!g || g < 1 || g > 14) {
      setMsg("Defina uma meta entre 1 e 14 treinos por semana.");
      return;
    }
    localStorage.setItem("oncoach_weekly_goal", String(g));
    setMsg("Meta semanal salva.");
  }

  const analytics = useMemo(() => {
    const doneLogs = logs.filter((l) => l.done);

    // conjunto de dias em que treinou (pelo menos 1 log concluído)
    const daysSet = new Set(doneLogs.map((l) => parseDateOnly(l.created_at)).filter(Boolean));

    // semana atual (segunda -> domingo)
    const weekStart = startOfWeekMonday(new Date());
    const weekDays = Array.from({ length: 7 }, (_, i) => ymd(addDays(weekStart, i)));

    const trainedThisWeekDays = weekDays.filter((d) => daysSet.has(d));
    const trainedCount = trainedThisWeekDays.length;

    // streak: dias seguidos até hoje (baseado em “teve treino concluído no dia”)
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 365; i++) {
      const check = ymd(addDays(today, -i));
      if (daysSet.has(check)) streak += 1;
      else break;
    }

    const pct = goal ? Math.min(100, Math.round((trainedCount / goal) * 100)) : 0;

    // últimas 14 datas (heat simples)
    const last14 = Array.from({ length: 14 }, (_, i) => ymd(addDays(today, -(13 - i))));

    return {
      trainedCount,
      pct,
      streak,
      weekDays,
      trainedThisWeekDays,
      last14,
      has: (d) => daysSet.has(d),
    };
  }, [logs, goal]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Progresso</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Meta semanal e sequência de dias treinando.
          </p>
        </div>
        <Badge>Aluno</Badge>
      </div>

      {msg ? (
        <Alert tone={msg.includes("Não foi possível") ? "danger" : "info"}>{msg}</Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Treinos na semana</p>
            <p className="text-3xl font-semibold">{analytics.trainedCount}</p>
            <p className="text-xs text-zinc-500 mt-2">Meta: {goal}</p>

            <div className="mt-4 h-3 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-white/30"
                style={{ width: `${analytics.pct}%` }}
              />
            </div>
            <p className="text-xs text-zinc-500 mt-2">{analytics.pct}% da meta</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <p className="text-xs text-zinc-400">Streak</p>
            <p className="text-3xl font-semibold">{analytics.streak}</p>
            <p className="text-xs text-zinc-500 mt-2">dias seguidos treinando</p>

            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-zinc-300">
              Dica: um treino registrado como concluído conta para a sequência.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Definir meta" subtitle="Você pode ajustar quando quiser." />
          <CardContent className="space-y-3">
            <Input
              label="Meta semanal (dias)"
              type="number"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              hint="Ex: 4 treinos/semana"
            />
            <Button className="w-full" onClick={saveGoal}>Salvar meta</Button>
            <Button variant="ghost" className="w-full" onClick={load}>Atualizar dados</Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Semana atual"
          subtitle="Dias em que você treinou (baseado em logs concluídos)."
        />
        <CardContent className="grid grid-cols-7 gap-2">
          {analytics.weekDays.map((d) => {
            const ok = analytics.trainedThisWeekDays.includes(d);
            return (
              <div
                key={d}
                className={[
                  "rounded-xl border p-3 text-center text-xs",
                  ok ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200" : "border-white/10 bg-white/5 text-zinc-300",
                ].join(" ")}
                title={d}
              >
                {d.slice(8, 10)}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Últimos 14 dias" subtitle="Um mini heatmap simples." />
        <CardContent className="grid grid-cols-14 gap-2">
          {analytics.last14.map((d) => {
            const ok = analytics.has(d);
            return (
              <div
                key={d}
                className={[
                  "h-10 rounded-xl border",
                  ok ? "border-emerald-500/25 bg-emerald-500/10" : "border-white/10 bg-white/5",
                ].join(" ")}
                title={d}
              />
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
