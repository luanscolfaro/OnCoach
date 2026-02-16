from django.contrib.auth import get_user_model

User = get_user_model()

def create_user(*, username, email, password, tipo_conta):
    user = User(
        username=username,
        email=email,
        tipo_conta=tipo_conta
    )
    user.set_password(password)
    user.save()
    return user
