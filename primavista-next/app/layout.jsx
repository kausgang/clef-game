import "./globals.css"

export const metadata = { title: "PrimaVista", description: "Sight-reading trainer for piano and guitar" }

// Sets the saved (or system) theme before the page paints, so there is no light flash in dark mode.
const themeScript = `try{var t=localStorage.getItem("pv-theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  )
}
