from django.urls import path

from .views import (
    BlogDetailView,
    BlogListCreateView,
    CommentCreateView,
    LikeCreateOrUpdateView,
)

urlpatterns = [
    path('blogs/', BlogListCreateView.as_view(), name='blog-list-create'),
    path('blogs/<slug:slug>/', BlogDetailView.as_view(), name='blog-detail'),
    path('likes/', LikeCreateOrUpdateView.as_view(), name='like-create-update'),
    path('comments/', CommentCreateView.as_view(), name='comment-create'),
]