from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Blog(models.Model):
    class Badge(models.TextChoices):
        NONE = "NONE", "None"
        PICK = "EDITOR_PICK", "Editor's Pick"
        FEATURED = "FEATURED", "Featured"
        TRENDING = "TRENDING", "Trending"

    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="blogs")
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField(blank=True)
    content = models.TextField()
    rank = models.PositiveIntegerField(default=0)
    badge = models.CharField(max_length=20, choices=Badge.choices, default=Badge.NONE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def _generate_unique_slug(self):
        base_slug = slugify(self.title) or 'blog'
        slug = base_slug[:120]
        counter = 1

        while Blog.objects.filter(slug=slug).exclude(pk=self.pk).exists():
            suffix = f'-{counter}'
            slug = f'{base_slug[:120 - len(suffix)]}{suffix}'
            counter += 1
        return slug

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._generate_unique_slug()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Like(models.Model):
    class Choice(models.TextChoices):
        LIKE = 'LIKE', 'Like'
        DISLIKE = 'DISLIKE', 'Dislike'

    blog = models.ForeignKey(Blog, on_delete=models.CASCADE, related_name='likes')
    like = models.CharField(max_length=7, choices=Choice.choices)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='likes',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('blog', 'user')

    def __str__(self):
        return f"{self.user.email} {self.like.lower()}s {self.blog.title}"


class Comment(models.Model):
    blog = models.ForeignKey(Blog, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='comments',
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} commented on {self.blog.title}"