from django.urls import path

from .views import (
    EmailPasswordLoginView,
    JWTTokenRefreshView,
    RequestLoginOTPView,
    RequestPasswordResetView,
    UserRegistrationView,
    VerifyLoginOTPView,
    VerifyPasswordResetOTPView,
    VerifyRegistrationOTPView,
)

urlpatterns = [
    path('register/', UserRegistrationView.as_view(), name='user-register'),
    path('register/verify-otp/', VerifyRegistrationOTPView.as_view(), name='verify-registration-otp'),
    path('login/', EmailPasswordLoginView.as_view(), name='email-password-login'),
    path('login/request-otp/', RequestLoginOTPView.as_view(), name='request-login-otp'),
    path('login/verify-otp/', VerifyLoginOTPView.as_view(), name='verify-login-otp'),
    path('password-reset/request/', RequestPasswordResetView.as_view(), name='request-password-reset'),
    path('password-reset/verify/', VerifyPasswordResetOTPView.as_view(), name='verify-password-reset'),
    path('token/refresh/', JWTTokenRefreshView.as_view(), name='jwt-token-refresh'),
]