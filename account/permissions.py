from rest_framework import permissions


def _is_active_unblocked(user):
    return bool(
        user
        and user.is_authenticated
        and user.is_active
        and not getattr(user, "is_blocked", False)
    )


def _user_role(user):
    return getattr(user, "role", None)


class IsNotBlocked(permissions.BasePermission):
    message = "Your account is inactive or has been blocked by an administrator."

    def has_permission(self, request, view):
        return _is_active_unblocked(request.user)


class IsAdminUserRole(permissions.BasePermission):
    message = "Only administrators can perform this action."

    def has_permission(self, request, view):
        if not _is_active_unblocked(request.user):
            return False
        return _user_role(request.user) == "ADMIN"


class IsOwnerOrAdmin(permissions.BasePermission):
    message = "You do not have permission to access or modify this account."

    def has_permission(self, request, view):
        return _is_active_unblocked(request.user)

    def has_object_permission(self, request, view, obj):
        if not _is_active_unblocked(request.user):
            return False
        if _user_role(request.user) == "ADMIN":
            return True
        return obj == request.user