import {
  Instrument_Sans,
  Red_Hat_Display,
  Source_Code_Pro,
  Noto_Nastaliq_Urdu,
} from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { LanguageProvider } from '@/context/LanguageContext';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const redHatDisplay = Red_Hat_Display({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-red-hat-display',
  display: 'swap',
});

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-source-code-pro',
  display: 'swap',
});

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-urdu',
  display: 'swap',
});

export const metadata = {
  title: 'SUA — DroneSpray AI | Precision Agricultural Drone Spraying',
  description:
    'Hyper-local 48-hour wind & rain pre-flight clearance, automated drone tank-mix calculator, pesticide resistance rotation checks, and AI crop stress vision diagnostics.',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${redHatDisplay.variable} ${sourceCodePro.variable} ${notoUrdu.variable}`}
    >
      <body className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
        <LanguageProvider>
          <AuthProvider>{children}</AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
