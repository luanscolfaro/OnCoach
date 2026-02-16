import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import http from "../api/http";
import { Card, CardHeader, CardContent, Badge, Alert, Button } from "../components/ui";

function AvatarSocial({ src, online, size = 80 }) {
  const s = `${size}px`;
  return (
    <div className="relative" style={{ width: s, height: s }}>
      <div className="overflow-hidden rounded-full border border-white/10 bg-white/5" style={{ width: s, height: s }}>
        {src ? <img src={src} alt="avatar" className="h-full w-full object-cover" /> : null}
      </div>
      <span
        className={[
          "absolute bottom-1 right-1 rounded-full border-2 border-zinc-950",
          online ? "bg-emerald-500" : "bg-zinc-500",
        ].join(" ")}
        style={{ width: "14px", height: "14px" }}
        title={online ? "Online" : "Offline"}
      />
    </div>
  );
}

function cleanPhoneToWhats(phone) {
  if (!phone) return "";
  return phone.replace(/\D/g, "");
}

export default function UserProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");

  async function load() {
    setMsg("");
    try {
      const res = await http.get(`/api/profile/users/${id}/`);
      setData(res.data);
    } catch {
      setMsg("Não foi possível carregar o perfil.");
      setData(null);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const whatsappLink = useMemo(() => {
    const wpp = cleanPhoneToWhats(data?.whatsapp || data?.phone);
    if (!wpp) return null;
    return `https://wa.me/${wpp}`;
  }, [data]);

  if (msg) return <Alert tone="danger">{msg}</Alert>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Perfil</h1>
          <p className="text-sm text-zinc-400 mt-1">Informações públicas para facilitar a comunicação.</p>
        </div>
        <Link
          to="/chat"
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 transition"
        >
          Voltar para o chat
        </Link>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-4">
            <AvatarSocial src={data.avatar_url} online={data.is_online} size={84} />

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-xl font-semibold">{data.display_name || data.username}</p>
                <Badge className={data.is_online ? "bg-emerald-500/10" : "bg-white/5"}>
                  {data.is_online ? "Online" : "Offline"}
                </Badge>
                <Badge className="bg-white/5">{data.tipo_conta}</Badge>
              </div>

              {data.cref ? (
                <p className="text-sm text-zinc-300 mt-2">
                  CREF: <span className="font-semibold">{data.cref}</span>
                </p>
              ) : (
                <p className="text-sm text-zinc-400 mt-2">CREF não informado.</p>
              )}
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Link
              to="/chat"
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10 transition"
            >
              Abrir chat
            </Link>

            {whatsappLink ? (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-200 transition"
              >
                Chamar no WhatsApp
              </a>
            ) : (
              <Button variant="ghost" disabled>
                WhatsApp indisponível
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Sobre mim" subtitle="Apresentação e estilo de trabalho." />
          <CardContent>
            <div className="rounded-2xl border border-white/10 bg-zinc-950/40 p-4 text-sm text-zinc-200 whitespace-pre-wrap">
              {data.about ? data.about : "Sem descrição ainda."}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Contato" subtitle="Canais informados no perfil." />
          <CardContent className="space-y-3 text-sm">
            <InfoRow label="Telefone" value={data.phone || "-"} />
            <InfoRow label="WhatsApp" value={data.whatsapp || "-"} />
            <InfoRow label="Instagram" value={data.instagram || "-"} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-zinc-400">{label}</span>
      <span className="text-zinc-100 font-medium">{value}</span>
    </div>
  );
}
