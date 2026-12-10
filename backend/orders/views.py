import os
import tempfile
import zipfile
import requests
from django.http import FileResponse
from django.db.models import Sum, Count, Q
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from concurrent.futures import ThreadPoolExecutor

from .models import Order, OrderItem
from .serializers import (
    OrderSerializer, 
    OrderItemSerializer, 
    OrderAdminStatusUpdateSerializer
)
from notifications.services import EmailNotificationService

class DeletingFileResponse(FileResponse):
    """
    Subclass of FileResponse that guarantees deletion of the temporary file on disk
    once the streaming response is fully complete, closed, or garbage collected.
    """
    def __init__(self, filename, *args, **kwargs):
        self.filename = filename
        super().__init__(open(filename, 'rb'), *args, **kwargs)

    def close(self):
        super().close()
        try:
            if os.path.exists(self.filename):
                os.remove(self.filename)
        except Exception:
            pass

    def __del__(self):
        try:
            if hasattr(self, 'filename') and os.path.exists(self.filename):
                os.remove(self.filename)
        except Exception:
            pass


def _download_single_image(image):
    """
    Helper function to safely download high-resolution print image bytes
    from Cloudinary and write them to a temporary file in a memory-safe manner.
    Returns (filename, temp_filepath).
    """
    url = image.original_image_url
    ext = 'jpg'
    url_lower = url.lower()
    if '.png' in url_lower:
        ext = 'png'
    elif '.jpeg' in url_lower:
        ext = 'jpeg'
    elif '.tiff' in url_lower:
        ext = 'tiff'
    elif '.pdf' in url_lower:
        ext = 'pdf'
        
    filename = f"image_{image.display_order:03d}_{image.id}.{ext}"
    temp_filepath = None
    try:
        # Utilize 'with' statement for immediate connection socket release
        with requests.get(url, timeout=45, stream=True) as response:
            if response.status_code == 200:
                with tempfile.NamedTemporaryFile(delete=False) as temp_file:
                    temp_filepath = temp_file.name
                    for chunk in response.iter_content(chunk_size=1024 * 64): # 64KB chunks keep RAM static
                        temp_file.write(chunk)
                return filename, temp_filepath
    except Exception:
        # Cleanup incomplete download temp file immediately if any failure occurs
        if temp_filepath and os.path.exists(temp_filepath):
            try:
                os.remove(temp_filepath)
            except Exception:
                pass
    return None, None


def _download_logo_image(url):
    """
    Helper function to safely download high-resolution print logo image bytes
    from Cloudinary and write them to a temporary file.
    """
    ext = 'jpg'
    url_lower = url.lower()
    if '.png' in url_lower:
        ext = 'png'
    elif '.jpeg' in url_lower:
        ext = 'jpeg'
    elif '.svg' in url_lower:
        ext = 'svg'
    elif '.pdf' in url_lower:
        ext = 'pdf'
        
    filename = f"logo_engraving.{ext}"
    temp_filepath = None
    try:
        with requests.get(url, timeout=45, stream=True) as response:
            if response.status_code == 200:
                with tempfile.NamedTemporaryFile(delete=False) as temp_file:
                    temp_filepath = temp_file.name
                    for chunk in response.iter_content(chunk_size=1024 * 64):
                        temp_file.write(chunk)
                return filename, temp_filepath
    except Exception:
        if temp_filepath and os.path.exists(temp_filepath):
            try:
                os.remove(temp_filepath)
            except Exception:
                pass
    return None, None


from rest_framework.pagination import PageNumberPagination

class ThirtyResultsSetPagination(PageNumberPagination):
    page_size = 30
    page_size_query_param = 'page_size'
    max_page_size = 100

class AdminOrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Premium Operational Admin Workflow ViewSet.
    Provides complete Order Search, Status progression machine, analytics and secure high-res bulk ZIP download.
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    pagination_class = ThirtyResultsSetPagination

    def get_queryset(self):
        queryset = Order.objects.all().prefetch_related('items__product', 'items__upload_session__images')
        
        # Searching by order id, customer name, email, or shipping details
        search_query = self.request.query_params.get('search', None)
        if search_query:
            queryset = queryset.filter(
                Q(id__icontains=search_query) |
                Q(shipping_name__icontains=search_query) |
                Q(shipping_email__icontains=search_query) |
                Q(shipping_phone__icontains=search_query) |
                Q(user__full_name__icontains=search_query) |
                Q(user__email__icontains=search_query)
            )

        # Filtering by status
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        # Datewise filtering
        start_date = self.request.query_params.get('start_date', None)
        end_date = self.request.query_params.get('end_date', None)
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)

        return queryset

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        """
        Manages high-fidelity order status progression, triggering customized, luxurious 
        email dispatches on successful milestone transitions.
        """
        order = self.get_object()
        old_status = order.status
        
        serializer = OrderAdminStatusUpdateSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        
        new_status = order.status
        
        # Trigger email alerts & system notifications based on transitions
        if old_status != new_status:
            # 1. Internal studio log
            EmailNotificationService.create_admin_alert(
                title=f"Order Status Changed: #{order.id}",
                message=f"Order status has transitioned from '{old_status}' to '{new_status}'."
            )
            
            # 2. Customer Email dispatches
            if new_status == 'paid':
                EmailNotificationService.send_payment_success_email(order)
            elif new_status == 'shipped':
                EmailNotificationService.send_shipped_email(order)
            elif new_status == 'delivered':
                EmailNotificationService.send_delivered_email(order)

        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='send-reminder')
    def send_payment_reminder(self, request, pk=None):
        """
        Enables administrators to manually trigger a payment pending email reminder
        containing direct links to the order tracking & review dashboard.
        """
        order = self.get_object()
        
        if order.status != 'pending':
            return Response(
                {"detail": "Payment reminders can only be sent for orders currently in pending status."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        success = EmailNotificationService.send_payment_reminder_email(order)
        
        EmailNotificationService.create_admin_alert(
            title=f"Payment Reminder Sent: #{order.id}",
            message=f"Admin triggered payment pending reminder notification for customer '{order.shipping_name}'."
        )
        
        return Response({
            "detail": "Payment pending reminder notification has been successfully queued and sent."
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'], url_path='download-package')
    def download_package(self, request, pk=None):
        """
        Collects all high-resolution customer-uploaded assets from Cloudinary in parallel, 
        archives them into a ZIP file, and streams it back to the studio in a memory-efficient manner.
        Double-secures credentials and leakproofs cleanup.
        """
        # Defense-in-depth double validation checks
        if not request.user or not request.user.is_staff:
            return Response(
                {"detail": "Permission denied. Staff credentials required."}, 
                status=status.HTTP_403_FORBIDDEN
            )

        order = self.get_object()
        
        # Verify if an upload session exists for the items in this order
        items = order.items.all()
        upload_session = None
        for item in items:
            if item.upload_session:
                upload_session = item.upload_session
                break
                
        if not upload_session:
            return Response(
                {"detail": "No associated photos or upload session found for this order yet."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        images = list(upload_session.images.all())
        if not images:
            return Response(
                {"detail": "This order's upload session is currently empty. No images to package."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Build Zip archive using temporary storage to safeguard host system RAM
        fd, zip_path = tempfile.mkstemp(suffix='.zip')
        os.close(fd) # Close file descriptor immediately to avoid lock contention
        
        temp_files = []
        try:
            with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zip_file:
                # Process high-speed concurrent network downloads utilizing Python ThreadPool
                with ThreadPoolExecutor(max_workers=6) as executor:
                    futures = [executor.submit(_download_single_image, img) for img in images]
                    for fut in futures:
                        try:
                            filename, temp_filepath = fut.result()
                            if temp_filepath:
                                temp_files.append(temp_filepath)
                                if filename:
                                    zip_file.write(temp_filepath, filename)
                        except Exception:
                            pass
                
                # Retrieve and archive user logo engraving asset if configured
                if upload_session.logo_image_url:
                    try:
                        logo_filename, logo_filepath = _download_logo_image(upload_session.logo_image_url)
                        if logo_filepath:
                            temp_files.append(logo_filepath)
                            if logo_filename:
                                zip_file.write(logo_filepath, logo_filename)
                    except Exception:
                        pass
            
            # If no photos were successfully retrieved, delete empty zip and fail gracefully
            if not temp_files:
                if os.path.exists(zip_path):
                    try:
                        os.remove(zip_path)
                    except Exception:
                        pass
                return Response(
                    {"detail": "Failed to retrieve any high-resolution photos for packaging. All asset downloads failed."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        except Exception as e:
            if os.path.exists(zip_path):
                try:
                    os.remove(zip_path)
                except Exception:
                    pass
            return Response(
                {"detail": f"An error occurred assembling the archival package: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        finally:
            # Leak-Proof Guarantee: delete all created temporary image segment files
            for path in temp_files:
                if path and os.path.exists(path):
                    try:
                        os.remove(path)
                    except Exception:
                        pass
            
        # Safe stream dispatch - wrapped in try/except to delete the zip file if response creation fails
        try:
            response = DeletingFileResponse(zip_path, content_type='application/zip')
            response['Content-Disposition'] = f'attachment; filename="qalbums_order_{order.id}_assets.zip"'
            return response
        except Exception as e:
            if os.path.exists(zip_path):
                try:
                    os.remove(zip_path)
                except Exception:
                    pass
            return Response(
                {"detail": f"Failed to dispatch the downloadable package: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'], url_path='analytics')
    def dashboard_analytics(self, request):
        """
        Generates production-bound KPIs, queue sizes, revenue statistics and admin alerts logs.
        """
        total_orders = Order.objects.count()
        
        # Total revenue aggregate (Only orders that have been paid/processed)
        revenue_statuses = ['paid', 'uploaded', 'in_production', 'printed', 'shipped', 'delivered']
        total_revenue = Order.objects.filter(status__in=revenue_statuses).aggregate(total=Sum('total_amount'))['total'] or 0
        
        # Count breakdown for operational pipelines
        queues = {}
        for status_code, status_name in Order.STATUS_CHOICES:
            queues[status_code] = {
                'count': Order.objects.filter(status=status_code).count(),
                'name': status_name
            }
            
        # High value metrics
        pending_count = Order.objects.filter(status='pending').count()
        production_count = Order.objects.filter(status='in_production').count()
        print_ready_count = Order.objects.filter(status='printed').count()
        
        # Recent orders activity
        recent_orders = Order.objects.order_by('-created_at')[:8]
        recent_orders_serializer = OrderSerializer(recent_orders, many=True)
        
        # Retrieve recent admin notifications log records
        from notifications.models import NotificationLog
        recent_alerts = NotificationLog.objects.filter(notification_type='admin_alert').order_by('-created_at')[:10]
        recent_alerts_data = [
            {
                'id': alert.id,
                'title': alert.title,
                'message': alert.message,
                'created_at': alert.created_at
            } for alert in recent_alerts
        ]
        
        return Response({
            'total_revenue': float(total_revenue),
            'total_orders': total_orders,
            'pending_count': pending_count,
            'production_count': production_count,
            'print_ready_count': print_ready_count,
            'queues': queues,
            'recent_orders': recent_orders_serializer.data,
            'recent_alerts': recent_alerts_data
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='export-csv')
    def export_csv(self, request):
        """
        Exports the filtered orders list as a clean, Excel-compatible CSV file.
        Includes Date range filtering, status filtering, and searches.
        """
        # Disable pagination specifically for the full report export
        self.pagination_class = None
        queryset = self.filter_queryset(self.get_queryset())
        
        import csv
        from django.http import HttpResponse
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="qalbums_orders_report.csv"'
        
        writer = csv.writer(response)
        writer.writerow([
            'Order ID', 'Customer Name', 'Email', 'Phone', 'Date', 
            'Status', 'Total Amount (KD)', 'Items Details'
        ])
        
        for order in queryset:
            items_desc = "; ".join([f"{item.quantity}x {item.product.title}" for item in order.items.all()])
            writer.writerow([
                str(order.id),
                order.shipping_name,
                order.shipping_email,
                order.shipping_phone,
                order.created_at.strftime('%Y-%m-%d %H:%M'),
                order.get_status_display(),
                float(order.total_amount),
                items_desc
            ])
            
        return response

    @action(detail=False, methods=['get'], url_path='reports')
    def reports_analytics(self, request):
        """
        Calculates sales and order metrics grouped dynamically by time intervals: daily, weekly, monthly, yearly.
        """
        interval = request.query_params.get('interval', 'monthly').lower()
        start_date = request.query_params.get('start_date', None)
        end_date = request.query_params.get('end_date', None)
        
        # Base query filtered by date ranges if specified
        queryset = Order.objects.filter(status__in=['paid', 'uploaded', 'in_production', 'printed', 'shipped', 'delivered'])
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)
            
        from django.db.models.functions import TruncDay, TruncWeek, TruncMonth, TruncYear
        
        if interval == 'daily':
            trunc_func = TruncDay('created_at')
        elif interval == 'weekly':
            trunc_func = TruncWeek('created_at')
        elif interval == 'yearly':
            trunc_func = TruncYear('created_at')
        else:
            trunc_func = TruncMonth('created_at')
            
        report_data = (
            queryset.annotate(period=trunc_func)
            .values('period')
            .annotate(
                revenue=Sum('total_amount'),
                orders_count=Count('id')
            )
            .order_by('period')
        )
        
        serialized_data = []
        for entry in report_data:
            period_date = entry['period']
            if not period_date:
                continue
            if interval == 'daily':
                label = period_date.strftime('%b %d, %Y')
            elif interval == 'weekly':
                label = f"Week of {period_date.strftime('%b %d')}"
            elif interval == 'yearly':
                label = period_date.strftime('%Y')
            else:
                label = period_date.strftime('%b %Y')
                
            serialized_data.append({
                'label': label,
                'revenue': float(entry['revenue'] or 0),
                'orders_count': entry['orders_count']
            })
            
        # Additional summary statistics
        total_revenue = queryset.aggregate(total=Sum('total_amount'))['total'] or 0
        total_orders = queryset.count()
        average_order_value = float(total_revenue) / total_orders if total_orders > 0 else 0
        
        return Response({
            'interval': interval,
            'summary': {
                'total_revenue': float(total_revenue),
                'total_orders': total_orders,
                'average_order_value': average_order_value
            },
            'chart_data': serialized_data
        }, status=status.HTTP_200_OK)


class CustomerOrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Customer Scoped Orders ViewSet.
    Enforces profile containment so registered clients can strictly monitor their own wedding album progress.
    """
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items__product', 'items__upload_session__images')
