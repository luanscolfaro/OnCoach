import { useEffect, useMemo, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Badge } from "../components/ui";

const WEEKDAYS = [
  { id: 0, label: "Segunda" },
  { id: 1, label: "Terça" },
  { id: 2, label: "Quarta" },
  { id: 3, label: "Quinta" },
  { id: 4, label: "Sexta" },
  { id: 5, label: "Sábado" },
  { id: 6, label: "Domingo" },
];

export default function StudentWeeklyTraining() {
  const [sessions, setSessions] = useState([]);

  async function load() {
    const res = await http.get("/api/training/my-week/");
    setSessions(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const w of WEEKDAYS) map.set(w.id, []);
    for (const s of sessions) {
      const list = map.get(s.weekday) || [];
      list.push(s);
      map.set(s.weekday, list);
    }
    return map;
  }, [sessions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Planejamento semanal</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Sua semana organizada por dia, com a prescrição do personal.
        </p>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardHeader title="Sem planejamento" subtitle="Ainda não há sessões cadastradas para você." />
          <CardContent>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Assim que seu personal montar a semana, aparecerá aqui.
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {WEEKDAYS.map((d) => {
          const list = grouped.get(d.id) || [];
          return (
            <Card key={d.id}>
              <CardHeader title={d.label} subtitle={list.length ? `${list.length} sessão(ões)` : "Sem treino"} />
              <CardContent className="space-y-4">
                {list.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                    Sem treino nesse dia.
                  </div>
                ) : (
                  list.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-white/10 bg-zinc-950/40 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{s.title}</p>
                          <p className="text-xs text-zinc-400 mt-1">
                            Exercícios: {s.items.length}
                          </p>
                        </div>
                        <Badge>Treino</Badge>
                      </div>

                      {s.items.length === 0 ? (
                        <p className="text-sm text-zinc-300 mt-3">Sem exercícios ainda.</p>
                      ) : (
                        <ul className="mt-3 space-y-3">
                          {s.items.map((i) => (
                            <li key={i.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="font-semibold">{i.exercise.name}</div>
                                {i.exercise.muscle_group ? <Badge>{i.exercise.muscle_group}</Badge> : null}
                              </div>
                              <div className="text-sm text-zinc-300 mt-2">
                                Séries: <b>{i.sets}</b> • Reps: <b>{i.reps}</b> • Descanso: <b>{i.rest_seconds}s</b>
                              </div>
                              {i.notes ? (
                                <div className="text-sm text-zinc-400 mt-2">
                                  <span className="text-zinc-300">Obs do personal:</span> {i.notes}
                                </div>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
