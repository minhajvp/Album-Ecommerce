import os
import sys
import django

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product, ProductGalleryImage, AlbumSpecification, Category, MainCategory

def seed():
    print("Clearing existing category and product data...")
    MainCategory.objects.all().delete()
    Category.objects.all().delete()
    Product.objects.all().delete()

    print("Seeding main categories...")
    books_mc = MainCategory.objects.create(name="Books")
    prints_mc = MainCategory.objects.create(name="Prints")
    gifts_mc = MainCategory.objects.create(name="Gifts")
    magazine_mc = MainCategory.objects.create(name="Magazine")

    print("Seeding luxury subcategories...")
    silk_category = Category.objects.create(name="Silk Collections", main_category=books_mc)
    velvet_category = Category.objects.create(name="Velvet Collections", main_category=books_mc)
    linen_category = Category.objects.create(name="Linen Collections", main_category=books_mc)

    print("Seeding premium wedding albums...")

    # 1. Italian Silk Album
    silk_album = Product.objects.create(
        category=silk_category,
        title="The Royal Heritage - Italian Silk",
        short_description="A masterpiece of hand-bound craftsmanship wrapped in premium Italian Silk. Timeless, emotional, and custom-made for your core wedding memories.",
        full_description="Our signature offering. The Royal Heritage album is wrapped in carefully curated raw Italian Silk, selected for its exquisite sheen, unique textured slubs, and longevity. Each page is printed on heavy-grade, museum-quality fine-art archival paper, ensuring that the colours and emotional depth of your wedding day remain perfectly vibrant for generations. The hand-crafted lay-flat binding allows every panoramic spread to flow seamlessly without gutter loss, offering an breathtaking cinematic viewing experience.",
        base_price=180.000,
        cover_image="https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=1000",
        is_featured=True,
        is_active=True,
        colors=[
            {"name": "Champagne Gold", "hex": "#D4AF37"},
            {"name": "Midnight Cream", "hex": "#F5F5DC"},
            {"name": "Ocean Slate", "hex": "#475569"}
        ],
        is_logo_engraving_supported=True
    )

    AlbumSpecification.objects.create(
        product=silk_album,
        material_type="Raw Italian Silk (Champagne Gold / Midnight Cream)",
        paper_quality="Museum-Grade Fine-Art Archival Matte (230gsm)",
        binding_type="Lay-Flat Hand-Bound",
        album_size="12 x 12 inches",
        number_of_pages=40,
        finish_type="Matte Protective Ultra-Shield"
    )

    gallery_silk = [
        "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800",
        "https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=800",
        "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800"
    ]
    for idx, img_url in enumerate(gallery_silk):
        ProductGalleryImage.objects.create(
            product=silk_album,
            image=img_url,
            display_order=idx
        )

    # 2. French Velvet Album
    velvet_album = Product.objects.create(
        category=velvet_category,
        title="The Majestic Velvet - French Rose",
        short_description="An opulent, thick velvet-wrapped heirloom album offering a majestic tactile feel and unparalleled elegance.",
        full_description="For couples who seek dramatic luxury and deep emotional weight. The Majestic Velvet is enveloped in rich, heavy-pile French velvet that feels incredibly soft yet dense. Pages are printed on high-definition Lustre paper with a subtle shimmering finish, giving a deep cinematic dimension to both black-and-white and vibrant color shots. Built by master bookbinders in Kuwait, this heirloom includes custom gold-gilded page edges that catch the light beautifully as you relive your most sacred day.",
        base_price=240.000,
        cover_image="https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1000",
        is_featured=True,
        is_active=True,
        colors=[
            {"name": "Rose Dust", "hex": "#C59B9B"},
            {"name": "Royal Charcoal", "hex": "#262626"},
            {"name": "Emerald Green", "hex": "#0F5132"}
        ],
        is_logo_engraving_supported=True
    )

    AlbumSpecification.objects.create(
        product=velvet_album,
        material_type="Premium French Velvet (Rose Dust / Royal Charcoal)",
        paper_quality="High-Definition Heavyweight Lustre (280gsm)",
        binding_type="Lay-Flat Hand-Bound with Gold-Gilded Edges",
        album_size="10 x 14 inches (Panoramic)",
        number_of_pages=50,
        finish_type="Lustre Protective Gloss Coating"
    )

    gallery_velvet = [
        "https://images.unsplash.com/photo-1519225495810-7512c696505a?q=80&w=800",
        "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=800",
        "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800"
    ]
    for idx, img_url in enumerate(gallery_velvet):
        ProductGalleryImage.objects.create(
            product=velvet_album,
            image=img_url,
            display_order=idx
        )

    # 3. Natural Linen Album
    linen_album = Product.objects.create(
        category=linen_category,
        title="The Vintage Classic - Natural Linen",
        short_description="An organic, minimalist album wrapped in rustic Belgian linen. Elegant, clean, and perfectly understated.",
        full_description="Designed with a modern, organic, and minimalist aesthetic in mind. The Vintage Classic uses authentic, coarse-woven Belgian linen that highlights natural textures and earthy tones. Every detail is focused on minimal luxury, using smooth, pure-white cotton paper with a completely flat layout. This album is particularly beloved by contemporary couples who appreciate organic, natural lighting photography and a clean editorial display.",
        base_price=135.000,
        cover_image="https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=1000",
        is_featured=False,
        is_active=True,
        colors=[
            {"name": "Oatmeal Beige", "hex": "#EAE3D2"},
            {"name": "Stone Grey", "hex": "#787878"},
            {"name": "Pure White", "hex": "#FFFFFF"}
        ],
        is_logo_engraving_supported=False
    )

    AlbumSpecification.objects.create(
        product=linen_album,
        material_type="Organic Woven Belgian Linen (Oatmeal / Stone Grey)",
        paper_quality="Smooth Cotton Rag Archival Fine-Art (210gsm)",
        binding_type="Traditional Stitched Lay-Flat Binding",
        album_size="8 x 8 inches (Square)",
        number_of_pages=30,
        finish_type="Organic Flat Matte Finish"
    )

    gallery_linen = [
        "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800",
        "https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=800"
    ]
    for idx, img_url in enumerate(gallery_linen):
        ProductGalleryImage.objects.create(
            product=linen_album,
            image=img_url,
            display_order=idx
        )

    print(f"Successfully seeded {Category.objects.count()} categories and {Product.objects.count()} premium albums!")

if __name__ == '__main__':
    seed()
