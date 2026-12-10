from rest_framework import serializers
from .models import Product, ProductGalleryImage, AlbumSpecification, Category, MainCategory

class SimpleMainCategorySerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    slug = serializers.SlugField(read_only=True)

    class Meta:
        model = MainCategory
        fields = ['id', 'name', 'slug', 'created_at']


class CategorySerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    main_category = SimpleMainCategorySerializer(read_only=True)
    main_category_id = serializers.PrimaryKeyRelatedField(
        queryset=MainCategory.objects.all(),
        source='main_category',
        required=False,
        allow_null=True,
        write_only=True
    )

    class Meta:
        model = Category
        fields = ['id', 'main_category', 'main_category_id', 'name', 'slug', 'image', 'created_at']


class MainCategorySerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    subcategories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = MainCategory
        fields = ['id', 'name', 'slug', 'subcategories', 'created_at']


class AlbumSpecificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlbumSpecification
        fields = ['material_type', 'paper_quality', 'binding_type', 'album_size', 'number_of_pages', 'finish_type']


class ProductGalleryImageSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = ProductGalleryImage
        fields = ['id', 'image', 'display_order']


class ProductSerializer(serializers.ModelSerializer):
    specification = AlbumSpecificationSerializer(required=False, allow_null=True)
    gallery_images = ProductGalleryImageSerializer(many=True, required=False)
    
    # Category integration
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        required=True,
        write_only=True,
        help_text="Primary Key of the Category model"
    )

    class Meta:
        model = Product
        fields = [
            'id', 'category', 'category_id', 'title', 'slug', 'short_description', 'full_description',
            'base_price', 'cover_image', 'is_featured', 'show_in_hero', 'is_active',
            'min_pages', 'max_pages', 'size', 'min_photo_count', 'max_photo_count',
            'colors', 'is_logo_engraving_supported',
            'specification', 'gallery_images', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at']

    def create(self, validated_data):
        specification_data = validated_data.pop('specification', None)
        gallery_images_data = validated_data.pop('gallery_images', [])

        # Create base product
        product = Product.objects.create(**validated_data)

        # Create associated specification
        if specification_data:
            AlbumSpecification.objects.create(product=product, **specification_data)
        else:
            AlbumSpecification.objects.create(product=product)

        # Create gallery images
        for img_data in gallery_images_data:
            ProductGalleryImage.objects.create(product=product, **img_data)

        return product

    def update(self, instance, validated_data):
        specification_data = validated_data.pop('specification', None)
        gallery_images_data = validated_data.pop('gallery_images', None)

        # Update base product fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update or create specification
        if specification_data is not None:
            spec, created = AlbumSpecification.objects.get_or_create(product=instance)
            for attr, value in specification_data.items():
                setattr(spec, attr, value)
            spec.save()

        # Update gallery images if provided
        if gallery_images_data is not None:
            instance.gallery_images.all().delete()
            for img_data in gallery_images_data:
                ProductGalleryImage.objects.create(product=instance, **img_data)

        return instance
