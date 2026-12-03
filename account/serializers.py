from typing import Any, cast

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.core.mail import send_mail
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import EmailOTP

User = get_user_model()


def _get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_email_verified": user.is_email_verified,
            "is_blocked": user.is_blocked,
        },
    }


def _check_not_blocked(user):
    if user.is_blocked:
        raise serializers.ValidationError("This account has been blocked by an administrator.")


def _get_latest_valid_otp(user, code, purpose):
    otp_obj = (
        EmailOTP.objects.filter(user=user, purpose=purpose, is_used=False)
        .order_by("-created_at")
        .first()
    )
    if not otp_obj or otp_obj.otp != code:
        raise serializers.ValidationError({"otp": "Invalid OTP."})
    if not otp_obj.is_valid():
        raise serializers.ValidationError({"otp": "OTP has expired."})
    return otp_obj


def _send_otp_email(recipient_email, subject, message):
    from_email = getattr(settings, "DEFAULT_FROM_EMAIL", None) or "noreply@example.com"
    send_mail(
        subject=subject,
        message=message,
        from_email=from_email,
        recipient_list=[recipient_email],
    )


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=[
            (User.Role.READER, "Reader"),
            (User.Role.AUTHOR, "Author"),
        ],
        default=User.Role.READER,
        required=False,
    )

    class Meta:
        model = User
        fields = ["email", "full_name", "password", "role"]

    def validate_email(self, value):
        email = value.lower().strip()
        existing_active = User.objects.filter(email=email, is_active=True).first()
        if existing_active:
            if existing_active.is_blocked:
                raise serializers.ValidationError("This account has been blocked by an administrator.")
            raise serializers.ValidationError("An active account with this email already exists.")
        return email

    def create(self, validated_data):
        email = validated_data["email"]
        password = validated_data.pop("password")
        role = validated_data.pop("role", User.Role.READER)
        full_name = validated_data.get("full_name", "")

        user = User.objects.filter(email=email, is_active=False).first()
        if user:
            _check_not_blocked(user)
            user.full_name = full_name
            user.role = role
            user.is_email_verified = False
            user.set_password(password)
            user.save(update_fields=["full_name", "role", "is_email_verified", "password", "updated_at"])
        else:
            user = User.objects.create_user(
                email=email,
                password=password,
                full_name=full_name,
                role=role,
                is_active=False,
                is_email_verified=False,
            )

        otp_record = EmailOTP.generate_for_user(
            user=user,
            purpose=EmailOTP.Purpose.REGISTRATION,
        )
        _send_otp_email(
            recipient_email=user.email,
            subject="Your Registration OTP",
            message=f"Your OTP for registration is: {otp_record.otp}. It will expire in 10 minutes.",
        )
        return user


class VerifyRegistrationOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        code = attrs["otp"].strip()

        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"email": "No account found with this email."})
        _check_not_blocked(user)

        otp_obj = _get_latest_valid_otp(user, code, EmailOTP.Purpose.REGISTRATION)
        attrs["user"] = user
        attrs["otp_obj"] = otp_obj
        return attrs

    def save(self, **kwargs):
        validated_data = cast(dict[str, Any], self.validated_data)
        if validated_data is None:
            raise AssertionError("You must call .is_valid() before calling .save().")

        user = validated_data["user"]
        otp_obj = validated_data["otp_obj"]

        otp_obj.is_used = True
        otp_obj.save(update_fields=["is_used"])

        user.is_active = True
        user.is_email_verified = True
        user.save(update_fields=["is_active", "is_email_verified", "updated_at"])

        return _get_tokens_for_user(user)


class EmailPasswordLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        password = attrs["password"]

        user_record = User.objects.filter(email=email).first()
        if not user_record:
            raise serializers.ValidationError("Invalid email or password.")

        _check_not_blocked(user_record)
        if not user_record.is_active or not user_record.is_email_verified:
            raise serializers.ValidationError("Please verify your email OTP before logging in.")

        user = authenticate(request=self.context.get("request"), email=email, password=password)
        if not user:
            raise serializers.ValidationError("Invalid email or password.")

        return _get_tokens_for_user(user)


class RequestLoginOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"email": "No account found with this email."})

        _check_not_blocked(user)
        if not user.is_active or not user.is_email_verified:
            raise serializers.ValidationError({"email": "Account is not verified or active."})

        attrs["user"] = user
        return attrs

    def save(self, **kwargs):
        validated_data = cast(dict[str, Any], self.validated_data)
        user = validated_data["user"]
        otp_record = EmailOTP.generate_for_user(
            user=user,
            purpose=EmailOTP.Purpose.LOGIN,
        )
        _send_otp_email(
            recipient_email=user.email,
            subject="Your Login OTP",
            message=f"Your OTP for login is: {otp_record.otp}. It will expire in 10 minutes.",
        )
        return user


class VerifyLoginOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        code = attrs["otp"].strip()

        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"email": "No account found with this email."})

        _check_not_blocked(user)
        if not user.is_active or not user.is_email_verified:
            raise serializers.ValidationError({"email": "Account is not verified or active."})

        otp_obj = _get_latest_valid_otp(user, code, EmailOTP.Purpose.LOGIN)
        attrs["user"] = user
        attrs["otp_obj"] = otp_obj
        return attrs

    def save(self, **kwargs):
        validated_data = cast(dict[str, Any], self.validated_data)
        user = validated_data["user"]
        otp_obj = validated_data["otp_obj"]

        otp_obj.is_used = True
        otp_obj.save(update_fields=["is_used"])

        return _get_tokens_for_user(user)


class RequestPasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"email": "No account found with this email."})

        _check_not_blocked(user)
        attrs["user"] = user
        return attrs

    def save(self, **kwargs):
        validated_data = cast(dict[str, Any], self.validated_data)
        user = validated_data["user"]
        otp_record = EmailOTP.generate_for_user(
            user=user,
            purpose=EmailOTP.Purpose.PASSWORD_RESET,
        )
        _send_otp_email(
            recipient_email=user.email,
            subject="Password Reset OTP",
            message=f"Your OTP for password reset is: {otp_record.otp}. It will expire in 10 minutes.",
        )
        return user


class VerifyPasswordResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        code = attrs["otp"].strip()

        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"email": "No account found with this email."})

        _check_not_blocked(user)
        otp_obj = _get_latest_valid_otp(user, code, EmailOTP.Purpose.PASSWORD_RESET)
        attrs["user"] = user
        attrs["otp_obj"] = otp_obj
        return attrs

    def save(self, **kwargs):
        validated_data = cast(dict[str, Any], self.validated_data)
        user = validated_data["user"]
        otp_obj = validated_data["otp_obj"]

        otp_obj.is_used = True
        otp_obj.save(update_fields=["is_used"])

        user.set_password(validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "role",
            "is_email_verified",
            "is_blocked",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "email",
            "role",
            "is_email_verified",
            "is_blocked",
            "is_active",
            "created_at",
            "updated_at",
        ]