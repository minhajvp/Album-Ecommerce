import uuid
from django.db import models
from django.utils.text import slugify

class MainCategory(models.Model):
    """
    Model representing top-level category classification for navigation (e.g. Books, Prints).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, unique=True)
    slug = models.SlugField(unique=True, max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "main categories"
        ordering = ['name']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
            original_slug = self.slug
            queryset = MainCategory.objects.all()
            if self.pk:
                queryset = queryset.exclude(pk=self.pk)
            count = 1
            while queryset.filter(slug=self.slug).exists():
                self.slug = f"{original_slug}-{count}"
                count += 1
        super().save(*args, **kwargs)


class Category(models.Model):
    """
    Model representing premium category classification for products.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    main_category = models.ForeignKey(MainCategory, related_name='subcategories', on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=255, unique=True)
    slug = models.SlugField(unique=True, max_length=255, blank=True)
    image = models.ImageField(upload_to='categories/', null=True, blank=True, help_text="Local upload of high-quality subcategory cover banner.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ['name']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
            original_slug = self.slug
            queryset = Category.objects.all()
            if self.pk:
                queryset = queryset.exclude(pk=self.pk)
            count = 1
            while queryset.filter(slug=self.slug).exists():
                self.slug = f"{original_slug}-{count}"
                count += 1
        super().save(*args, **kwargs)


class Product(models.Model):
    """
    Model representing a premium wedding album product.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category = models.ForeignKey(Category, related_name='products', on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, max_length=255, blank=True)
    short_description = models.TextField(blank=True)
    full_description = models.TextField(blank=True)
    # 10 digits total, 3 decimal places for Kuwaiti Dinar (KD) precision (e.g. 999.999)
    base_price = models.DecimalField(max_digits=10, decimal_places=3)
    cover_image = models.URLField(max_length=500, blank=True)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    min_pages = models.IntegerField(default=20, null=True, blank=True)
    max_pages = models.IntegerField(default=100, null=True, blank=True)
    size = models.CharField(max_length=255, null=True, blank=True)
    min_photo_count = models.IntegerField(default=0, null=True, blank=True)
    max_photo_count = models.IntegerField(default=100, null=True, blank=True)
    
    # New additions for Phase 1 & Logo engraving support
    colors = models.JSONField(default=list, blank=True)
    is_logo_engraving_supported = models.BooleanField(default=False)
    show_in_hero = models.BooleanField(default=False, help_text="Designate if this product is displayed in the main homepage hero slider.")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
            # Ensure unique slug
            original_slug = self.slug
            queryset = Product.objects.all()
            if self.pk:
                queryset = queryset.exclude(pk=self.pk)
            count = 1
            while queryset.filter(slug=self.slug).exists():
                self.slug = f"{original_slug}-{count}"
                count += 1
        super().save(*args, **kwargs)


class ProductGalleryImage(models.Model):
    """
    Model representing high-quality showcase images for a product's gallery slider.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, related_name='gallery_images', on_delete=models.CASCADE)
    image = models.URLField(max_length=500)
    display_order = models.IntegerField(default=0)

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return f"Gallery for {self.product.title} - {self.display_order}"


class AlbumSpecification(models.Model):
    """
    Model storing detailed luxury material and print specifications for wedding albums.
    Kept separate and in a One-to-One relationship to isolate detailed specs.
    """
    product = models.OneToOneField(Product, on_delete=models.CASCADE, primary_key=True, related_name='specification')
    material_type = models.CharField(max_length=255, blank=True, null=True, help_text="e.g. Italian Silk, French Velvet, Premium Linen")
    paper_quality = models.CharField(max_length=255, blank=True, null=True, help_text="e.g. Fine-Art Archival Matte, Heavyweight Lustre")
    binding_type = models.CharField(max_length=255, blank=True, null=True, help_text="e.g. Lay-Flat Hand-Bound, Premium Bookbound")
    album_size = models.CharField(max_length=255, blank=True, null=True, help_text="e.g. 12x12 inches, 10x14 inches")
    number_of_pages = models.IntegerField(default=40, null=True, blank=True)
    finish_type = models.CharField(max_length=255, blank=True, null=True, help_text="e.g. Matte Protective Finish, Lustre Gloss Coating")

    def __str__(self):
        return f"Specs for {self.product.title}"

