from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def broadcast_message(thread_id: int, message_payload: dict):
    channel_layer = get_channel_layer()
    if not channel_layer:
        return

    async_to_sync(channel_layer.group_send)(
        f"thread_{thread_id}",
        {
            "type": "message_event",
            "message": message_payload,
        },
    )
