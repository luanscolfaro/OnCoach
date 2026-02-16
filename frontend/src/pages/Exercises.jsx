import { useEffect, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Select, Alert, Badge } from "../components/ui";

export default function Exercises() {
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");

  const [name, setName] = useState("");
  const [muscle, setMuscle] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");

  async function load() {
    const res = await http.get("/api/workouts/exercises/");
    setItems(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    setMsg("");

    if (!name.trim()) {
      setMsg("Informe o nome do exercício.");
      return;
    }

    try {
      // manda só campos que geralmente existem. Se seu backend não tiver media_url, ele ignora? se não ignorar, remove.
      const payload = { name: name.trim() };
      if (muscle.trim()) payload.muscle_group = muscle.trim();
      if (mediaUrl.trim()) payload.media_url = mediaUrl.trim();

      await http.post("/api/workouts/exercises/", payload);

      setName("");
      setMuscle("");
      setMediaUrl("");
      setMsg("Exercício criado com sucesso.");
      load();
    } catch {
      setMsg("Não foi possível criar o exercício. Verifique campos aceitos no backend.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Exercícios</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Crie sua biblioteca e use nos treinos.
          </p>
        </div>
        <Badge>Personal</Badge>
      </div>

      {msg ? <Alert tone={msg.includes("sucesso") ? "success" : "danger"}>{msg}</Alert> : null}

      <Card>
        <CardHeader title="Criar exercício" subtitle="Cadastre um exercício para prescrever no treino." />
        <CardContent>
          <form onSubmit={create} className="grid gap-4 md:grid-cols-2">
            <Input
              label="Nome"
              placeholder="Ex: Supino reto"
              value={name}
              onChange={(e) => setName(e.target.value)}
              hint="Nome visível para seus alunos."
            />

            <Input
              label="Grupo muscular"
              placeholder="Ex: Peito"
              value={muscle}
              onChange={(e) => setMuscle(e.target.value)}
              hint="Opcional."
            />

            <Input
              label="Link de vídeo/foto (opcional)"
              placeholder="Ex: https://..."
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              hint="Pode ser YouTube, Drive, CDN, etc."
              className="md:col-span-2"
            />

            <div className="md:col-span-2">
              <Button type="submit" className="w-full">Salvar exercício</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Biblioteca" subtitle={`Total: ${items.length}`} />
        <CardContent>
          {items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
              Nenhum exercício cadastrado ainda.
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
