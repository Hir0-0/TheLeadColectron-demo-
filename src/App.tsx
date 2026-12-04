import { Routes, Route } from "react-router-dom";
import Index from "./routes/index";
import { Toaster } from "./components/ui/sonner";
import { useTheme } from "./hooks/useTheme";

function App() {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Routes>
        <Route path="/" element={<Index />} />
      </Routes>
      <Toaster theme={theme} richColors />
    </div>
  );
}

export default App;
