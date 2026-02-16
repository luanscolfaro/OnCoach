import { useEffect, useMemo, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Select, Textarea, Alert, Badge } from "../components/ui";

const WEEKDAYS = [
  { id: 0, label: "Segunda" },
  { id: 1, label: "Terça" },
  { id: 2, label: "Quarta" },
  { id: 3, label: "Quinta" },
  { id: 4, label: "Sexta" },
  { id: 5, label: "Sábado" },
  { id: 6, label: "Domingo" },
];

export default function PersonalTraining() {
  const [students, setStudents] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [studentId, setStudentId] = useState("");
  const [weekday, setWeekday] = useState(0);
  const [title, setTitle] = useState("Treino");
  const [msg, setMsg] = useState("");

  const [selectedSession, setSelectedSession] = useState(null);

  // modo: "create" (adicionar item) ou "edit" (editar item)
  const [mode, setMode] = useState("create");
  const [editingItemId, setEditingItemId] = useState(null);

  const [exerciseId, setExerciseId] = useState("");
  const [order, setOrder] = useState(1);
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState("10");
  const [restSeconds, setRestSeconds] = useState(60);
  const [notes, setNotes] = useState("");

  const selectedExercise = useMemo(
    () => exercises.find((e) => String(e.id) === String(exerciseId)),
    [exercises, exerciseId]
  );

  async function loadBase() {
    const s = await http.get("/api/network/my-students/");
    const e = await http.get("/api/workouts/exercises/");
    setStudents(s.data);
    setExercises(e.data);
  }

  async function loadSessions(id) {
    if (!id) return;
    const res = await http.get(`/api/training/students/${id}/sessions/`);
    setSessions(res.data);
  }

  useEffect(() => {
    loadBase();
  }, []);

  async function createSession(e) {
    e.preventDefault();
    setMsg("");
    try {
      await http.post("/api/training/sessions/", {
        student_id: Number(studentId),
        title,
        weekday: Number(weekday),
      });
      setTitle("Treino");
      await loadSessions(studentId);
      setMsg("Sessão criada com sucesso.");
    } catch {
      setMsg("Não foi possível criar a sessão.");
    }
  }

  function resetPrescription() {
    setMode("create");
    setEditingItemId(null);
    setExerciseId("");
    setOrder(1);
    setSets(3);
    setReps("10");
    setRestSeconds(60);
    setNotes("");
  }

  function openAddToSession(sessionId, suggestedOrder) {
    setSelectedSession(sessionId);
    resetPrescription();
    setOrder(suggestedOrder || 1);
    setMsg("");
  }

  function openEditItem(sessionId, item) {
    setSelectedSession(sessionId);
    setMode("edit");
    setEditingItemId(item.id);

    // exercício não edita agora (pra não complicar), só prescrição
    setExerciseId(String(item.exercise.id));
    setOrder(item.order);
    setSets(item.sets);
    setReps(String(item.reps));
    setRestSeconds(item.rest_seconds);
    setNotes(item.notes || "");
    setMsg("");
  }

  async function addExercise(e) {
    e.preventDefault();
    setMsg("");

    if (!selectedSession) return;
    if (!exerciseId) {
      setMsg("Selecione um exercício.");
      return;
    }

    try {
      await http.post(`/api/training/sessions/${selectedSession}/items/`, {
        exercise_id: Number(exerciseId),
        order: Number(order),
        sets: Number(sets),
        reps: String(reps),
        rest_seconds: Number(restSeconds),
        notes: String(notes || ""),
      });

      await loadSessions(studentId);
      setMsg("Exercício adicionado com prescrição.");
      setExerciseId("");
      setNotes("");
      setOrder((prev) => Number(prev) + 1);
    } catch {
      setMsg("Não foi possível adicionar o exercício.");
    }
  }

  async function updateItem(e) {
    e.preventDefault();
    setMsg("");

    if (!editingItemId) return;

    try {
      await http.patch(`/api/training/items/${editingItemId}/`, {
        order: Number(order),
        sets: Number(sets),
        reps: String(reps),
        rest_seconds: Number(restSeconds),
        notes: String(notes || ""),
      });

      await loadSessions(studentId);
      setMsg("Prescrição atualizada.");
      resetPrescription();
    } catch {
      setMsg("Não foi possível atualizar a prescrição.");
    }
  }

  async function removeItem(itemId) {
    if (!itemId) return;
    setMsg("");
    try {
      await http.delete(`/api/training/items/${itemId}/`);
      await loadSessions(studentId);
      setMsg("Exercício removido da sessão.");
      if (editingItemId === itemId) resetPrescription();
    } catch {
      setMsg("Não foi possível remover o exercício.");
    }
  }

  async function updateSession(sessionId, newTitle, newWeekday) {
    setMsg("");
    try {
      await http.patch(`/api/training/sessions/${sessionId}/`, {
        title: newTitle,
        weekday: Number(newWeekday),
      });
      await loadSessions(studentId);
      setMsg("Sessão atualizada.");
    } catch {
      setMsg("Não foi possível atualizar a sessão.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Treinos por aluno</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Monte sessões e prescreva exercícios individualmente.
          </p>
        </div>
        <Badge>Personal</Badge>
      </div>

      {msg ? (
        <Alert tone={msg.includes("Não foi possível") ? "danger" : "success"}>{msg}</Alert>
      ) : null}

      <Card>
        <CardHeader
          title="Selecionar aluno"
          subtitle="Escolha um aluno para criar sessões e montar o treino."
        />
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Select
            label="Aluno"
            value={studentId}
            onChange={(e) => {
              const id = e.target.value;
              setStudentId(id);
              setSelectedSession(null);
              resetPrescription();
              setMsg("");
              loadSessions(id);
            }}
          >
            <option value="">Selecione um aluno</option>
            {students.map((s) => (
              <option key={s.id} value={s.aluno}>
                {s.aluno_username}
              </option>
            ))}
          </Select>

          <div className="flex items-end">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 w-full">
              Dica: crie sessões por dia e personalize a prescrição.
            </div>
          </div>
        </CardContent>
      </Card>

      {!studentId ? (
        <Card>
          <CardHeader title="Comece selecionando um aluno" subtitle="Depois disso você cria sessões e monta o treino." />
          <CardContent>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Se ainda não tiver alunos, gere um convite no Dashboard e peça para o aluno se vincular.
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader title="Criar sessão" subtitle="Uma sessão representa um treino em um dia da semana." />
            <CardContent>
              <form onSubmit={createSession} className="grid gap-4 md:grid-cols-3">
                <Input
                  label="Nome do treino"
                  placeholder="Ex: Treino A — Superior"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  hint="Aparece para o aluno no planejamento semanal."
                />

                <Select
                  label="Dia da semana"
                  value={weekday}
                  onChange={(e) => setWeekday(Number(e.target.value))}
                >
                  {WEEKDAYS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </Select>

                <div className="flex items-end">
                  <Button type="submit" className="w-full">
                    Criar sessão
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Sessões do aluno" subtitle="Adicione, edite e remova exercícios com prescrição." />
            <CardContent className="space-y-4">
              {sessions.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  Nenhuma sessão criada ainda.
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {sessions.map((s) => (
                    <SessionCard
                      key={s.id}
                      session={s}
                      onAdd={() => openAddToSession(s.id, (s.items?.length || 0) + 1)}
                      onEditItem={(item) => openEditItem(s.id, item)}
                      onRemoveItem={(itemId) => removeItem(itemId)}
                      onUpdateSession={(newTitle, newWeekday) => updateSession(s.id, newTitle, newWeekday)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {selectedSession ? (
            <Card>
              <CardHeader
                title={mode === "edit" ? "Editar prescrição" : "Adicionar prescrição"}
                subtitle="Defina séries, reps, descanso e observações."
                right={
                  <div className="flex gap-2">
                    <Badge className="bg-blue-500/10">Sessão #{selectedSession}</Badge>
                    {mode === "edit" ? (
                      <Button variant="ghost" type="button" onClick={resetPrescription}>
                        Cancelar edição
                      </Button>
                    ) : null}
                  </div>
                }
              />
              <CardContent>
                <form onSubmit={mode === "edit" ? updateItem : addExercise} className="grid gap-4 md:grid-cols-2">
                  <Select
                    label="Exercício"
                    value={exerciseId}
                    onChange={(e) => setExerciseId(e.target.value)}
                    hint={mode === "edit" ? "No modo edição, trocamos só prescrição." : "Escolha um exercício."}
                    disabled={mode === "edit"}
                  >
                    <option value="">Selecione um exercício</option>
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </Select>

                  <div className="flex items-end">
                    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 w-full">
                      {selectedExercise ? `Selecionado: ${selectedExercise.name}` : "Selecione um exercício para começar."}
                    </div>
                  </div>

                  <Input label="Ordem no treino" type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
                  <Input label="Séries" type="number" value={sets} onChange={(e) => setSets(e.target.value)} />
                  <Input label="Repetições" value={reps} onChange={(e) => setReps(e.target.value)} />
                  <Input label="Descanso (segundos)" type="number" value={restSeconds} onChange={(e) => setRestSeconds(e.target.value)} />

                  <div className="md:col-span-2">
                    <Textarea
                      label="Observações do personal"
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      hint='Ex: "Fazer 10 reps com 20kg" ou "cadência 3-1-1"'
                      placeholder="Escreva orientações claras para o aluno..."
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button type="submit" className="w-full">
                      {mode === "edit" ? "Salvar alterações" : "Adicionar exercício"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}

function SessionCard({ session, onAdd, onEditItem, onRemoveItem, onUpdateSession }) {
  const [editMode, setEditMode] = useState(false);
  const [title, setTitle] = useState(session.title);
  const [weekday, setWeekday] = useState(session.weekday);

  useEffect(() => {
    setTitle(session.title);
    setWeekday(session.weekday);
  }, [session.title, session.weekday]);

  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="w-full">
          {!editMode ? (
            <>
              <p className="text-base font-semibold">{session.title}</p>
              <p className="text-xs text-zinc-400 mt-1">{WEEKDAYS[session.weekday]?.label}</p>
            </>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 mt-1">
              <div>
                <div className="text-sm text-zinc-300">Nome</div>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-blue-500/60"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <div className="text-sm text-zinc-300">Dia</div>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-blue-500/60"
                  value={weekday}
                  onChange={(e) => setWeekday(Number(e.target.value))}
                >
                  {WEEKDAYS.map((w) => (
                    <option key={w.id} value={w.id}>{w.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          {!editMode ? (
            <>
              <Button variant="ghost" type="button" onClick={() => setEditMode(true)}>Editar</Button>
              <Button variant="ghost" type="button" onClick={onAdd}>Adicionar</Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  onUpdateSession(title, weekday);
                  setEditMode(false);
                }}
              >
                Salvar
              </Button>
              <Button variant="ghost" type="button" onClick={() => setEditMode(false)}>Cancelar</Button>
            </>
          )}
        </div>
      </div>

      {session.items.length === 0 ? (
        <p className="text-sm text-zinc-300 mt-3">Sem exercícios ainda.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {session.items.map((i) => (
            <li key={i.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="font-semibold">{i.exercise.name}</div>
                    {i.exercise.muscle_group ? <Badge>{i.exercise.muscle_group}</Badge> : null}
                  </div>
                  <div className="text-sm text-zinc-300 mt-2">
                    Ordem: <b>{i.order}</b> • Séries: <b>{i.sets}</b> • Reps: <b>{i.reps}</b> • Descanso: <b>{i.rest_seconds}s</b>
                  </div>
                  {i.notes ? (
                    <div className="text-sm text-zinc-400 mt-2">
                      <span className="text-zinc-300">Obs:</span> {i.notes}
                    </div>
                  ) : null}
                </div>

                <div className="flex gap-2">
                  <Button variant="ghost" type="button" onClick={() => onEditItem(i)}>Editar</Button>
                  <Button variant="ghost" type="button" onClick={() => onRemoveItem(i.id)}>Remover</Button>
                </div>
              </div>

              {i.exercise.media_url ? (
                <a
                  className="mt-3 inline-block text-sm text-blue-300 hover:text-blue-200"
                  href={i.exercise.media_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver mídia
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
