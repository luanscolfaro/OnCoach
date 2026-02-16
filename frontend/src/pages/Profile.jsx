import { useEffect, useState } from "react";
import http from "../api/http";
import { Card, CardHeader, CardContent, Button, Input, Textarea, Badge, Alert } from "../components/ui";
import AvatarCropper from "../components/AvatarCropper";

function AvatarSocial({ src, online }) {
  return (
    <div className="relative h-16 w-16">
      <div className="h-16 w-16 overflow-hidden rounded-full border border-white/10 bg-white/5">
        {src ? <img src={src} alt="avatar" className="h-full w-full object-cover" /> : null}
      </div>
      <span
        className={[
          "absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-zinc-950",
          online ? "bg-emerald-500" : "bg-zinc-500",
        ].join(" ")}
        title={online ? "Online" : "Offline"}
      />
    </div>
  );
}

export default function Profile() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");

  const [pendingFile, setPendingFile] = useState(null);
  const [cropOpen, setCropOpen] = useState(false);

  const [form, setForm] = useState({
    display_name: "",
    cref: "",
    about: "",
    phone: "",
    instagram: "",
    whatsapp: "",
    avatar: null,
  });

  async function load() {
    const res = await http.get("/api/profile/me/");
    setData(res.data);
    setForm({
      display_name: res.data.display_name || "",
      cref: res.data.cref || "",
      about: res.data.about || "",
      phone: res.data.phone || "",
      instagram: res.data.instagram || "",
      whatsapp: res.data.whatsapp || "",
      avatar: null,
    });
  }

  useEffect(() => {
    load();
  }, []);

  function onPickFile(file) {
    if (!file) return;
    setPendingFile(file);
    setCropOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setMsg("");

    try {
      const fd = new FormData();
      fd.append("display_name", form.display_name);
      fd.append("cref", form.cref);
      fd.append("about", form.about);
      fd.append("phone", form.phone);
      fd.append("instagram", form.instagram);
      fd.append("whatsapp", form.whatsapp);
      if (form.avatar) fd.append("avatar", form.avatar);

      const res = await http.patch("/api/profile/me/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setData(res.data);
      setMsg("Perfil atualizado.");
      setForm((prev) => ({ ...prev, avatar: null }));
    } catch {
      setMsg("Não foi possível salvar o perfil.");
    }
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Meu perfil</h1>
          <p className="text-sm text-zinc-400 mt-1">Foto, apresentação e contato.</p>
        </div>
        <Badge className={data.is_online ? "bg-emerald-500/10" : "bg-white/5"}>
          {data.is_online ? "Online" : "Offline"}
        </Badge>
      </div>

      {msg ? <Alert tone={msg.includes("atualizado") ? "success" : "danger"}>{msg}</Alert> : null}

      <Card>
        <CardHeader title="Dados" subtitle="Suas informações serão exibidas para outras pessoas." />
        <CardContent>
          <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2 flex items-center gap-4">
              <AvatarSocial src={data.avatar_url} online={data.is_online} />

              <div>
                <p className="text-sm text-zinc-300">Foto de perfil</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => onPickFile(e.target.files?.[0] || null)}
                  className="mt-2 text-sm text-zinc-300"
                />
                {form.avatar ? (
                  <p className="text-xs text-emerald-200 mt-2">Foto pronta para salvar.</p>
                ) : (
                  <p className="text-xs text-zinc-400 mt-2">Você pode recortar antes de salvar.</p>
                )}
              </div>
            </div>

            <Input
              label="Nome"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            />

            <Input label="Usuário" value={data.username} disabled />

            <Input
              label="CREF (personal)"
              value={form.cref}
              onChange={(e) => setForm({ ...form, cref: e.target.value })}
              hint="Se você for personal, preencha."
            />

            <Input
              label="Telefone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />

            <Input
              label="Instagram"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="@seuinsta"
            />

            <Input
              label="WhatsApp"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="(xx) xxxxx-xxxx"
            />

            <div className="md:col-span-2">
              <Textarea
                label="Sobre mim"
                rows={5}
                value={form.about}
                onChange={(e) => setForm({ ...form, about: e.target.value })}
                placeholder="Conte sua abordagem, experiência, estilo de treino..."
              />
            </div>

            <div className="md:col-span-2">
              <Button className="w-full" type="submit">Salvar</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <AvatarCropper
        open={cropOpen}
        file={pendingFile}
        onClose={() => {
          setCropOpen(false);
          setPendingFile(null);
        }}
        onCropped={(croppedFile) => {
          setForm((prev) => ({ ...prev, avatar: croppedFile }));
        }}
      />
    </div>
  );
}
