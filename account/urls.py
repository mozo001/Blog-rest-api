from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    BlockUserAccountView,
    CurrentUserProfileView,
    EmailPasswordLoginView,
    RequestLoginOTPView,
    RequestPasswordResetView,
    UnblockUserAccountView,
    UserRegistrationView,
    VerifyLoginOTPView,
    VerifyPasswordResetOTPView,
    VerifyRegistrationOTPView,
)

urlpatterns = [
    path("register/", UserRegistrationView.as_view(), name="register"),
    path("register/verify-otp/", VerifyRegistrationOTPView.as_view(), name="verify-register-otp"),
    path("login/", EmailPasswordLoginView.as_view(), name="login"),
    path("login/request-otp/", RequestLoginOTPView.as_view(), name="request-login-otp"),
    path("login/verify-otp/", VerifyLoginOTPView.as_view(), name="verify-login-otp"),
    path("password-reset/request/", RequestPasswordResetView.as_view(), name="request-password-reset"),
    path("password-reset/verify/", VerifyPasswordResetOTPView.as_view(), name="verify-password-reset"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("me/", CurrentUserProfileView.as_view(), name="current-user-profile"),
    path("users/<int:user_id>/block/", BlockUserAccountView.as_view(), name="block-user"),
    path("users/<int:user_id>/unblock/", UnblockUserAccountView.as_view(), name="unblock-user"),
]