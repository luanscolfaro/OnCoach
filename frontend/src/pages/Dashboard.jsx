import { useContext, useEffect, useState } from "react";
import http from "../api/http";
import { AuthContext } from "../auth/AuthContext";
import { Card, CardHeader, CardContent, Button, Input, Alert, Badge } from "../components/ui";

export default function Dashboard() {
  const { user } = useContext(AuthContext);

  const [invite, setInvite] = useState(null);
  const [code, setCode] = useState("");
  const [students, setStudents] = useState([]);
  const [personal, setPersonal] = useState(null);
  const [msg, setMsg] = useState("");

  async function fetchStudents() {
    try {
      const res = await http.get("/api/network/my-students/");
      setStudents(res.data);
    } catch {
      setStudents([]);
    }
  }

  async function fetchPersonal() {
    try {
      const res = await http.get("/api/network/my-personal/");
      setPersonal(res.data);
    } catch {
      setPersonal(null);
    }
  }

  useEffect(() => {
    if (user.tipo_conta === "PERSONAL") fetchStudents();
    else fetchPersonal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generateInvite() {
    setMsg("");
    const res = await http.post("/api/network/invites/");
    setInvite(res.data);
    fetchStudents();
  }

  async function acceptInvite(e) {
    e.preventDefault();
    setMsg("");
    try {
      await http.post("/api/network/accept-invite/", { code });
      setMsg("Vínculo criado com sucesso.");
      setCode("");
      fetchPersonal();
    } catch {
      setMsg("Código inválido ou já utilizado.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Visão geral da sua conta no OnCoach.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Badge>Conta: {user.tipo_conta}</Badge>
          <Badge>Usuário: {user.username}</Badge>
        </div>
      </div>

      {user.tipo_conta === "PERSONAL" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Convite para aluno"
              subtitle="Gere um código e envie ao aluno para ele se vincular ao seu perfil."
              right={<Button onClick={generateInvite}>Gerar código</Button>}
            />
            <CardContent className="space-y-4">
              {invite ? (
                <Alert tone="success">
                  Código gerado: <b className="tracking-wider">{invite.code}</b>
                </Alert>
              ) : (
                <Alert>
                  Dica: gere um código novo sempre que for cadastrar um novo aluno.
                </Alert>
              )}
              {msg ? <Alert>{msg}</Alert> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Meus alunos"
              subtitle="Aqui aparece sua rede. Use os treinos e o acompanhamento para ver evolução."
            />
            <CardContent>
              {students.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  Nenhum aluno ainda. Gere um convite e vincule seu primeiro aluno.
                </div>
              ) : (
                <div className="space-y-3">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-950/40 p-4"
                    >
                      <div>
                        <p className="font-semibold">{s.aluno_username}</p>
                        <p className="text-xs text-zinc-400 mt-1">
                          {s.aluno_email ? s.aluno_email : "sem e-mail"}
                        </p>
                      </div>
                      <Badge>Aluno</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Vincular a um personal"
              subtitle="Digite o código que seu personal te enviou."
            />
            <CardContent className="space-y-4">
              <form onSubmit={acceptInvite} className="space-y-3">
                <Input
                  label="Código do personal"
                  placeholder="Ex: 8F2K9A"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <Button type="submit">Vincular</Button>
              </form>

              {msg ? <Alert tone={msg.includes("sucesso") ? "success" : "danger"}>{msg}</Alert> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Meu personal"
              subtitle="Quando você se vincula, o planejamento e os treinos ficam disponíveis."
            />
            <CardContent>
              {personal && personal.personal_username ? (
                <div className="rounded-xl border border-white/10 bg-zinc-950/40 p-4">
                  <p className="text-sm text-zinc-400">Vinculado a</p>
                  <p className="text-lg font-semibold mt-1">{personal.personal_username}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  Você ainda não está vinculado a um personal.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
