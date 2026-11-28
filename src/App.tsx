import { Container, CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import { HorsesPage } from './features/horses/HorsesPage';

interface AppProps {
  horseTimeoutMs?: number;
}

function App({ horseTimeoutMs }: AppProps = {}) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container component="main" sx={{ py: 4 }}>
        <HorsesPage timeoutMs={horseTimeoutMs} />
      </Container>
    </ThemeProvider>
  );
}

export default App;
