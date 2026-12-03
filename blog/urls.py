from django.urls import path

from .views import (
    BlogCommentListCreateView,
    BlogDetailView,
    BlogLikeToggleOrCreateView,
    BlogListCreateView,
    BlogRankBadgeView,
    CommentDetailView,
)

urlpatterns = [
    path("blogs/", BlogListCreateView.as_view(), name="blog-list-create"),
    path("blogs/<slug:slug>/", BlogDetailView.as_view(), name="blog-detail"),
    path("blogs/<slug:slug>/rank-badge/", BlogRankBadgeView.as_view(), name="blog-rank-badge"),
    path("blogs/<slug:slug>/like/", BlogLikeToggleOrCreateView.as_view(), name="blog-like"),
    path("blogs/<slug:slug>/comments/", BlogCommentListCreateView.as_view(), name="blog-comments"),
    path("comments/<int:pk>/", CommentDetailView.as_view(), name="comment-detail"),
]