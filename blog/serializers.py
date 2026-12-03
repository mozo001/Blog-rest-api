from rest_framework import serializers

from .models import Blog, Comment, Like


class BlogListDetailSerializer(serializers.ModelSerializer):
    author_email = serializers.EmailField(source="author.email", read_only=True)
    author_name = serializers.CharField(source="author.full_name", read_only=True)
    like_count = serializers.IntegerField(read_only=True, default=0)
    comment_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Blog
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "content",
            "author",
            "author_email",
            "author_name",
            "rank",
            "badge",
            "like_count",
            "comment_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class BlogCreateUpdateSerializer(serializers.ModelSerializer):
    """Used by AUTHORs to create/edit posts; excludes rank and badge."""

    class Meta:
        model = Blog
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "content",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]


class BlogRankBadgeSerializer(serializers.ModelSerializer):
    """Used exclusively by EDITORs (and ADMINs) to set post rank and badge."""

    rank = serializers.IntegerField(min_value=0, required=False)
    badge = serializers.CharField(max_length=50, allow_blank=True, allow_null=True, required=False)

    class Meta:
        model = Blog
        fields = ["id", "title", "slug", "rank", "badge"]
        read_only_fields = ["id", "title", "slug"]


class LikeSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    like = serializers.ChoiceField(
        choices=[("LIKE", "Like"), ("DISLIKE", "Dislike")],
        default="LIKE",
        required=False,
    )

    class Meta:
        model = Like
        fields = ["id", "user", "user_email", "blog", "like"]
        read_only_fields = ["id", "user", "user_email", "blog"]


class CommentSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = Comment
        fields = [
            "id",
            "user",
            "user_email",
            "user_name",
            "blog",
            "content",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "user", "user_email", "user_name", "blog", "created_at", "updated_at"]