from django.contrib import admin
from .models import Product, ProductGalleryImage, AlbumSpecification, Category, MainCategory

class AlbumSpecificationInline(admin.StackedInline):
    model = AlbumSpecification
    can_delete = False
    verbose_name_plural = 'Album Specifications'


class ProductGalleryImageInline(admin.TabularInline):
    model = ProductGalleryImage
    extra = 1
    verbose_name_plural = 'Product Gallery Images'


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('title', 'base_price', 'is_featured', 'show_in_hero', 'is_active', 'created_at')
    list_editable = ('is_featured', 'show_in_hero', 'is_active')
    list_filter = ('is_featured', 'show_in_hero', 'is_active', 'created_at')
    search_fields = ('title', 'short_description', 'full_description')
    prepopulated_fields = {'slug': ('title',)}
    inlines = [AlbumSpecificationInline, ProductGalleryImageInline]
    ordering = ('-created_at',)


@admin.register(ProductGalleryImage)
class ProductGalleryImageAdmin(admin.ModelAdmin):
    list_display = ('product', 'display_order', 'image')
    list_filter = ('product',)
    ordering = ('product', 'display_order')


@admin.register(AlbumSpecification)
class AlbumSpecificationAdmin(admin.ModelAdmin):
    list_display = ('product', 'material_type', 'paper_quality', 'album_size', 'number_of_pages')
    search_fields = ('product__title', 'material_type', 'paper_quality')


@admin.register(MainCategory)
class MainCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'created_at')
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ('name',)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'main_category', 'slug', 'image', 'created_at')
    list_filter = ('main_category', 'created_at')
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ('name', 'main_category__name')

