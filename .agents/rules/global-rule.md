---
trigger: always_on
---

PROJECT TYPE:
Build a premium luxury ecommerce platform for a Kuwait-based wedding album studio company. The website sells physical premium wedding albums and allows customers to upload high-quality images after purchase for album printing.

TECH STACK (STRICTLY FOLLOW):
Frontend:

* Next.js (App Router)
* TypeScript
* Tailwind CSS
* Shadcn UI
* Framer Motion
* Axios
* React Hook Form
* Zod validation

Backend:

* Django
* Django REST Framework (DRF)
* JWT Authentication
* PostgreSQL

Storage:

* Cloudinary for image uploads and storage

Payment:

* MyFatoorah payment gateway (Kuwait)

DEPLOYMENT TARGET:
Frontend:

* Vercel

Backend:

* Railway or VPS

GENERAL DEVELOPMENT RULES:

* Always create scalable and production-ready code.
* Use clean architecture and modular structure.
* Use reusable components everywhere.
* Do NOT generate unnecessary complexity.
* Avoid overengineering.
* Use modern best practices.
* Prioritize maintainability and readability.
* Avoid duplicate logic.
* Use proper TypeScript typing.
* Use async/await consistently.
* Keep codebase clean and organized.

PROJECT DESIGN DIRECTION:
This is NOT a generic ecommerce website.
This is a luxury premium wedding album brand.

The UI/UX must feel:

* Elegant
* Cinematic
* Minimal
* Premium
* Emotional
* Smooth
* Photography-focused

Avoid:

* Flashy gradients
* Cheap ecommerce styling
* Overly colorful UI
* Gaming-like animations
* Heavy motion effects
* Cluttered layouts

DESIGN SYSTEM RULES:
Typography:

* Use premium typography combinations.
* Preferred heading fonts:

  * Playfair Display
  * Cormorant Garamond
* Preferred body fonts:

  * Inter
  * Manrope

Spacing:

* Use generous whitespace.
* Use modern luxury layout spacing.
* Avoid crowded sections.

Color Palette:

* Warm white
* Soft beige
* Champagne gold accents
* Charcoal black
* Muted neutral tones

Animations:

* Use subtle premium animations only.
* Use Framer Motion for animations.
* Preferred animations:

  * Fade in
  * Fade up
  * Soft scale
  * Smooth hover transitions
  * Text reveal animations
* Animation speed should feel smooth and elegant.
* Avoid aggressive or exaggerated animations.

UI EFFECTS:

* Add loading skeletons on image-heavy pages.
* Add smooth hover effects.
* Use smooth image transitions.
* Use premium microinteractions.
* Maintain consistent animation patterns throughout the application.

RESPONSIVENESS RULES:

* Mobile-first design approach.
* Fully responsive for:

  * Mobile
  * Tablet
  * Desktop
* Optimize layouts carefully for mobile users.
* Maintain premium feel on all screen sizes.

IMAGE HANDLING RULES:
This project heavily depends on high-quality image uploads.

Critical Requirements:

* NEVER compress original uploaded images.
* Preserve original image quality for printing.
* Generate separate preview images if needed.
* Support multiple high-quality image uploads.
* Use secure upload handling.
* Add upload progress indicators.
* Add upload retry handling if possible.
* Show image preview before confirmation.
* Prevent editing after final upload confirmation.
* Uploaded images must not be publicly exposed.

UPLOAD UX RULES:
The upload workflow is one of the most important parts of the project.

The upload experience must feel:

* Smooth
* Reliable
* Premium
* Clear
* User-friendly

Always include:

* Upload progress
* Preview thumbnails
* Remove image option before final confirmation
* Confirmation modal before final submit
* Error handling
* Validation feedback

AUTHENTICATION RULES:
Use JWT authentication.

Registration fields:

* Full name
* Email
* Phone number
* Password

Requirements:

* Secure authentication flow
* Proper validation
* Protected routes
* Token refresh handling
* Store auth state properly

ECOMMERCE RULES:
Core features:

* Product listing
* Product detail page
* Cart
* Checkout
* Payment integration
* Order management
* Customer account
* Admin management

Product structure:

* Album products
* Different album templates
* Different material/quality specifications
* No complex variants initially

ADMIN PANEL REQUIREMENTS:
Admin panel should support:

* Order management
* Product management
* Banner management
* Customer management
* Sales reports
* Image download management

Order statuses should support:

* Pending
* Paid
* Upload Pending
* Uploaded
* In Production
* Printed
* Shipped
* Delivered

API RULES:

* Use RESTful API design.
* Use proper serializer validation.
* Use clean API response structure.
* Use pagination where needed.
* Use proper status codes.
* Use centralized error handling.

FRONTEND CODE RULES:

* Use reusable UI components.
* Use proper folder structure.
* Avoid large monolithic components.
* Separate UI, logic, and API calls properly.
* Use server/client components correctly in Next.js.

BACKEND CODE RULES:
Recommended Django apps:

* accounts
* products
* orders
* uploads
* payments
* notifications
* banners

Use:

* DRF ViewSets where appropriate
* Proper serializers
* Service/helper layers if needed
* Clean model relationships

PERFORMANCE RULES:

* Optimize image loading.
* Use lazy loading where appropriate.
* Use skeleton loading.
* Optimize animations.
* Avoid unnecessary re-renders.
* Keep frontend performance smooth.

SECURITY RULES:

* Protect uploaded customer images.
* Use authenticated access for downloads.
* Validate file uploads properly.
* Protect APIs properly.
* Never expose sensitive keys.
* Follow secure authentication practices.

IMPORTANT DEVELOPMENT INSTRUCTION:
Do NOT generate random architecture decisions.
Do NOT switch libraries unless explicitly instructed.
Do NOT redesign the visual direction.
Do NOT add unnecessary features without instruction.
Maintain consistency across all future development phases.

Every implementation should follow this global project direction strictly.

