import { Playfair_Display, Cormorant_Garamond, Inter, Manrope, Poppins } from 'next/font/google';
import localFont from 'next/font/local';

export const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-playfair',
});

export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-cormorant',
});

export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-manrope',
});

export const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-poppins',
});

export const lufga = localFont({
  src: [
    {
      path: '../../public/fonts/fonnts.com-LufgaThin.ttf',
      weight: '100',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaThinItalic.ttf',
      weight: '100',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaExtraLight.ttf',
      weight: '200',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaExtraLightItalic.ttf',
      weight: '200',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaLight.ttf',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaLightItalic.ttf',
      weight: '300',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaRegular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaItalic.ttf',
      weight: '400',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaMedium.ttf',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaMediumItalic.ttf',
      weight: '500',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaSemiBold.ttf',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaSemiBoldItalic.ttf',
      weight: '600',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaBold.ttf',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaBoldItalic.ttf',
      weight: '700',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaExtraBold.ttf',
      weight: '800',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaExtraBoldItalic.ttf',
      weight: '800',
      style: 'italic',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaBlack.ttf',
      weight: '900',
      style: 'normal',
    },
    {
      path: '../../public/fonts/fonnts.com-LufgaBlackItalic.ttf',
      weight: '900',
      style: 'italic',
    },
  ],
  variable: '--font-lufga-local',
  display: 'swap',
});



