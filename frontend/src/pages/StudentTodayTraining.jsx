import { useEffect, useMemo, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Textarea, Alert, Badge } from "../components/ui";

function allDone(sessions) {
  const allItems = sessions.flatMap((s) => s.items || []);
  if (allItems.length === 0) return false;
  return allItems.every((i) => Boolean(i.my_log_done));
}

export default function StudentTodayTraining() {
  const [sessions, setSessions] = useState([]);
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    itemId: "",
    done: true,
    weight: "",
    reps_done: "",
    student_notes: "",
  });

  async function load() {
    const res = await http.get("/api/training/my-today/");
    setSessions(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  const dailyCompleted = useMemo(() => allDone(sessions), [sessions]);

  function openLog(item) {
    setMsg("");

    // bloqueia se já concluído (pra não duplicar)
    if (item.my_log_done) {
      setMsg("Esse exercício já está concluído hoje.");
      return;
    }

    setForm({
      itemId: String(item.id),
      done: true,
      weight: "",
      reps_done: "",
      student_notes: "",
    });
  }

  async function submitLog(e) {
    e.preventDefault();
    setMsg("");

    if (!form.itemId) return;

    const payload = {
      done: Boolean(form.done),
      weight: form.weight === "" ? null : Number(form.weight),
      reps_done: String(form.reps_done || ""),
      student_notes: String(form.student_notes || ""),
    };

    try {
      await http.post(`/api/training/items/${form.itemId}/log/`, payload);
      setMsg("Registro salvo com sucesso.");
      setForm({ itemId: "", done: true, weight: "", reps_done: "", student_notes: "" });
      await load();
    } catch {
      setMsg("Não foi possível salvar o registro.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Treino de hoje</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Registre a execução e acompanhe o que já foi concluído.
          </p>
        </div>
        <Badge>Aluno</Badge>
      </div>

      {dailyCompleted ? (
        <Alert tone="success">Treino diário concluído ✅</Alert>
      ) : null}

      {msg ? (
        <Alert tone={msg.includes("Não foi possível") ? "danger" : "info"}>{msg}</Alert>
      ) : null}

      {sessions.length === 0 ? (
        <Card>
          <CardHeader title="Sem treino hoje" subtitle="Se houver sessões no seu planejamento, elas aparecem aqui no dia certo." />
          <CardContent>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Confira também o Planejamento semanal no menu.
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {sessions.map((s) => (
          <Card key={s.id}>
            <CardHeader
              title={s.title}
              subtitle={`Exercícios: ${s.items.length}`}
              right={<Badge className="bg-blue-500/10">Hoje</Badge>}
            />
            <CardContent className="space-y-4">
              {s.items.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  Sem exercícios nessa sessão.
                </div>
              ) : (
                <ul className="space-y-3">
                  {s.items.map((i) => {
                    const done = Boolean(i.my_log_done);

                    return (
                      <li
                        key={i.id}
                        className={[
                          "rounded-2xl border p-4 transition",
                          done
                            ? "border-emerald-500/25 bg-emerald-500/10"
                            : "border-white/10 bg-zinc-950/40",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-zinc-100">{i.exercise.name}</p>
                              {done ? (
                                <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
                                  ✓ Concluído
                                </span>
                              ) : null}
                            </div>

                            <p className="text-sm text-zinc-300 mt-2">
                              Séries: <b>{i.sets}</b> • Reps: <b>{i.reps}</b> • Descanso: <b>{i.rest_seconds}s</b>
                            </p>

                            {i.notes ? (
                              <p className="text-sm text-zinc-400 mt-2">
                                <span className="text-zinc-300">Obs do personal:</span> {i.notes}
                              </p>
                            ) : null}

                            {done && i.my_log_created_at ? (
                              <p className="text-xs text-emerald-200/80 mt-2">
                                Registrado em: {new Date(i.my_log_created_at).toLocaleString()}
                              </p>
                            ) : null}
                          </div>

                          {!done ? (
                            <Button variant="ghost" type="button" onClick={() => openLog(i)}>
                              Registrar
                            </Button>
                          ) : (
                            <Button variant="ghost" type="button" disabled>
                              Registrado
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {form.itemId ? (
        <Card>
          <CardHeader
            title="Registrar execução"
            subtitle="Informe a carga e como foram as repetições. Isso ajuda seu personal a acompanhar sua evolução."
            right={<Badge className="bg-indigo-500/10">Item #{form.itemId}</Badge>}
          />
          <CardContent>
            <form onSubmit={submitLog} className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.done}
                    onChange={(e) => setForm({ ...form, done: e.target.checked })}
                    className="h-4 w-4 accent-blue-500"
                  />
                  Concluído
                </label>
              </div>

              <Input
                label="Carga (kg)"
                type="number"
                step="0.5"
                placeholder="Ex: 20"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                hint="Se não usou carga, deixe em branco."
              />

              <Input
                label="Reps feitas"
                placeholder="Ex: 10,10,8"
                value={form.reps_done}
                onChange={(e) => setForm({ ...form, reps_done: e.target.value })}
                hint="Você pode registrar por série."
              />

              <div className="md:col-span-2">
                <Textarea
                  label="Observações"
                  rows={4}
                  placeholder="Ex: senti dor no ombro, reduzi carga, execução lenta..."
                  value={form.student_notes}
                  onChange={(e) => setForm({ ...form, student_notes: e.target.value })}
                  hint="Ajuda o personal a ajustar o treino."
                />
              </div>

              <div className="md:col-span-2">
                <Button type="submit" className="w-full">
                  Salvar registro
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
