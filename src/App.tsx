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
      <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, sm: 4, md: 6 } }}>
        <HorsesPage timeoutMs={horseTimeoutMs} />
      </Container>
    </ThemeProvider>
  );
}

export default App;
