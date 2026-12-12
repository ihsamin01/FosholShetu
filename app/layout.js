import { Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { AppProvider } from "./providers";

const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata = {
  title: "ফসলসেতু — FosholShetu",
  description:
    "কৃষকের জন্য গতিশীল দামে ফসল পরিবহন ও খেত-থেকে-ভোক্তা বিশ্বাস। Uber-style agri transport for Bangladeshi farmers.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn" className={`${hind.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-field" suppressHydrationWarning>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
