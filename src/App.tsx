import { Routes, Route } from 'react-router-dom'
import Index from './routes/index'
import { Toaster } from './components/ui/sonner'

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Routes>
        <Route path="/" element={<Index />} />
        {/* Adicione outras rotas aqui no futuro, se precisar */}
      </Routes>
      <Toaster theme="dark" richColors />
    </div>
  )
}

export default App
