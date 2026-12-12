export const metadata = { title: "Strozpy Marketing Manager" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif", margin: 0, background: "#faf8f5", color: "#1d1a17" }}>
        {children}
      </body>
    </html>
  );
}
