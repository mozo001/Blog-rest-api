from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.core.mail import send_mail
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import EmailOTP

User = get_user_model()


def _issue_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'email': user.email,
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


class UserRegistrationSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    full_name = serializers.CharField(required=True, max_length=255)
    password = serializers.CharField(write_only=True, required=True, min_length=8)

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email=email, is_active=True).exists():
            raise serializers.ValidationError('Email is already in use.')
        return email

    def create(self, validated_data):
        email = validated_data['email']
        password = validated_data['password']
        full_name = validated_data['full_name']

        user, _ = User.objects.get_or_create(
            email=email,
            defaults={'full_name': full_name, 'is_active': False},
        )
        user.full_name = full_name
        user.set_password(password)
        user.is_active = False
        user.is_email_verified = False
        user.save()

        otp = EmailOTP.generate_for_user(user=user, purpose=EmailOTP.Purpose.REGISTRATION)
        send_mail(
            subject='Your Registration OTP',
            message=f'Your OTP for registration is: {otp.code}. It will expire in 10 minutes.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
        return user


class VerifyRegistrationOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(required=True, min_length=6, max_length=6)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        submitted_code = attrs['otp'].strip()

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError({'email': 'User with this email does not exist.'})

        otp_obj = (
            EmailOTP.objects.filter(
                user=user,
                purpose=EmailOTP.Purpose.REGISTRATION,
                code=submitted_code,
                is_used=False,
            )
            .order_by('-created_at')
            .first()
        )
        if not otp_obj or not otp_obj.is_valid():
            raise serializers.ValidationError({'otp': 'Invalid or expired OTP.'})

        attrs['user'] = user
        attrs['email_otp'] = otp_obj
        return attrs

    def save(self, **kwargs):
        user = self.validated_data['user']
        otp_obj = self.validated_data['email_otp']

        otp_obj.is_used = True
        otp_obj.save(update_fields=['is_used'])

        user.is_active = True
        user.is_email_verified = True
        user.save(update_fields=['is_active', 'is_email_verified'])

        return _issue_tokens_for_user(user)


class EmailPasswordLoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        password = attrs['password']

        user = authenticate(request=self.context.get('request'), username=email, password=password)
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active or not user.is_email_verified:
            raise serializers.ValidationError('User account is not verified or active.')

        attrs['user'] = user
        return attrs

    def save(self, **kwargs):
        return _issue_tokens_for_user(self.validated_data['user'])


class RequestLoginOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        email = value.strip().lower()
        if not User.objects.filter(email=email, is_active=True, is_email_verified=True).exists():
            raise serializers.ValidationError('No active verified user found with this email.')
        return email

    def save(self, **kwargs):
        user = User.objects.get(email=self.validated_data['email'])
        otp_obj = EmailOTP.generate_for_user(user=user, purpose=EmailOTP.Purpose.LOGIN)
        send_mail(
            subject='Your Login OTP',
            message=f'Your OTP for login is: {otp_obj.code}. It will expire in 10 minutes.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
        return {'message': 'OTP sent to your email.'}


class VerifyLoginOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(required=True, min_length=6, max_length=6)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        submitted_code = attrs['otp'].strip()

        try:
            user = User.objects.get(email=email, is_active=True)
        except User.DoesNotExist:
            raise serializers.ValidationError({'email': 'User with this email does not exist.'})

        otp_obj = (
            EmailOTP.objects.filter(
                user=user,
                purpose=EmailOTP.Purpose.LOGIN,
                code=submitted_code,
                is_used=False,
            )
            .order_by('-created_at')
            .first()
        )
        if not otp_obj or not otp_obj.is_valid():
            raise serializers.ValidationError({'otp': 'Invalid or expired OTP.'})

        attrs['user'] = user
        attrs['email_otp'] = otp_obj
        return attrs

    def save(self, **kwargs):
        user = self.validated_data['user']
        otp_obj = self.validated_data['email_otp']

        otp_obj.is_used = True
        otp_obj.save(update_fields=['is_used'])

        return _issue_tokens_for_user(user)


class RequestPasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        email = value.strip().lower()
        if not User.objects.filter(email=email, is_active=True).exists():
            raise serializers.ValidationError('User with this email does not exist.')
        return email

    def save(self, **kwargs):
        user = User.objects.get(email=self.validated_data['email'])
        otp_obj = EmailOTP.generate_for_user(user=user, purpose=EmailOTP.Purpose.PASSWORD_RESET)
        send_mail(
            subject='Your Password Reset OTP',
            message=f'Your OTP for password reset is: {otp_obj.code}. It will expire in 10 minutes.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
        return {'message': 'Password reset OTP sent to email.'}


class VerifyPasswordResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(required=True, min_length=6, max_length=6)
    new_password = serializers.CharField(write_only=True, required=True, min_length=8)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        submitted_code = attrs['otp'].strip()

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError({'email': 'User with this email does not exist.'})

        otp_obj = (
            EmailOTP.objects.filter(
                user=user,
                purpose=EmailOTP.Purpose.PASSWORD_RESET,
                code=submitted_code,
                is_used=False,
            )
            .order_by('-created_at')
            .first()
        )
        if not otp_obj or not otp_obj.is_valid():
            raise serializers.ValidationError({'otp': 'Invalid or expired OTP.'})

        attrs['user'] = user
        attrs['email_otp'] = otp_obj
        return attrs

    def save(self, **kwargs):
        user = self.validated_data['user']
        otp_obj = self.validated_data['email_otp']
        new_password = self.validated_data['new_password']

        otp_obj.is_used = True
        otp_obj.save(update_fields=['is_used'])

        user.set_password(new_password)
        user.is_active = True
        user.is_email_verified = True
        user.save(update_fields=['password', 'is_active', 'is_email_verified'])

        return _issue_tokens_for_user(user)