import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { Footer } from "./Footer";

export function AppShell({
  userName,
  projectTitle,
  children,
}: {
  userName: string | null;
  projectTitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-[100dvh] w-full flex-col bg-black">
      <Header userName={userName} projectTitle={projectTitle} />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1 overflow-hidden">
          {children}
        </main>
      </div>
      <Footer />
    </div>
  );
}
