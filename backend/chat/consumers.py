import json

from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone

from chat.models import Thread, Message, ThreadRead
from chat.permissions import can_chat


@database_sync_to_async
def get_thread(thread_id: int):
    return Thread.objects.filter(id=thread_id).first()


@database_sync_to_async
def validate_member_and_network(thread: Thread, user):
    if user.id not in [thread.user_a_id, thread.user_b_id]:
        return False
    other_id = thread.user_b_id if thread.user_a_id == user.id else thread.user_a_id
    return can_chat(user, other_id)


@database_sync_to_async
def create_message(thread: Thread, user, text: str):
    msg = Message.objects.create(thread=thread, sender=user, text=text.strip())
    thread.save()
    return msg


@database_sync_to_async
def mark_read(thread: Thread, user):
    tr, _ = ThreadRead.objects.get_or_create(thread=thread, user=user)
    tr.last_read_at = timezone.now()
    tr.save(update_fields=["last_read_at"])
    return tr.last_read_at


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or not getattr(self.user, "is_authenticated", False):
            await self.close(code=4001)
            return

        self.thread_id = int(self.scope["url_route"]["kwargs"]["thread_id"])
        self.thread = await get_thread(self.thread_id)

        if not self.thread:
            await self.close(code=4004)
            return

        allowed = await validate_member_and_network(self.thread, self.user)
        if not allowed:
            await self.close(code=4003)
            return

        self.group_name = f"thread_{self.thread_id}"

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        await mark_read(self.thread, self.user)
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "read_event", "user_id": self.user.id},
        )

    async def disconnect(self, code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if not text_data:
            return

        payload = json.loads(text_data)
        event = payload.get("type")

        if event == "typing":
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "typing_event", "user_id": self.user.id, "typing": bool(payload.get("typing", False))},
            )
            return

        if event == "read":
            await mark_read(self.thread, self.user)
            await self.channel_layer.group_send(
                self.group_name,
                {"type": "read_event", "user_id": self.user.id},
            )
            return

        if event == "message":
            text = (payload.get("text") or "").strip()
            if not text:
                return

            msg = await create_message(self.thread, self.user, text)

            await self.channel_layer.group_send(
                self.group_name,
                {
                    "type": "message_event",
                    "message": {
                        "id": msg.id,
                        "thread": msg.thread_id,
                        "sender_id": msg.sender_id,
                        "sender_username": self.user.username,
                        "text": msg.text,
                        "image_url": None,
                        "created_at": msg.created_at.isoformat(),
                    },
                },
            )
            return

    # handlers

    async def typing_event(self, event):
        if event.get("user_id") == self.user.id:
            return
        payload = dict(event)
        payload.pop("type", None)
        payload["type"] = "typing"
        await self.send(text_data=json.dumps(payload))

    async def read_event(self, event):
        if event.get("user_id") == self.user.id:
            return
        payload = dict(event)
        payload.pop("type", None)
        payload["type"] = "read"
        await self.send(text_data=json.dumps(payload))

    async def message_event(self, event):
        payload = dict(event)
        payload.pop("type", None)
        payload["type"] = "message"
        await self.send(text_data=json.dumps(payload))
