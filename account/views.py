from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsAdminUserRole, IsNotBlocked, IsOwnerOrAdmin
from .serializers import (
    EmailPasswordLoginSerializer,
    RequestLoginOTPSerializer,
    RequestPasswordResetSerializer,
    UserProfileSerializer,
    UserRegistrationSerializer,
    VerifyLoginOTPSerializer,
    VerifyPasswordResetOTPSerializer,
    VerifyRegistrationOTPSerializer,
)

User = get_user_model()


class UserRegistrationView(generics.GenericAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Registration successful. OTP sent."},
            status=status.HTTP_201_CREATED,
        )


class VerifyRegistrationOTPView(generics.GenericAPIView):
    serializer_class = VerifyRegistrationOTPSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.save()
        return Response(data, status=status.HTTP_200_OK)


class EmailPasswordLoginView(generics.GenericAPIView):
    serializer_class = EmailPasswordLoginSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RequestLoginOTPView(generics.GenericAPIView):
    serializer_class = RequestLoginOTPSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Login OTP sent."}, status=status.HTTP_200_OK)


class VerifyLoginOTPView(generics.GenericAPIView):
    serializer_class = VerifyLoginOTPSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RequestPasswordResetView(generics.GenericAPIView):
    serializer_class = RequestPasswordResetSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Password reset OTP sent."},
            status=status.HTTP_200_OK,
        )


class VerifyPasswordResetOTPView(generics.GenericAPIView):
    serializer_class = VerifyPasswordResetOTPSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Password reset successful."},
            status=status.HTTP_200_OK,
        )


class CurrentUserProfileView(generics.RetrieveUpdateDestroyAPIView):
    """Allows an authenticated, unblocked user to view, edit, or deactivate their own account."""

    serializer_class = UserProfileSerializer
    permission_classes = [IsNotBlocked, IsOwnerOrAdmin]

    def get_object(self):
        return self.request.user

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])


class BlockUserAccountView(APIView):
    """Admin-only endpoint to block a user account."""

    permission_classes = [IsAdminUserRole]

    def post(self, request, user_id):
        target_user = get_object_or_404(User, pk=user_id)
        if target_user == request.user:
            return Response(
                {"detail": "You cannot block your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        target_user.is_blocked = True
        target_user.is_active = False
        target_user.save(update_fields=["is_blocked", "is_active"])
        return Response(
            {"detail": f"Account for {target_user.email} has been blocked."},
            status=status.HTTP_200_OK,
        )


class UnblockUserAccountView(APIView):
    """Admin-only endpoint to unblock a user account."""

    permission_classes = [IsAdminUserRole]

    def post(self, request, user_id):
        target_user = get_object_or_404(User, pk=user_id)
        target_user.is_blocked = False
        target_user.is_active = True
        target_user.save(update_fields=["is_blocked", "is_active"])
        return Response(
            {"detail": f"Account for {target_user.email} has been unblocked."},
            status=status.HTTP_200_OK,
        )