import { Container, CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import { HorsesPage } from './features/horses/HorsesPage';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container component="main" sx={{ py: 4 }}>
        <HorsesPage />
      </Container>
    </ThemeProvider>
  );
}

export default App;
