import "./globals.css";

export const metadata = {
  title: "Originkit — Black Hole",
  description: "In-page AI design bot (values + parts)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
