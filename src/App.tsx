import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/config/queryClient'
import { AuthProvider } from '@/contexts/AuthContext'
import { AppRouter } from '@/router'
import { TooltipProvider } from '@/components/ui/tooltip'

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <AppRouter />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
