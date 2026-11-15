import type { Metadata } from "next";
import { WorkspaceProvider } from "@/components/workspace";
import { Header, Footer } from "@/components/shell";
import "@fontsource-variable/inter/wght.css";
import "./theme.css";
import "./catalogue.css";
import "./workspace.css";

export const metadata: Metadata = {
  title: { default: "EduX · Tool Finder", template: "%s · EduX" },
  description:
    "Find classroom tools and explore the evidence behind each evaluation.",
};
const initialiseAppearance =
  "(function(){try{var m=localStorage.getItem('edux-appearance');if(m==='light'||m==='dark')document.documentElement.dataset.theme=m}catch(e){}})()";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialiseAppearance }} />
      </head>
      <body>
        <WorkspaceProvider>
          <Header />
          <main id="main" className="page-sheet">
            {children}
          </main>
          <Footer />
        </WorkspaceProvider>
      </body>
    </html>
  );
}
