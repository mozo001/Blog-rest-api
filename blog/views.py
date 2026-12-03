from django.db.models import Count, Prefetch, Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response

from .models import Blog, Comment, Like
from .permissions import IsAuthorOrReadOnly
from .serializers import BlogSerializer, CommentSerializer, LikeSerializer


def get_optimized_blog_queryset():
    comments_qs = Comment.objects.select_related('user').order_by('-created_at')
    return (
        Blog.objects.select_related('author')
        .prefetch_related(Prefetch('comments', queryset=comments_qs))
        .annotate(
            likes_count=Count('likes', filter=Q(likes__like=Like.Choice.LIKE), distinct=True),
            dislikes_count=Count('likes', filter=Q(likes__like=Like.Choice.DISLIKE), distinct=True),
            comments_count=Count('comments', distinct=True),
        )
    )


class BlogListCreateView(generics.ListCreateAPIView):
    serializer_class = BlogSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return get_optimized_blog_queryset()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class BlogDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BlogSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    lookup_field = 'slug'

    def get_queryset(self):
        return get_optimized_blog_queryset()


class LikeCreateOrUpdateView(generics.CreateAPIView):
    serializer_class = LikeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        blog = serializer.validated_data['blog']
        choice = serializer.validated_data['like']

        like_obj, _ = Like.objects.update_or_create(
            blog=blog,
            user=request.user,
            defaults={'like': choice},
        )
        output = self.get_serializer(like_obj)
        return Response(output.data, status=status.HTTP_201_CREATED)


class CommentCreateView(generics.CreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)