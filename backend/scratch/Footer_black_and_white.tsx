import React from 'react';
import Link from 'next/link';

export const Footer: React.FC = () => {
  return (
    <footer id="footer" className="border-t border-neutral-200/50 bg-neutral-50 py-16 mt-auto">
      <div className="luxury-container grid grid-cols-1 md:grid-cols-4 gap-12 font-sans">
        {/* Studio Brand */}
        <div className="md:col-span-2 space-y-4">
          <span className="font-serif text-xl tracking-[0.25em] font-semibold text-charcoal">
            Q ALBUMS<span className="text-charcoal">.</span>
          </span>
          <p className="text-xs text-neutral-500 leading-relaxed max-w-sm">
            Handcrafting premium, museum-grade wedding albums for Kuwait's most unforgettable celebrations. Preserving your most cherished memories in luxury fine-art bindings.
          </p>
        </div>

        {/* Studio Info */}
        <div className="space-y-4">
          <h4 className="text-[10px] uppercase tracking-widest font-semibold text-charcoal/70">
            The Studio
          </h4>
          <ul className="space-y-2 text-xs text-neutral-500">
            <li>Al-Hamra Tower, Floor 42</li>
            <li>Sharq, Kuwait City</li>
            <li>Kuwait</li>
            <li className="pt-2 text-charcoal">studio@qalbums.com</li>
            <li className="text-charcoal">+965 2200 9900</li>
          </ul>
        </div>

        {/* Quick Links */}
        <div className="space-y-4">
          <h4 className="text-[10px] uppercase tracking-widest font-semibold text-charcoal/70">
            Navigation
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/albums" className="text-neutral-500 hover:text-charcoal transition-colors">
                Album Collections
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-neutral-500 hover:text-charcoal transition-colors">
                Our Heritage
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-neutral-500 hover:text-charcoal transition-colors">
                Private Consultation
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-neutral-500 hover:text-charcoal transition-colors">
                Terms & Privacy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="luxury-container mt-12 pt-8 border-t border-neutral-200/60 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-widest text-neutral-400 font-medium">
        <span>© {new Date().getFullYear()} Q Albums. All rights reserved.</span>
        <span className="text-neutral-500">Designed with passion for eternity.</span>
      </div>
    </footer>
  );
};

export default Footer;
