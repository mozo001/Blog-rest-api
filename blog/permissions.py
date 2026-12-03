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


class CanReadAndInteractWhenAuthenticated(permissions.BasePermission):
    message = "You must be logged in with an active account to perform this action."

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return _is_active_unblocked(request.user)


class CanCreateBlogPost(permissions.BasePermission):
    message = "Only authors can create blog posts."

    def has_permission(self, request, view):
        if not _is_active_unblocked(request.user):
            return False
        return _user_role(request.user) in ("AUTHOR", "ADMIN")


class IsPostAuthorOrReadOnly(permissions.BasePermission):
    message = "Only the post author can edit or delete this post."

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return _is_active_unblocked(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not _is_active_unblocked(request.user):
            return False
        if _user_role(request.user) == "ADMIN":
            return True
        return getattr(obj, "author", None) == request.user


class IsEditorOrAdmin(permissions.BasePermission):
    message = "Only editors can rank posts or assign badges."

    def has_permission(self, request, view):
        if not _is_active_unblocked(request.user):
            return False
        return _user_role(request.user) in ("EDITOR", "ADMIN")


class IsCommentOwnerOrReadOnly(permissions.BasePermission):
    message = "You can only edit or delete your own comments."

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return _is_active_unblocked(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not _is_active_unblocked(request.user):
            return False
        if _user_role(request.user) == "ADMIN":
            return True
        comment_owner = getattr(obj, "user", None) or getattr(obj, "author", None)
        return comment_owner == request.user