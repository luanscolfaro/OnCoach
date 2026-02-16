from django.core.cache import cache
from django.db.models import Q
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.models import Thread, Message, ThreadRead
from .serializers import ThreadSerializer, MessageSerializer, SendMessageSerializer
from chat.realtime import broadcast_message
from .serializers import MessageSerializer

from training.selectors import personal_owns_student, get_active_link_for_student


TYPING_TTL_SECONDS = 6


def normalize_pair(a_id: int, b_id: int):
    return (a_id, b_id) if a_id < b_id else (b_id, a_id)


def can_chat(user, other_id: int) -> bool:
    if other_id == user.id:
        return False

    tipo = getattr(user, "tipo_conta", "")

    if tipo == "PERSONAL":
        from django.contrib.auth import get_user_model
        User = get_user_model()
        student = User.objects.filter(id=other_id, tipo_conta="ALUNO").first()
        if not student:
            return False
        return bool(personal_owns_student(personal=user, student=student))

    if tipo == "ALUNO":
        link = get_active_link_for_student(user)
        if not link:
            return False
        return int(getattr(link, "personal_id", 0)) == int(other_id)

    return False


def typing_key(thread_id: int, user_id: int) -> str:
    return f"typing:{thread_id}:{user_id}"


class ThreadListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Thread.objects.filter(Q(user_a=request.user) | Q(user_b=request.user)).order_by("-updated_at")
        safe = []
        for t in qs:
            other_id = t.user_b_id if t.user_a_id == request.user.id else t.user_a_id
            if can_chat(request.user, other_id):
                safe.append(t)

        return Response(ThreadSerializer(safe, many=True, context={"request": request}).data)

    def post(self, request):
        other_id_raw = request.data.get("other_user_id")
        if not other_id_raw:
            return Response({"detail": "Informe other_user_id."}, status=400)

        other_id = int(other_id_raw)

        if not can_chat(request.user, other_id):
            return Response({"detail": "Você só pode conversar com usuários vinculados à sua rede."}, status=403)

        a, b = normalize_pair(request.user.id, other_id)
        thread, _ = Thread.objects.get_or_create(user_a_id=a, user_b_id=b)

        return Response(ThreadSerializer(thread, context={"request": request}).data, status=201)


class ThreadMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, thread_id: int):
        thread = Thread.objects.filter(id=thread_id).first()
        if not thread:
            return Response({"detail": "Thread não encontrada."}, status=404)

        if request.user.id not in [thread.user_a_id, thread.user_b_id]:
            return Response({"detail": "Sem permissão."}, status=403)

        other_id = thread.user_b_id if thread.user_a_id == request.user.id else thread.user_a_id
        if not can_chat(request.user, other_id):
            return Response({"detail": "Conversa não permitida fora da rede."}, status=403)

        limit = int(request.query_params.get("limit", "80"))
        qs = Message.objects.filter(thread=thread).order_by("-created_at")[:limit]
        data = MessageSerializer(list(reversed(qs)), many=True, context={"request": request}).data
        return Response(data)


class SendMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, thread_id: int):
        thread = Thread.objects.filter(id=thread_id).first()
        if not thread:
            return Response({"detail": "Thread não encontrada."}, status=404)

        if request.user.id not in [thread.user_a_id, thread.user_b_id]:
            return Response({"detail": "Sem permissão."}, status=403)

        other_id = thread.user_b_id if thread.user_a_id == request.user.id else thread.user_a_id
        if not can_chat(request.user, other_id):
            return Response({"detail": "Conversa não permitida fora da rede."}, status=403)

        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        msg = Message.objects.create(
            thread=thread,
            sender=request.user,
            text=(serializer.validated_data.get("text") or "").strip(),
            image=serializer.validated_data.get("image", None),
        )
        thread.save()

        payload = MessageSerializer(msg, context={"request": request}).data

        # NÃO deixa o endpoint cair se o WS estiver com problema
        try:
            from chat.realtime import broadcast_message
            broadcast_message(thread.id, payload)
        except Exception:
            pass

        return Response(payload, status=201)



class MarkThreadReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, thread_id: int):
        thread = Thread.objects.filter(id=thread_id).first()
        if not thread:
            return Response({"detail": "Thread não encontrada."}, status=404)

        if request.user.id not in [thread.user_a_id, thread.user_b_id]:
            return Response({"detail": "Sem permissão."}, status=403)

        other_id = thread.user_b_id if thread.user_a_id == request.user.id else thread.user_a_id
        if not can_chat(request.user, other_id):
            return Response({"detail": "Conversa não permitida fora da rede."}, status=403)

        tr, _ = ThreadRead.objects.get_or_create(thread=thread, user=request.user)
        tr.last_read_at = timezone.now()
        tr.save(update_fields=["last_read_at"])
        return Response({"ok": True})


class UnreadTotalView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Thread.objects.filter(Q(user_a=request.user) | Q(user_b=request.user))
        total = 0
        for t in qs:
            other_id = t.user_b_id if t.user_a_id == request.user.id else t.user_a_id
            if not can_chat(request.user, other_id):
                continue
            tr, _ = ThreadRead.objects.get_or_create(thread=t, user=request.user)
            last_read_at = tr.last_read_at or timezone.make_aware(timezone.datetime.min)
            total += t.messages.filter(created_at__gt=last_read_at).exclude(sender=request.user).count()
        return Response({"total_unread": total})


class TypingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, thread_id: int):
        thread = Thread.objects.filter(id=thread_id).first()
        if not thread:
            return Response({"detail": "Thread não encontrada."}, status=404)

        if request.user.id not in [thread.user_a_id, thread.user_b_id]:
            return Response({"detail": "Sem permissão."}, status=403)

        other_id = thread.user_b_id if thread.user_a_id == request.user.id else thread.user_a_id
        if not can_chat(request.user, other_id):
            return Response({"detail": "Conversa não permitida fora da rede."}, status=403)

        typing = bool(request.data.get("typing", False))
        key = typing_key(thread_id, request.user.id)

        if typing:
            cache.set(key, True, timeout=TYPING_TTL_SECONDS)
        else:
            cache.delete(key)

        return Response({"ok": True})

    def get(self, request, thread_id: int):
        thread = Thread.objects.filter(id=thread_id).first()
        if not thread:
            return Response({"detail": "Thread não encontrada."}, status=404)

        if request.user.id not in [thread.user_a_id, thread.user_b_id]:
            return Response({"detail": "Sem permissão."}, status=403)

        other_id = thread.user_b_id if thread.user_a_id == request.user.id else thread.user_a_id
        if not can_chat(request.user, other_id):
            return Response({"detail": "Conversa não permitida fora da rede."}, status=403)

        other_typing = bool(cache.get(typing_key(thread_id, other_id), False))
        return Response({"other_typing": other_typing})
