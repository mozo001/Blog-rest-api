from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Blog, Comment, Like
from .permissions import (
    CanCreateBlogPost,
    CanReadAndInteractWhenAuthenticated,
    IsCommentOwnerOrReadOnly,
    IsEditorOrAdmin,
    IsPostAuthorOrReadOnly,
)
from .serializers import (
    BlogCreateUpdateSerializer,
    BlogListDetailSerializer,
    BlogRankBadgeSerializer,
    CommentSerializer,
    LikeSerializer,
)


class BlogListCreateView(generics.ListCreateAPIView):
    """
    - GET: Anyone can list blog posts (ordered by rank, then newest).
    - POST: Only authenticated, unblocked AUTHORs (or ADMINs) can create posts.
    """

    def get_queryset(self):
        return (
            Blog.objects.select_related("author")
            .annotate(
                like_count=Count("likes", filter=Q(likes__like="LIKE"), distinct=True),
                comment_count=Count("comments", distinct=True),
            )
            .order_by("-rank", "-created_at")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return BlogCreateUpdateSerializer
        return BlogListDetailSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [CanCreateBlogPost()]
        return [CanReadAndInteractWhenAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class BlogDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    - GET: Retrieve a single blog post by slug.
    - PUT / PATCH / DELETE: Only the post author (or ADMIN) can modify/delete.
    """

    lookup_field = "slug"
    permission_classes = [IsPostAuthorOrReadOnly]

    def get_queryset(self):
        return (
            Blog.objects.select_related("author")
            .annotate(
                like_count=Count("likes", filter=Q(likes__like="LIKE"), distinct=True),
                comment_count=Count("comments", distinct=True),
            )
        )

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return BlogCreateUpdateSerializer
        return BlogListDetailSerializer


class BlogRankBadgeView(generics.UpdateAPIView):
    """Only EDITORs (or ADMINs) can rank a post or assign a badge."""

    queryset = Blog.objects.all()
    lookup_field = "slug"
    serializer_class = BlogRankBadgeSerializer
    permission_classes = [IsEditorOrAdmin]


class BlogLikeToggleOrCreateView(APIView):
    """
    Authenticated, unblocked users (including READERS) can like or react to a post
    without creating duplicate rows per user + blog.
    """

    permission_classes = [CanReadAndInteractWhenAuthenticated]

    def post(self, request, slug):
        blog = get_object_or_404(Blog, slug=slug)
        serializer = LikeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reaction = serializer.validated_data.get("like", "LIKE")

        like_obj, _ = Like.objects.update_or_create(
            user=request.user,
            blog=blog,
            defaults={"like": reaction},
        )
        return Response(LikeSerializer(like_obj).data, status=status.HTTP_200_OK)

    def delete(self, request, slug):
        """Allows an authenticated user to remove their like/reaction (unlike)."""
        blog = get_object_or_404(Blog, slug=slug)
        deleted_count, _ = Like.objects.filter(user=request.user, blog=blog).delete()
        if deleted_count == 0:
            return Response(
                {"detail": "No like found for this user on this post."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"detail": "Like removed."}, status=status.HTTP_200_OK)


class BlogCommentListCreateView(generics.ListCreateAPIView):
    """
    - GET: List comments on a specific blog post.
    - POST: Any authenticated, unblocked user (including READERS) can comment.
    """

    serializer_class = CommentSerializer
    permission_classes = [CanReadAndInteractWhenAuthenticated]

    def get_blog(self):
        return get_object_or_404(Blog, slug=self.kwargs["slug"])

    def get_queryset(self):
        blog = self.get_blog()
        return Comment.objects.filter(blog=blog).select_related("user", "blog").order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, blog=self.get_blog())


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    - GET: Retrieve a single comment.
    - PUT / PATCH / DELETE: Only the comment owner (or ADMIN) can edit or delete.
    """

    queryset = Comment.objects.select_related("user", "blog")
    serializer_class = CommentSerializer
    permission_classes = [IsCommentOwnerOrReadOnly]