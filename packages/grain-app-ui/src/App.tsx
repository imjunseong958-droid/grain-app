import { useEffect } from "react";
import { Inspector } from "./components/Inspector.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import { Timeline } from "./components/Timeline.tsx";
import { TopBar } from "./components/TopBar.tsx";
import { useGrainStore } from "./store/useGrainStore.ts";

export function App() {
  const init = useGrainStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#090b10] text-zinc-100">
      <TopBar />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />
        <Timeline />
        <Inspector />
      </div>
    </div>
  );
}
