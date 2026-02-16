import { useEffect, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Badge } from "../components/ui";

export default function StudentExercises() {
  const [items, setItems] = useState([]);

  async function load() {
    const res = await http.get("/api/workouts/exercises/");
    setItems(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Exercícios</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Consulte a biblioteca disponível no seu treino.
          </p>
        </div>
        <Badge>Aluno</Badge>
      </div>

      <Card>
        <CardHeader title="Biblioteca" subtitle={`Total: ${items.length}`} />
        <CardContent>
          {items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Nenhum exercício disponível.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {items.map((ex) => (
                <div key={ex.id} className="rounded-2xl border border-white/10 bg-zinc-950/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{ex.name}</p>
                      <p className="text-xs text-zinc-400 mt-1">
                        {ex.muscle_group ? ex.muscle_group : "sem grupo"}
                      </p>
                    </div>
                    {ex.is_global ? <Badge className="bg-white/5">Global</Badge> : <Badge className="bg-blue-500/10">Meu</Badge>}
                  </div>

                  {ex.media_url ? (
                    <a
                      className="mt-3 inline-block text-sm text-blue-300 hover:text-blue-200"
                      href={ex.media_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Ver mídia
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
