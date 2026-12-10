from rest_framework import viewsets, permissions, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination

from .models import Product, Category, MainCategory
from .serializers import ProductSerializer, CategorySerializer, MainCategorySerializer

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 100


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow read-only access for anyone,
    but write access only for staff / admin users.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_staff


class CategoryViewSet(viewsets.ModelViewSet):
    """
    Bespoke viewset for administrative and public category organization.
    """
    queryset = Category.objects.all().select_related('main_category')
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']
    lookup_field = 'slug'


class MainCategoryViewSet(viewsets.ModelViewSet):
    """
    Bespoke viewset for administrative and public main category organization.
    """
    queryset = MainCategory.objects.all().prefetch_related('subcategories')
    serializer_class = MainCategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']
    lookup_field = 'slug'


class ProductViewSet(viewsets.ModelViewSet):
    """
    A viewset for viewing and manipulating luxury wedding album products.
    """
    queryset = Product.objects.select_related('specification').prefetch_related('gallery_images')
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = StandardResultsSetPagination
    lookup_field = 'slug'
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'short_description', 'full_description', 'specification__material_type', 'specification__paper_quality']
    ordering_fields = ['base_price', 'created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        """
        Refines queryset based on request parameters.
        - Public clients only see active products.
        - Staff can see inactive products (for inventory drafting).
        - Supports filtering by material, size, category slug, or is_featured.
        """
        user = self.request.user
        if user and user.is_staff:
            queryset = Product.objects.all()
        else:
            queryset = Product.objects.filter(is_active=True)

        # Apply database joins and prefetching to solve N+1 on list endpoints
        queryset = queryset.select_related('specification', 'category').prefetch_related('gallery_images')

        # Apply specific filters
        show_in_hero = self.request.query_params.get('show_in_hero', None)
        if show_in_hero is not None:
            queryset = queryset.filter(show_in_hero=show_in_hero.lower() == 'true')

        is_featured = self.request.query_params.get('is_featured', None)
        if is_featured is not None:
            queryset = queryset.filter(is_featured=is_featured.lower() == 'true')


        category_slug = self.request.query_params.get('category', None)
        if category_slug:
            queryset = queryset.filter(category__slug=category_slug)

        main_category_slug = self.request.query_params.get('main_category', None)
        if main_category_slug:
            queryset = queryset.filter(category__main_category__slug=main_category_slug)

        material = self.request.query_params.get('material', None)
        if material:
            queryset = queryset.filter(specification__material_type__icontains=material)

        size = self.request.query_params.get('size', None)
        if size:
            queryset = queryset.filter(specification__album_size__icontains=size)

        return queryset

    @action(detail=False, methods=['get'], permission_classes=[permissions.AllowAny])
    def featured(self, request):
        """
        A custom shortcut endpoint returning the featured luxury albums.
        Does not apply pagination to keep landing page feeds lightweight.
        """
        queryset = Product.objects.filter(is_active=True, is_featured=True).select_related('specification').prefetch_related('gallery_images')[:6]
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            "success": True,
            "data": serializer.data
        })

    def get_object(self):
        """
        Custom lookup to support both slug and UUID fallback, automatically used by all detail actions.
        """
        queryset = self.filter_queryset(self.get_queryset())
        
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        lookup_val = self.kwargs[lookup_url_kwarg]

        try:
            import uuid
            # Verify if lookup_val is a valid UUID
            uuid.UUID(lookup_val)
            obj = queryset.get(id=lookup_val)
        except (ValueError, Product.DoesNotExist):
            try:
                obj = queryset.get(slug=lookup_val)
            except Product.DoesNotExist:
                from django.http import Http404
                raise Http404("Product not found")

        self.check_object_permissions(self.request, obj)
        return obj

    def retrieve(self, request, *args, **kwargs):
        """
        Retrieve a specific product using unified UUID/slug lookup.
        """
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response({
            "success": True,
            "data": serializer.data
        })

    @action(detail=False, methods=['post'], url_path='upload-signature')
    def upload_signature(self, request):
        """
        Generates a secure cryptographic signature for client-side direct uploads of catalog images (cover/gallery) to Cloudinary.
        """
        if not request.user or not request.user.is_staff:
            return Response(
                {"success": False, "error": "Only administrators can upload catalog media."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        import uuid
        upload_id = str(uuid.uuid4())
        
        from uploads.services import CloudinaryUploadService
        signature_data = CloudinaryUploadService.generate_signature(f"catalog/{upload_id}")
        
        return Response({
            "success": True,
            "data": signature_data
        })

